import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { computeMetrics, publicIndicators } from '../src/domain/metrics';
import { toClientView, isVisibleToClients } from '../src/domain/clientView';
import { evaluate, matchMany } from '../src/domain/matching';
import { toSubject } from '../src/domain/concierge';
import { parseQuery, EMPTY_FILTERS } from '../src/domain/search';
import { parseCSV, autoMap, buildCandidates, SAMPLE_CSV } from '../src/domain/csv';
import { Forbidden } from '../src/domain/permissions';

beforeEach(() => setState({ ...buildSeed(Date.parse('2026-12-02T12:00:00Z')), session: null }));
const expectThrows = (fn: () => unknown, cls: unknown) => { try { fn(); } catch (e) { expect(e).toBeInstanceOf(cls as never); return; } throw new Error('no lanzó error'); };

describe('datos de demostración', () => {
  it('45 profesionales ficticios, 10 empresas, 15 oportunidades, 6 squads', () => {
    const s = getState(); expect(s.professionals).toHaveLength(45); expect(s.companies).toHaveLength(10); expect(s.opportunities).toHaveLength(15); expect(s.squads).toHaveLength(6);
    expect(s.professionals.every(p => p.synthetic)).toBe(true); expect(new Set(s.professionals.map(p => p.id)).size).toBe(45);
    expect(new Set(s.professionals.map(p => p.family)).size).toBeGreaterThanOrEqual(12);
  });
  it('referencias consistentes entre entidades', () => {
    const s = getState(); const pro = new Set(s.professionals.map(p => p.id)); const opp = new Set(s.opportunities.map(o => o.id)); const co = new Set(s.companies.map(c => c.id));
    s.applications.forEach(a => { expect(pro.has(a.professionalId)).toBe(true); expect(opp.has(a.opportunityId)).toBe(true); });
    s.opportunities.forEach(o => expect(co.has(o.companyId)).toBe(true)); s.requests.forEach(r => r.professionalIds.forEach(id => expect(pro.has(id)).toBe(true)));
  });
});

describe('privacidad: vista de cliente', () => {
  it('solo perfiles publicados con consentimiento son visibles', () => {
    api.login('cliente', 'c-01'); const list = api.listTalent(); const s = getState();
    expect(list.length).toBe(s.professionals.filter(p => p.status === 'Publicado' && p.consent.publish).length);
    expect(list.every(t => s.professionals.find(p => p.id === t.id)!.status === 'Publicado')).toBe(true);
  });
  it('el cliente NUNCA ve nombre, foto, video ni CV: solo el código', () => {
    const s = getState(); const vis = s.professionals.filter(isVisibleToClients); const views = vis.map(toClientView); const json = JSON.stringify(views);
    vis.forEach(p => { expect(toClientView(p).displayName).toBe(p.code); expect(json).not.toContain(p.name); });
    views.forEach(v => { expect(v.hasPhoto).toBe(false); expect(v.video).toBeNull(); expect(v.cvOnRequest).toBe(false); });
    ['programEntry', 'ownerId', 'notes', 'interviews', 'rotationKey', 'consent', 'salario', 'renta', 'motivo de salida'].forEach(k => expect(json).not.toContain(`"${k}"`));
  });
  it('un perfil pausado, archivado o sin consentimiento no se puede abrir ni guardar', () => {
    api.login('cliente', 'c-01'); const s = getState(); const paused = s.professionals.find(p => p.status === 'Pausado')!;
    expect(api.getTalent(paused.id)).toBeUndefined(); expectThrows(() => api.toggleSaved(paused.id), Error);
  });
  it('revocar consentimiento retira el perfil de la vista de clientes de inmediato', () => {
    const p = getState().professionals.find(x => x.status === 'Publicado')!; api.login('profesional', p.id); api.setConsent(p.id, { publish: false });
    api.login('cliente', 'c-01'); expect(api.listTalent().some(t => t.id === p.id)).toBe(false); expect(getState().professionals.find(x => x.id === p.id)!.status).toBe('Pausado');
  });
  it('indicadores públicos suprimen celdas pequeñas', () => {
    const s = getState(); s.settings.minCellSize = 1000; expect(publicIndicators(s).professionals).toBeNull();
  });
});

