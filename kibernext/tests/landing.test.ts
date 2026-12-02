import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { summarizePlan, validatePlan, firstMonthPct } from '../src/domain/commercial';
import { buildSheets } from '../src/services/exportSelection';
import { toggleShortlist, getVisitor, clearShortlist } from '../src/services/visitor';
import { Forbidden } from '../src/domain/permissions';
import { EMPTY_FILTERS } from '../src/domain/search';

beforeEach(() => { setState({ ...buildSeed(Date.parse('2026-12-02T12:00:00Z')), session: null }); clearShortlist(); });
const throws = (fn: () => unknown, cls: unknown) => { try { fn(); } catch (e) { expect(e).toBeInstanceOf(cls as never); return; } throw new Error('no lanzó error'); };

describe('landing sin login', () => {
  it('un visitante sin sesión explora, abre perfiles y busca, solo con lo autorizado', () => {
    expect(getState().session).toBeNull(); const hits = api.exploreTalent(EMPTY_FILTERS); expect(hits.length).toBe(31);
    const t = hits[0].talent; expect(api.getTalent(t.id)).toBeDefined(); expect(api.concierge('Java y Oracle').groups.length).toBeGreaterThan(0);
    const paused = getState().professionals.find(p => p.status === 'Pausado')!; expect(api.getTalent(paused.id)).toBeUndefined();
  });
  it('un visitante NO accede a nada interno', () => {
    throws(() => api.listProfessionals(), Forbidden); throws(() => api.listCosts(), Forbidden); throws(() => api.listAudit(), Forbidden); throws(() => api.moveApplication('a-01', 'Oferta'), Forbidden); throws(() => api.updatePlan(getState().settings.plan), Forbidden);
  });
  it('el visitante genera un código de selección SIN dejar datos personales', () => {
    const t = api.listTalent().slice(0, 3).map(x => x.id); const n0 = getState().companies.length;
    const sel = api.createSelectionCode(t, 6); expect(sel.code).toMatch(/^SEL-[A-Z2-9]{5}$/); expect(sel.status).toBe('Nueva'); expect(getState().companies.length).toBe(n0); // no crea empresas ni contactos
    expect(JSON.stringify(getState().selections)).not.toMatch(/@|nombre|email/i); expect(getState().notifications.some(n => n.text.includes(sel.code))).toBe(true);
    expect(api.createSelectionCode(t, 6).code).not.toBe(sel.code);
  });
  it('no se puede generar un código con perfiles ocultos, vacío o excediendo 12', () => {
    const paused = getState().professionals.find(p => p.status === 'Pausado')!; throws(() => api.createSelectionCode([paused.id], 6), api.ValidationError); throws(() => api.createSelectionCode([], 6), api.ValidationError);
    throws(() => api.createSelectionCode(Array.from({ length: 13 }, (_, i) => `p-${i + 1}`), 6), api.ValidationError);
  });
  it('un visitante no puede crear solicitudes ni ver selecciones; Comercial asocia el código a una empresa', () => {
    const sel = api.createSelectionCode(api.listTalent().slice(0, 2).map(x => x.id), 6);
    throws(() => api.createRequest({ type: 'conversacion', title: 'Prueba título', challenge: 'Un desafío con descripción suficiente aquí.', professionalIds: [], techs: [] }), Forbidden); throws(() => api.listSelections(), Forbidden);
    api.login('comercial', 'u-com1'); expect(api.findSelection(sel.code.toLowerCase())?.code).toBe(sel.code); const r = api.attendSelection(sel.code, 'c-01'); expect(r.professionalIds).toHaveLength(2); expect(getState().selections.find(x => x.code === sel.code)!.status).toBe('Atendida');
    throws(() => api.attendSelection(sel.code, 'c-01'), api.ValidationError); api.login('delivery_support'); throws(() => api.attendSelection(sel.code, 'c-01'), Forbidden);
  });
  it('el canal de contacto es de Kibernum y se valida', () => {
    api.login('comercial', 'u-com1'); api.updateContact({ label: 'Ejecutivo Kibernum', detail: 'Escríbenos', href: 'mailto:ejecutivo@kibernum.demo' }); expect(getState().settings.contact.href).toContain('mailto:');
    throws(() => api.updateContact({ label: 'x', detail: '', href: '' }), api.ValidationError); throws(() => api.updateContact({ label: 'Canal válido', detail: '', href: 'javascript:alert(1)' }), api.ValidationError);
  });
});

