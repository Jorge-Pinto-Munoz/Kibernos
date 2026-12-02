import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { toClientView, isVisibleToClients } from '../src/domain/clientView';
import { costRows, costTotals, employerCostMonthly, grossMonthly, inactivity } from '../src/domain/costs';
import { Forbidden } from '../src/domain/permissions';

const NOW = Date.parse('2026-12-02T12:00:00Z');
beforeEach(() => setState({ ...buildSeed(NOW), session: null }));
const throws = (fn: () => unknown, cls: unknown) => { try { fn(); } catch (e) { expect(e).toBeInstanceOf(cls as never); return; } throw new Error('no lanzó error'); };

describe('costos: confidencialidad', () => {
  it('no hay rastro de montos en ninguna vista de cliente', () => {
    const s = getState(); const json = JSON.stringify(s.professionals.filter(isVisibleToClients).map(toClientView));
    Object.values(s.costs).slice(0, 10).forEach(c => { expect(json).not.toContain(String(c.baseSalary)); });
    ['"baseSalary"', '"gratification"', '"costs"', '"bonuses"', '"salary"'].forEach(k => expect(json).not.toContain(k));
  });
  it('solo Service Manager ve montos; Delivery/TA ven días sin asignación pero no montos', () => {
    api.login('service_manager', 'u-sm'); expect(Object.keys(api.listCosts()).length).toBe(45);
    for (const role of ['talent_acquisition', 'delivery', 'comercial', 'admin', 'delivery_support'] as const) { api.login(role); throws(() => api.listCosts(), Forbidden); throws(() => api.setCost('p-01', { baseSalary: 1, gratification: 0, bonuses: 0, otherMonthly: 0 }), Forbidden); }
    api.login('cliente', 'c-01'); throws(() => api.listCosts(), Forbidden); api.login('profesional', 'p-01'); throws(() => api.listCosts(), Forbidden);
  });
  it('la consulta y la edición quedan auditadas sin registrar montos', () => {
    api.login('service_manager', 'u-sm'); api.listCosts(); api.setCost('p-01', { baseSalary: 3000000, gratification: 250000, bonuses: 0, otherMonthly: 0 });
    const a = getState().audit.filter(x => x.action.startsWith('costs.')); expect(a.length).toBeGreaterThanOrEqual(2); expect(JSON.stringify(a)).not.toContain('3000000');
  });
  it('el matching no depende de los costos', () => {
    api.login('cliente', 'c-01'); const a = JSON.stringify(api.matchChallenge({ mandatory: ['Java'], desirable: [] }).map(x => [x.talent.id, x.match.category]));
    const s = getState(); Object.values(s.costs).forEach(c => { c.baseSalary = 99999999; }); setState(s);
    expect(JSON.stringify(api.matchChallenge({ mandatory: ['Java'], desirable: [] }).map(x => [x.talent.id, x.match.category]))).toBe(a);
  });
});

describe('costos: cálculo', () => {
  it('costo empresa = renta bruta × (1 + aportes + provisiones)', () => {
    const s = getState(); const c = { ...s.costs['p-01'], baseSalary: 3000000, gratification: 250000, bonuses: 0, otherMonthly: 0 };
    expect(grossMonthly(c)).toBe(3250000); expect(employerCostMonthly(c, { ...s.settings, employerPct: 7, provisionsPct: 8 })).toBe(Math.round(3250000 * 1.15));
  });
  it('días sin asignación se congelan al iniciar la asignación y generan costo evitado', () => {
    const s = getState(); const started = s.applications.find(a => a.stage === 'Asignación iniciada')!; const p = s.professionals.find(x => x.id === started.professionalId)!;
    const r1 = inactivity(s, p, NOW); const r2 = inactivity(s, p, NOW + 90 * 86400000); expect(r1.assigned).toBe(true); expect(r1.days).toBe(r2.days);
    const rows = costRows(s, NOW); expect(costTotals(rows).avoided).toBeGreaterThanOrEqual(0); expect(rows.find(r => r.id === p.id)!.avoided).toBeGreaterThanOrEqual(0);
  });
  it('prioridad según umbrales y validación de parámetros', () => {
    const s = getState(); const p = s.professionals.find(x => x.status === 'Publicado' && !s.applications.some(a => a.professionalId === x.id && a.stage === 'Asignación iniciada'))!;
    expect(inactivity(s, p, new Date(p.programEntry).getTime() + 10 * 86400000).priority).toBe('baja'); expect(inactivity(s, p, new Date(p.programEntry).getTime() + 45 * 86400000).priority).toBe('media'); expect(inactivity(s, p, new Date(p.programEntry).getTime() + 90 * 86400000).priority).toBe('alta');
    api.login('service_manager', 'u-sm'); throws(() => api.updateCostParams({ amberDays: 50, redDays: 40 }), api.ValidationError); throws(() => api.updateCostParams({ employerPct: 200 }), api.ValidationError);
  });
  it('importación de costos valida códigos y montos', () => {
    api.login('service_manager', 'u-sm'); api.importCosts([{ code: 'KN-101', baseSalary: 3500000, gratification: 250000, bonuses: 0, otherMonthly: 0 }]); expect(getState().costs['p-01'].baseSalary).toBe(3500000);
    throws(() => api.importCosts([{ code: 'KN-999', baseSalary: 1, gratification: 0, bonuses: 0, otherMonthly: 0 }]), api.ValidationError); throws(() => api.importCosts([{ code: 'KN-101', baseSalary: -5, gratification: 0, bonuses: 0, otherMonthly: 0 }]), api.ValidationError);
  });
});