describe('permisos (RBAC) y aislamiento entre clientes', () => {
  it('un cliente no puede usar funciones del Control Center', () => {
    api.login('cliente', 'c-01'); expectThrows(() => api.listProfessionals(), Forbidden); expectThrows(() => api.moveApplication('a-01', 'Oferta'), Forbidden); expectThrows(() => api.listAudit(), Forbidden);
  });
  it('un profesional no ve talento ni datos de otros', () => {
    api.login('profesional', 'p-01'); expectThrows(() => api.listTalent(), Forbidden); expectThrows(() => api.listProfessionals(), Forbidden);
  });
  it('un cliente no accede a selecciones de otra organización', () => {
    api.login('cliente', 'c-03'); expect(api.listCollections()).toHaveLength(0); expectThrows(() => api.addToCollection('col-01', 'p-01'), Error); expectThrows(() => api.deleteCollection('col-01'), Error);
    api.login('cliente', 'c-01'); expect(api.listCollections().length).toBe(2);
  });
  it('Comercial no puede validar ni publicar; Delivery Support no puede mover el pipeline', () => {
    api.login('comercial'); expectThrows(() => api.validateSkill('p-01', 'Java', 'Dominio avanzado'), Forbidden); api.login('delivery_support'); expectThrows(() => api.moveApplication('a-01', 'Oferta'), Forbidden);
  });
  it('compartir selección solo con colegas del dominio de la organización', () => {
    api.login('cliente', 'c-01'); expectThrows(() => api.shareCollection('col-01', 'alguien@otra.com'), Error); api.shareCollection('col-01', 'colega@bancoandino.demo'); expect(getState().collections.find(c => c.id === 'col-01')!.sharedWith).toContain('colega@bancoandino.demo');
  });
});

describe('matching explicable', () => {
  const java = { mandatory: ['Java', 'Spring Boot', 'Oracle'], desirable: [] as string[] };
  it('distingue cumplido / sin información y no excluye por falta de evidencia', () => {
    api.login('cliente', 'c-01'); const t = api.listTalent(); const r = matchMany(t.map(toSubject), java, 'x');
    expect(r.length).toBeGreaterThan(0); expect(r[0].category).toBe('Coincidencia relevante');
    const partial = r.find(m => m.category !== 'Coincidencia relevante'); expect(partial?.results.some(x => x.status === 'unknown')).toBe(true);
    r.forEach(m => m.results.forEach(x => expect(['met', 'unknown', 'unmet']).toContain(x.status)));
  });
  it('una tecnología ausente es «sin información», nunca «no cumple»', () => {
    api.login('cliente', 'c-01'); const t = api.listTalent()[0]; const m = evaluate(toSubject(t), { mandatory: [t.skills[0].tech, 'COBOL'], desirable: [] })!; expect(m.results.find(x => x.label === 'COBOL')!.status).toBe('unknown');
  });
  it('no usa nombre ni atributos personales: cambiar el nombre no altera el resultado', () => {
    api.login('cliente', 'c-01'); const a = api.matchChallenge({ mandatory: ['Java'], desirable: [] }).map(x => [x.talent.id, x.match.category]);
    const s = getState(); s.professionals.forEach(p => { p.name = 'Otro Nombre'; p.initials = 'ON'; }); setState(s);
    const b = api.matchChallenge({ mandatory: ['Java'], desirable: [] }).map(x => [x.talent.id, x.match.category]); expect(b).toEqual(a);
  });
  it('rotación equitativa: el orden entre equivalentes cambia con la semilla pero no depende de popularidad', () => {
    api.login('cliente', 'c-01'); const t = api.listTalent().map(toSubject); const q = { mandatory: ['Automatización de pruebas'], desirable: [] as string[] };
    const o1 = matchMany(t, q, 'dia1').map(m => m.id).join(); const o2 = matchMany(t, q, 'dia2').map(m => m.id).join(); const o1b = matchMany(t, q, 'dia1').map(m => m.id).join();
    expect(o1).toBe(o1b); expect(new Set(o1.split(',')).size).toBe(new Set(o2.split(',')).size);
  });
  it('el Concierge interpreta el desafío bancario de ejemplo y señala ambigüedades', () => {
    api.login('cliente', 'c-01'); const r = api.concierge('Necesito modernizar una plataforma bancaria desarrollada en Java y Oracle, incorporar microservicios y automatizar pruebas.');
    expect(r.provider).toBe('rules-demo'); expect(r.parsed.techs).toEqual(expect.arrayContaining(['Java', 'Oracle', 'Microservicios'])); expect(r.parsed.industries).toContain('Servicios financieros');
    expect(r.groups.length).toBeGreaterThanOrEqual(2); expect(r.questions.length).toBeGreaterThan(0); expect(r.groups[0].matches[0].match.explanation.length).toBeGreaterThan(10);
  });
  it('búsqueda: Java + Spring Boot + Oracle devuelve perfiles relevantes', () => {
    api.login('cliente', 'c-01'); const hits = api.exploreTalent({ ...EMPTY_FILTERS, techs: ['Java', 'Spring Boot', 'Oracle'] }); expect(hits.length).toBeGreaterThanOrEqual(2); hits.forEach(h => expect(h.talent.skills.map(s => s.tech)).toEqual(expect.arrayContaining(['Java', 'Spring Boot', 'Oracle'])));
  });
  it('parseQuery reconoce sinónimos', () => { const q = parseQuery('pruebas de API en banca con Spring'); expect(q.techs).toEqual(expect.arrayContaining(['Postman', 'Spring Boot'])); expect(q.industries).toContain('Servicios financieros'); });
});