describe('selección y plan comercial', () => {
  it('la selección admite hasta 12 y se puede vaciar', () => {
    for (let i = 0; i < 12; i++) expect(toggleShortlist(`p-${i}`).added).toBe(true); expect(toggleShortlist('p-99').full).toBe(true); expect(getVisitor().shortlist).toHaveLength(12); clearShortlist(); expect(getVisitor().shortlist).toHaveLength(0);
  });
  it('plan: 50/25/10 con mínimo 6 meses → promedio y equivalencia correctos', () => {
    const p = getState().settings.plan; const a = summarizePlan(p, 6); expect(a.meetsMin).toBe(true); expect(a.freeEquivalent).toBe(0.85); expect(a.avgPct).toBe(14.2);
    expect(summarizePlan(p, 3).meetsMin).toBe(false); expect(summarizePlan(p, 12).schedule).toHaveLength(12); expect(summarizePlan(p, 12).schedule[11].pct).toBe(0);
  });
  it('solo Comercial/SM… edita el plan, con validación', () => {
    api.login('comercial', 'u-com1'); const p = getState().settings.plan; api.updatePlan({ ...p, discounts: [{ month: 1, pct: 40 }, { month: 2, pct: 20 }], tiers: [{ talents: 1, firstMonthPct: 40 }, { talents: 2, firstMonthPct: 55 }] }); expect(getState().settings.plan.discounts[0].pct).toBe(40);
    throws(() => api.updatePlan({ ...p, discounts: [{ month: 1, pct: 150 }] }), api.ValidationError); throws(() => api.updatePlan({ ...p, discounts: [{ month: 2, pct: 10 }] }), api.ValidationError); throws(() => api.updatePlan({ ...p, minMonths: 0 }), api.ValidationError); throws(() => api.updatePlan({ ...p, maxPct: 60 }), api.ValidationError); throws(() => api.updatePlan({ ...p, tiers: [{ talents: 1, firstMonthPct: 50 }, { talents: 2, firstMonthPct: 40 }] }), api.ValidationError); throws(() => api.updatePlan({ ...p, tiers: [{ talents: 2, firstMonthPct: 50 }] }), api.ValidationError);
    api.login('talent_acquisition', 'u-ta1'); throws(() => api.updatePlan(p), Forbidden); expect(validatePlan(p)).toBeNull();
  });
});

describe('descuento escalonado por cantidad de talentos', () => {
  it('1 talento 50 %, 2 talentos 60 %, 3 o más 70 %, con tope', () => {
    const p = getState().settings.plan; [[1, 50], [2, 60], [3, 70], [4, 70], [9, 70], [0, 50]].forEach(([n, pct]) => expect(firstMonthPct(p, n)).toBe(pct));
    expect(firstMonthPct({ ...p, maxPct: 65 }, 3)).toBe(65);
  });
  it('los meses siguientes escalan en proporción y no superan el tope', () => {
    const p = getState().settings.plan; const one = summarizePlan(p, 6, 1); const two = summarizePlan(p, 6, 2); const three = summarizePlan(p, 6, 3);
    expect(one.schedule.slice(0, 3).map(x => x.pct)).toEqual([50, 25, 10]); expect(two.schedule.slice(0, 3).map(x => x.pct)).toEqual([60, 30, 12]); expect(three.schedule.slice(0, 3).map(x => x.pct)).toEqual([70, 35, 14]); expect(three.schedule[3].pct).toBe(0);
    expect(one.avgPct).toBeLessThan(two.avgPct); expect(two.avgPct).toBeLessThan(three.avgPct); expect(three.freeEquivalent).toBe(1.19); expect(summarizePlan(p, 6, 3).schedule.every(x => x.pct <= p.maxPct)).toBe(true);
  });
  it('la hoja resumen y el Excel reflejan los talentos de la selección', () => {
    const ts = api.listTalent(); const f3 = JSON.stringify(buildSheets(ts.slice(0, 3), 'SEL-ABCDE', getState().settings.plan, 6).resumen); expect(f3).toContain('70% de descuento'); const f1 = JSON.stringify(buildSheets(ts.slice(0, 1), 'SEL-ABCDE', getState().settings.plan, 6).resumen); expect(f1).toContain('50% de descuento'); expect(f1).not.toContain('70% de descuento');
  });
});

describe('Excel exportado', () => {
  it('hojas Resumen y Perfiles; solo códigos, sin identidad, CV ni datos internos', () => {
    const talents = api.listTalent().slice(0, 4); const { resumen, perfiles } = buildSheets(talents, 'SEL-ABCDE', getState().settings.plan, 6);
    expect(perfiles).toHaveLength(5); const flat = JSON.stringify([resumen, perfiles]);
    expect(flat).toContain('SEL-ABCDE'); expect(flat).toContain('Mes 1'); expect(flat).toContain('70% de descuento'); expect(flat).not.toMatch(/@/);
    ['baseSalary', 'gratification', 'programEntry', 'ownerId', 'notes', 'rotationKey', '"CV"'].forEach(k => expect(flat).not.toContain(k));
    getState().professionals.forEach(p => expect(flat).not.toContain(p.name)); talents.forEach(t => expect(flat).toContain(t.code));
  });
});
