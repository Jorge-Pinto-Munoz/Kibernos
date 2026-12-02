import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { validateSlots, validateSlot, interviewEmail, confirmationEmail, tomorrowIso, SLOT_TIMES, blockLabel } from '../src/domain/scheduling';
import { toClientView } from '../src/domain/clientView';
import { Forbidden } from '../src/domain/permissions';

beforeEach(() => setState({ ...buildSeed(), session: null }));
const throws = (fn: () => unknown, cls: unknown) => { try { fn(); } catch (e) { expect(e).toBeInstanceOf(cls as never); return; } throw new Error('no lanzó error'); };
const nextWeekday = (offset = 1) => { const d = new Date(Date.now() + 86400000 * 2); let n = 0; while (n < offset) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n++; } while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const input = (ids: string[], over: Partial<api.InterviewInput> = {}): api.InterviewInput => ({ professionalIds: ids, slots: [{ date: nextWeekday(1), time: '10:00' }, { date: nextWeekday(2), time: '15:30' }], durationMin: 30, contact: { name: 'Camila Cliente', organization: 'Empresa Nueva', email: 'camila@empresanueva.cl' }, ...over });

describe('validación de horarios', () => {
  it('exige fecha futura, día hábil, horario laboral y dos opciones distintas', () => {
    const now = Date.parse('2026-12-02T12:00:00'); // miércoles
    expect(validateSlot({ date: '2026-12-02', time: '10:00' }, 'Opción 1', now)).toMatch(/desde mañana/); expect(validateSlot({ date: '2026-12-05', time: '10:00' }, 'Opción 1', now)).toMatch(/día hábil/); expect(validateSlot({ date: '2026-12-03', time: '08:30' }, 'Opción 1', now)).toMatch(/entre 09:00 y 17:30/); expect(validateSlot({ date: '2026-12-03', time: '17:30' }, 'Opción 1', now)).toMatch(/bloque de 30 minutos/); expect(validateSlot({ date: '2026-12-03', time: '10:15' }, 'Opción 1', now)).toMatch(/bloque/); expect(validateSlot({ date: '2026-12-03', time: '17:00' }, 'Opción 1', now)).toBeNull(); expect(validateSlot({ date: '2026-12-03', time: '09:00' }, 'Opción 1', now)).toBeNull();
    expect(validateSlot({ date: '2026-12-03', time: '' }, 'Opción 1', now)).toMatch(/hora/); expect(validateSlots({ date: '2026-12-03', time: '10:00' }, { date: '2026-12-03', time: '10:00' }, now).slot2).toMatch(/bloque distinto/); expect(validateSlots({ date: '2026-12-03', time: '10:00' }, { date: '2026-12-03', time: '10:30' }, now)).toEqual({}); expect(SLOT_TIMES[0]).toBe('09:00'); expect(SLOT_TIMES[SLOT_TIMES.length - 1]).toBe('17:00'); expect(SLOT_TIMES).toHaveLength(17); expect(blockLabel('17:00')).toBe('17:00 – 17:30');
    expect(validateSlots({ date: '2026-12-03', time: '10:00' }, { date: '2026-12-04', time: '10:00' }, now)).toEqual({}); expect(tomorrowIso(now)).toBe('2026-12-03');
  });
});