describe('recorrido de aceptación completo', () => {
  it('cliente → solicitud → TA valida → profesional interesado → pipeline → dashboard', () => {
    const before = computeMetrics(getState());
    api.login('cliente', 'c-01'); const hits = api.exploreTalent({ ...EMPTY_FILTERS, techs: ['Java', 'Spring Boot', 'Oracle'] }); expect(hits.length).toBeGreaterThanOrEqual(2);
    const [a, b] = hits.slice(0, 2).map(h => h.talent); expect(api.getTalent(a.id)).toBeDefined(); expect(api.toggleSaved(a.id)).toBe(true); expect(api.toggleSaved(b.id)).toBe(true); expect(api.isSaved(a.id)).toBe(true);
    expectThrows(() => api.createRequest({ type: 'interes', title: 'x', challenge: 'corto', professionalIds: [a.id], techs: [] }), api.ValidationError);
    const req = api.createRequest({ type: 'interes', title: 'Plataforma de pagos 2', challenge: 'Necesitamos modernizar la plataforma de pagos con microservicios y Oracle.', professionalIds: [a.id, b.id], techs: ['Java', 'Oracle'], details: { project: 'Pagos', role: 'Backend Engineer', modality: 'Híbrido', location: 'Santiago', startDate: '2027-02-01' } });
    api.login('talent_acquisition', 'u-ta1'); expect(getState().requests.find(r => r.id === req.id)!.status).toBe('Nueva');
    const opp = api.convertRequest(req.id, { mandatory: ['Java', 'Oracle'], owner: 'u-ta1' }); const apps = getState().applications.filter(x => x.opportunityId === opp.id); expect(apps).toHaveLength(2);
    // no se puede presentar sin interés del profesional
    expectThrows(() => api.moveApplication(apps[0].id, 'Presentado al cliente'), api.ValidationError);
    api.moveApplication(apps[0].id, 'Pendiente de interés profesional');
    api.login('profesional', apps[0].professionalId); const mine = api.myOpportunities(); expect(mine.some(m => m.app.id === apps[0].id)).toBe(true); api.respondInterest(apps[0].id, true);
    api.login('talent_acquisition', 'u-ta1'); ['Presentado al cliente', 'Entrevista agendada', 'Entrevista realizada', 'Oferta', 'Reubicación confirmada'].forEach(st => api.moveApplication(apps[0].id, st as never));
    expectThrows(() => api.moveApplication(apps[0].id, 'Asignación iniciada'), api.ValidationError); // requiere fecha
    expectThrows(() => api.moveApplication(apps[0].id, 'Asignación iniciada', { startDate: '2999-01-01' }), api.ValidationError);
    api.moveApplication(apps[0].id, 'Asignación iniciada', { startDate: '2026-12-01' });
    const after = computeMetrics(getState()); expect(after.relocated).toBe(before.relocated + 1); expect(after.prosWithOpp).toBeGreaterThanOrEqual(before.prosWithOpp); expect(getState().applications.length).toBeGreaterThan(28);
    expect(getState().professionals.find(p => p.id === apps[0].professionalId)!.status).toBe('Pausado');
    expect(getState().applications.find(x => x.id === apps[1].id)!.stage).toBe('Pendiente de validación'); // el otro profesional sigue su proceso
    expect(getState().audit.length).toBeGreaterThan(5);
  });
  it('cerrar sin reubicación exige motivo; un profesional puede declinar sin penalización', () => {
    api.login('talent_acquisition', 'u-ta1'); const a = getState().applications.find(x => x.stage === 'Presentado al cliente')!; expectThrows(() => api.moveApplication(a.id, 'Cerrada sin reubicación'), api.ValidationError); api.moveApplication(a.id, 'Cerrada sin reubicación', { reason: 'El cliente cambió prioridades' });
    const pend = getState().applications.find(x => x.stage === 'Pendiente de interés profesional')!; api.login('profesional', pend.professionalId); api.respondInterest(pend.id, false);
    expect(getState().applications.find(x => x.id === pend.id)!.stage).toBe('Cerrada sin reubicación');
  });
  it('publicar exige consentimiento y validación por Talent Acquisition', () => {
    api.login('talent_acquisition', 'u-ta1'); const p = getState().professionals.find(x => x.status === 'Pendiente de autorización')!; if (!p.consent.publish) expectThrows(() => api.setProfileStatus(p.id, 'Publicado'), api.ValidationError);
    api.setConsent(p.id, { publish: true }); api.setProfileStatus(p.id, 'Publicado'); expect(getState().professionals.find(x => x.id === p.id)!.status).toBe('Publicado');
    api.login('delivery', 'u-del'); const q = getState().professionals.find(x => x.status === 'En validación')!; api.login('delivery', 'u-del'); expectThrows(() => api.setProfileStatus(q.id, 'Publicado'), Error);
  });
});

