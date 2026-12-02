import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { summarizePlan, validatePlan } from '../src/domain/commercial';
import { buildSheets } from '../src/services/exportSelection';
import { toggleShortlist, getVisitor, clearShortlist, validateLead } from '../src/services/visitor';
import { Forbidden } from '../src/domain/permissions';
import { EMPTY_FILTERS } from '../src/domain/search';

beforeEach(() => { setState({ ...buildSeed(Date.parse('2026-12-02T12:00:00Z')), session: null }); clearShortlist(); });
const throws = (fn: () => unknown, cls: unknown) => { try { fn(); } catch (e) { expect(e).toBeInstanceOf(cls as never); return; } throw new Error('no lanzó error'); };
const lead = { name: 'Camila Prospecto', company: 'Empresa Nueva', email: 'camila@empresanueva.cl' };

describe('landing sin login', () => {
  it('un visitante sin sesión explora, abre perfiles y busca, solo con lo autorizado', () => {
    expect(getState().session).toBeNull(); const hits = api.exploreTalent(EMPTY_FILTERS); expect(hits.length).toBe(31);
    const t = hits[0].talent; expect(api.getTalent(t.id)).toBeDefined(); expect(api.concierge('Java y Oracle').groups.length).toBeGreaterThan(0);
    const paused = getState().professionals.find(p => p.status === 'Pausado')!; expect(api.getTalent(paused.id)).toBeUndefined();
  });
  it('un visitante NO accede a nada interno', () => {
    throws(() => api.listProfessionals(), Forbidden); throws(() => api.listCosts(), Forbidden); throws(() => api.listAudit(), Forbidden); throws(() => api.moveApplication('a-01', 'Oferta'), Forbidden); throws(() => api.updatePlan(getState().settings.plan), Forbidden);
  });
  it('solicitud de visitante crea el prospecto y llega a Talent Acquisition con notificación', () => {
    const t = api.listTalent()[0]; const n0 = getState().companies.length;
    throws(() => api.createRequest({ type: 'conversacion', title: 'Equipo backend', challenge: 'Necesitamos reforzar el equipo backend con Java.', professionalIds: [t.id], techs: ['Java'] }), api.ValidationError); // sin identificación
    const r = api.createRequest({ type: 'conversacion', title: 'Equipo backend', challenge: 'Necesitamos reforzar el equipo backend con Java.', professionalIds: [t.id], techs: ['Java'] }, lead);
    const s = getState(); expect(s.companies.length).toBe(n0 + 1); const co = s.companies.find(c => c.id === r.companyId)!; expect(co.kind).toBe('prospecto'); expect(co.invited).toBe(false); expect(co.contacts[0].email).toBe(lead.email);
    expect(s.notifications.some(n => n.text.includes('Equipo backend'))).toBe(true);
    api.createRequest({ type: 'conversacion', title: 'Otra solicitud', challenge: 'Segunda solicitud de la misma organización web.', professionalIds: [], techs: [] }, lead); expect(getState().companies.length).toBe(n0 + 1); // no duplica la empresa
  });
  it('un visitante no puede pedir perfiles no visibles ni usar correos inválidos', () => {
    const paused = getState().professionals.find(p => p.status === 'Pausado')!;
    throws(() => api.createRequest({ type: 'conversacion', title: 'Prueba título', challenge: 'Un desafío con descripción suficiente aquí.', professionalIds: [paused.id], techs: [] }, lead), api.ValidationError);
    expect(Object.keys(validateLead({ name: 'Ab', company: '', email: 'x' }))).toEqual(['leadName', 'leadCompany', 'leadEmail']);
  });
  it('exportar registra al prospecto y la actividad', () => {
    const t = api.listTalent().slice(0, 2); api.recordExport(lead, t.map(x => x.id), 6); const s = getState(); const co = s.companies.find(c => c.domain === 'empresanueva.cl')!; expect(co.interactions[0].type).toBe('Exportó selección'); expect(s.audit[0].action).toBe('selection.export');
    throws(() => api.recordExport({ ...lead, email: 'mal' }, [], 6), api.ValidationError);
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
    api.login('comercial', 'u-com1'); const p = getState().settings.plan; api.updatePlan({ ...p, discounts: [{ month: 1, pct: 40 }, { month: 2, pct: 20 }] }); expect(getState().settings.plan.discounts[0].pct).toBe(40);
    throws(() => api.updatePlan({ ...p, discounts: [{ month: 1, pct: 150 }] }), api.ValidationError); throws(() => api.updatePlan({ ...p, discounts: [{ month: 2, pct: 10 }] }), api.ValidationError); throws(() => api.updatePlan({ ...p, minMonths: 0 }), api.ValidationError);
    api.login('talent_acquisition', 'u-ta1'); throws(() => api.updatePlan(p), Forbidden); expect(validatePlan(p)).toBeNull();
  });
});

describe('Excel exportado', () => {
  it('tiene hojas Resumen y Perfiles, sin datos internos ni montos, y respeta el consentimiento de CV', () => {
    const talents = api.listTalent().slice(0, 4); const { resumen, perfiles } = buildSheets(talents, lead, getState().settings.plan, 6);
    expect(perfiles).toHaveLength(5); const flat = JSON.stringify([resumen, perfiles]);
    expect(flat).toContain('Mes 1'); expect(flat).toContain('50% de descuento'); expect(flat).toContain(lead.email);
    ['baseSalary', 'gratification', 'programEntry', 'ownerId', 'notes', 'rotationKey'].forEach(k => expect(flat).not.toContain(k));
    const hidden = getState().professionals.find(p => p.status === 'Publicado' && !p.consent.showName)!; const out = buildSheets([ (api.listTalent().find(t => t.id === hidden.id))! ], null, getState().settings.plan, 6); expect(JSON.stringify(out.perfiles)).not.toContain(hidden.name);
    const noCv = api.listTalent().find(t => !t.cvOnRequest); if (noCv) expect(JSON.stringify(buildSheets([noCv], null, getState().settings.plan, 6).perfiles)).toContain('No autorizado');
  });
});