describe('Agenda tu cita', () => {
  it('rechaza datos incompletos o inválidos (perfiles, canal de contacto, correo, teléfono, perfil oculto)', () => {
    const ids = api.listTalent().slice(0, 2).map(t => t.id);
    throws(() => api.requestInterview(input([])), api.ValidationError); throws(() => api.requestInterview(input(ids, { contact: { name: 'Camila', organization: 'X' } as never })), api.ValidationError);
    expect(api.validateInterview(input(ids, { contact: { name: 'Camila', organization: 'Empresa', email: 'mal' } })).contactEmail).toBeTruthy(); expect(api.validateInterview(input(ids, { contact: { name: 'Camila', organization: 'Empresa', phone: '12' } })).contactPhone).toBeTruthy();
    expect(api.validateInterview(input(ids, { contact: { name: 'Camila', organization: 'Empresa', phone: '+56 9 1234 5678' } })).contactEmail).toMatch(/Teams/); expect(api.validateInterview(input(ids, { contact: { name: 'Camila', organization: 'Empresa', email: 'c@empresa.cl', phone: '+56 9 1234 5678' } }))).toEqual({}); expect(api.validateInterview(input(ids, { durationMin: 45 })).durationMin).toBeTruthy(); expect(api.validateInterview(input(ids, { durationMin: 30 }))).toEqual({});
    const paused = getState().professionals.find(p => p.status === 'Pausado')!; throws(() => api.requestInterview(input([paused.id])), api.ValidationError);
  });
  it('registra la solicitud, notifica y genera el correo SIMULADO con códigos, horarios y contacto, sin nombres', () => {
    const ts = api.listTalent().slice(0, 2); const r = api.requestInterview(input(ts.map(t => t.id))); expect(r.code).toMatch(/^CIT-[A-Z2-9]{5}$/); expect(r.status).toBe('Nueva');
    const s = getState(); const m = s.outbox[0]; expect(m.simulated).toBe(true); expect(m.to).toBe(s.settings.notifyEmail); expect(m.subject).toContain(r.code);
    ts.forEach(t => expect(m.body).toContain(t.code)); expect(m.body).toContain('Opción 1'); expect(m.body).toContain('Opción 2'); expect(m.body).toContain('Microsoft Teams'); expect(m.body).toContain('camila@empresanueva.cl');
    s.professionals.forEach(p => expect(m.body).not.toContain(p.name)); expect(s.notifications.some(n => n.text.includes(r.code))).toBe(true); expect(s.audit.some(a => a.action === 'interview.request')).toBe(true);
  });
  it('flujo completo: aceptar → profesional interesado → confirmar horario → correo al cliente', () => {
    const ts = api.listTalent().slice(0, 2); const r = api.requestInterview(input(ts.map(t => t.id)));
    throws(() => api.listInterviews(), Forbidden); throws(() => api.acceptInterview(r.id, 'u-ta1'), Forbidden);
    api.login('delivery_support', 'u-ds'); throws(() => api.acceptInterview(r.id, 'u-ta1'), Forbidden);
    api.login('talent_acquisition', 'u-ta1'); throws(() => api.confirmInterview(r.id, 0), api.ValidationError); // aún no aceptada
    const acc = api.acceptInterview(r.id, 'u-ta1'); expect(acc.status).toBe('En coordinación'); const apps = getState().applications.filter(a => a.opportunityId === acc.opportunityId); expect(apps).toHaveLength(2); apps.forEach(a => expect(a.stage).toBe('Pendiente de interés profesional'));
    expect(getState().companies.some(c => c.id === acc.companyId && c.kind === 'prospecto')).toBe(true); throws(() => api.acceptInterview(r.id, 'u-ta1'), api.ValidationError);
    throws(() => api.confirmInterview(r.id, 0), api.ValidationError); // ningún profesional interesado todavía
    api.login('profesional', apps[0].professionalId); api.respondInterest(apps[0].id, true);
    api.login('talent_acquisition', 'u-ta1'); const done = api.confirmInterview(r.id, 1); expect(done.status).toBe('Confirmada'); expect(done.confirmedSlot).toBe(1);
    const after = getState().applications; expect(after.find(a => a.id === apps[0].id)!.stage).toBe('Entrevista agendada'); expect(after.find(a => a.id === apps[1].id)!.stage).toBe('Pendiente de interés profesional'); // el otro aún no responde
    const mail = getState().outbox[0]; expect(mail.to).toBe('camila@empresanueva.cl'); expect(mail.subject).toContain('confirmada'); expect(mail.body).toContain('Microsoft Teams'); expect(mail.body).toContain(ts[0].code); getState().professionals.forEach(p => expect(mail.body).not.toContain(p.name));
  });
  it('se puede cerrar con motivo; el buzón se valida', () => {
    const r = api.requestInterview(input(api.listTalent().slice(0, 1).map(t => t.id))); api.login('talent_acquisition', 'u-ta1'); throws(() => api.closeInterview(r.id, ''), api.ValidationError); api.closeInterview(r.id, 'El cliente cambió de prioridades'); expect(getState().interviews[0].status).toBe('Cerrada');
    api.login('comercial', 'u-com1'); api.updateNotifyEmail('ejecutivo@kibernum.demo'); expect(getState().settings.notifyEmail).toBe('ejecutivo@kibernum.demo'); throws(() => api.updateNotifyEmail('no-es-correo'), api.ValidationError);
  });
  it('los correos se construyen solo con la vista de cliente', () => {
    const t = toClientView(getState().professionals[0]); const r = { ...({} as never), code: 'CIT-ABCDE', contact: { name: 'Ana', organization: 'Org', email: 'a@org.cl' }, slots: [{ date: '2026-12-10', time: '10:00' }, { date: '2026-12-11', time: '11:00' }], durationMin: 30, confirmedSlot: 0 } as never; expect(interviewEmail(r, [t]).body).toContain(t.code); expect(confirmationEmail(r, [t]).body).not.toContain(getState().professionals[0].name);
  });
});