describe('métricas consistentes', () => {
  it('el embudo es monótono y diferencia personas de oportunidades', () => {
    const m = computeMetrics(getState()); const n = m.funnel.map(f => f.ids.length); for (let i = 1; i < n.length; i++) expect(n[i]).toBeLessThanOrEqual(n[i - 1]);
    expect(m.relocated).toBe(new Set(getState().applications.filter(a => a.stage === 'Asignación iniciada').map(a => a.professionalId)).size);
    expect(m.relocated).toBeLessThanOrEqual(m.confirmed); expect(m.confirmed).toBeLessThanOrEqual(m.withOffer);
    expect(Object.values(m.oppsByStage).reduce((a, b) => a + b, 0)).toBe(getState().applications.length);
  });
  it('no inventa datos sin fuente (margen, satisfacción, permanencia)', () => { const m = computeMetrics(getState(), Date.parse('2026-12-02')); expect(m.retention.d90).toMatch(/Aún sin asignaciones|pendiente/i); });
});

describe('importación CSV', () => {
  it('parsea comillas, delimitadores y detecta filas inválidas sin descartar las incompletas', () => {
    expect(parseCSV('a;b\n"x;y";2')).toEqual([['a', 'b'], ['x;y', '2']]);
    const g = parseCSV(SAMPLE_CSV); const c = buildCandidates(g.slice(1), autoMap(g[0]));
    expect(c).toHaveLength(4); expect(c[0].errors).toHaveLength(0); expect(c[2].errors.join()).toMatch(/Años/); expect(c[3].errors.join()).toMatch(/Seniority/);
    expect(c[0].data.techs).toEqual(['Java', 'Spring Boot', 'Oracle']);
  });
  it('importa filas válidas como «Pendiente de caracterización» sin consentimiento', () => {
    api.login('delivery_support', 'u-ds'); const g = parseCSV(SAMPLE_CSV); const ok = buildCandidates(g.slice(1), autoMap(g[0])).filter(c => !c.errors.length); const n0 = getState().professionals.length;
    api.importProfessionals(ok.map(c => c.data)); const s = getState(); expect(s.professionals.length).toBe(n0 + ok.length); const added = s.professionals.slice(n0); added.forEach(p => { expect(p.status).toBe('Pendiente de caracterización'); expect(p.consent.publish).toBe(false); });
    expectThrows(() => api.importProfessionals([]), api.ValidationError); api.login('cliente', 'c-01'); expectThrows(() => api.importProfessionals(ok.map(c => c.data)), Forbidden);
  });
});
