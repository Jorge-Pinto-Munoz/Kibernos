// Capa de servicios del prototipo. Hace cumplir RBAC, reglas de negocio, consentimiento y auditoría.
// NOTA DE SEGURIDAD: al correr 100% en el navegador esto NO es una barrera de seguridad real.
// En producción cada función equivale a un endpoint/RPC con RLS en PostgreSQL (ver supabase/migrations/0001_schema.sql).
import type {
  AppState, Application, Availability, ClientRequest, Collection, Company, Modality, Opportunity, Professional, ProfileStatus, ProSkill,
  Requirements, Role, Seniority, SkillLevel, Stage, Session, SelectionCode, InterviewRequest, InterviewSlot,
} from '../domain/types';
import { STAGES, SENIORITIES, SKILL_LEVELS, PROFILE_STATUSES } from '../domain/types';
import { assertCan, can, type Perm } from '../domain/permissions';
import { isVisibleToClients, toClientView, type ClientTalent } from '../domain/clientView';
import { matchMany, type MatchResult, type MatchSubject } from '../domain/matching';
import { searchTalent, type Filters } from '../domain/search';
import { interpret, toSubject, type ConciergeResult } from '../domain/concierge';
import { getState, mutate, setState } from './store';
import { validatePlan } from '../domain/commercial';
import { validateSlots, interviewEmail, confirmationEmail, DURATIONS } from '../domain/scheduling';
import { USERS } from '../data/seed';

export class ValidationError extends Error { constructor(public fields: Record<string, string>, msg?: string) { super(msg ?? Object.values(fields)[0] ?? 'Datos inválidos'); this.name = 'ValidationError'; } }

const nowIso = () => new Date().toISOString();
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const sess = () => getState().session;
const actorName = (s: AppState) => (s.session ? s.session.name : 'sistema');
function need(perm: Perm) { assertCan(sess()?.role, perm); } // sin sesión = visitante (solo explorar)
function log(d: AppState, action: string, entity: string, detail?: string) {
  d.audit.unshift({ id: uid('au'), at: nowIso(), actor: d.session?.name ?? 'sistema', role: d.session?.role ?? 'sistema', action, entity, detail });
  if (d.audit.length > 500) d.audit.length = 500;
}
function act(d: AppState, text: string, entity?: string) { d.activities.unshift({ id: uid('act'), at: nowIso(), actor: actorName(d), text, entity }); if (d.activities.length > 300) d.activities.length = 300; }
function notify(d: AppState, to: string, text: string, link?: string) { d.notifications.unshift({ id: uid('nt'), at: nowIso(), to, text, read: false, link }); }
const dailySeed = (extra = '') => `${Math.floor(Date.now() / 86400000)}|${getState().settings.rotationSalt}|${extra}`;

// ---------- Sesión (demo) ----------
export const demoPersonas = () => {
  const s = getState();
  return {
    staff: USERS,
    clients: s.companies.filter(c => c.invited).map(c => ({ company: c, contact: c.contacts[0] })),
    professionals: s.professionals.filter(p => p.status !== 'Archivado').map(p => ({ id: p.id, name: p.name, code: p.code, status: p.status })),
  };
};
export function login(role: Role, ref?: string) {
  const s = getState(); let session: Session;
  if (role === 'cliente') {
    const c = s.companies.find(x => x.id === ref && x.invited); if (!c) throw new ValidationError({ cliente: 'Empresa no invitada' });
    session = { role, userId: c.contacts[0].id, name: c.contacts[0].name, companyId: c.id };
  } else if (role === 'profesional') {
    const p = s.professionals.find(x => x.id === ref); if (!p) throw new ValidationError({ profesional: 'Profesional no encontrado' });
    session = { role, userId: p.id, name: p.name, professionalId: p.id };
  } else {
    const u = USERS.find(x => x.id === ref) ?? USERS.find(x => x.role === role); if (!u) throw new ValidationError({ rol: 'Usuario no encontrado' });
    session = { role: u.role, userId: u.id, name: u.name };
  }
  mutate(d => { d.session = session; log(d, 'login', 'sesión', `rol=${session.role} (autenticación SIMULADA)`); });
}
export function logout() { mutate(d => { log(d, 'logout', 'sesión'); d.session = null; }); }

// ---------- Experiencia cliente ----------
export function listTalent(): ClientTalent[] { need('talent.explore'); return getState().professionals.filter(isVisibleToClients).map(toClientView); }
export function exploreTalent(f: Filters): ReturnType<typeof searchTalent> { return searchTalent(listTalent(), f, dailySeed(sess()?.companyId ?? 'web')); }
export function getTalent(id: string): ClientTalent | undefined {
  need('talent.explore'); const p = getState().professionals.find(x => x.id === id);
  if (!p || !isVisibleToClients(p)) return undefined;
  const s = sess();
  if (s?.role === 'cliente' && s.companyId) mutate(d => { d.accessLog.push({ at: nowIso(), companyId: s.companyId!, professionalId: id, kind: 'passport' }); });
  return toClientView(p);
}
export const concierge = (text: string): ConciergeResult => { need('talent.explore'); return interpret(text, listTalent(), dailySeed(sess()?.companyId ?? 'web')); };
export function matchChallenge(req: Requirements): { talent: ClientTalent; match: MatchResult }[] {
  const pool = listTalent(); const byId = new Map(pool.map(t => [t.id, t]));
  return matchMany(pool.map(toSubject), req, dailySeed(sess()?.companyId ?? 'web')).map(m => ({ talent: byId.get(m.id)!, match: m }));
}

function ownCompany(): string { const s = sess(); if (s?.role !== 'cliente' || !s.companyId) throw new ValidationError({ sesion: 'Esta acción requiere una sesión de cliente.' }); return s.companyId; }
export function listCollections(): Collection[] { need('collections.manage'); const s = sess(); return s?.companyId ? getState().collections.filter(c => c.companyId === s.companyId) : []; }
function colOwned(d: AppState, id: string): Collection {
  const c = d.collections.find(x => x.id === id); if (!c || c.companyId !== d.session?.companyId) throw new ValidationError({ seleccion: 'Selección no encontrada.' }); return c;
}
function assertVisible(d: AppState, proId: string) { const p = d.professionals.find(x => x.id === proId); if (!p || !isVisibleToClients(p)) throw new ValidationError({ perfil: 'Este perfil no está disponible.' }); }
export function createCollection(name: string, project = ''): Collection {
  need('collections.manage'); const company = ownCompany(); const n = name.trim();
  if (n.length < 3) throw new ValidationError({ name: 'Ponle un nombre de al menos 3 caracteres.' });
  const col: Collection = { id: uid('col'), companyId: company, name: n, project: project.trim(), professionalIds: [], notes: {}, sharedWith: [], createdAt: nowIso() };
  mutate(d => { d.collections.push(col); log(d, 'collection.create', col.id, n); }); return col;
}
export function deleteCollection(id: string) { need('collections.manage'); mutate(d => { const c = colOwned(d, id); d.collections = d.collections.filter(x => x.id !== c.id); log(d, 'collection.delete', id); }); }
export function renameCollection(id: string, name: string, project: string) {
  need('collections.manage'); if (name.trim().length < 3) throw new ValidationError({ name: 'Ponle un nombre de al menos 3 caracteres.' });
  mutate(d => { const c = colOwned(d, id); c.name = name.trim(); c.project = project.trim(); });
}
export function addToCollection(id: string, proId: string) { need('collections.manage'); mutate(d => { const c = colOwned(d, id); assertVisible(d, proId); if (!c.professionalIds.includes(proId)) c.professionalIds.push(proId); log(d, 'collection.add', id, proId); }); }
export function removeFromCollection(id: string, proId: string) { need('collections.manage'); mutate(d => { const c = colOwned(d, id); c.professionalIds = c.professionalIds.filter(x => x !== proId); delete c.notes[proId]; }); }
export function setCollectionNote(id: string, proId: string, text: string) { need('collections.manage'); mutate(d => { const c = colOwned(d, id); if (text.trim()) c.notes[proId] = text.trim().slice(0, 1000); else delete c.notes[proId]; }); }
export function shareCollection(id: string, email: string) {
  need('collections.manage'); const company = ownCompany(); const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new ValidationError({ email: 'Ingresa un correo válido.' });
  const co = getState().companies.find(c => c.id === company)!;
  if (!e.endsWith('@' + co.domain)) throw new ValidationError({ email: `Solo puedes compartir con colegas de tu organización (@${co.domain}).` });
  mutate(d => { const c = colOwned(d, id); if (!c.sharedWith.includes(e)) c.sharedWith.push(e); log(d, 'collection.share', id, e); });
}
export function unshareCollection(id: string, email: string) { need('collections.manage'); mutate(d => { const c = colOwned(d, id); c.sharedWith = c.sharedWith.filter(x => x !== email); }); }
/** Guarda en la selección por defecto «Perfiles guardados» (la crea si no existe). Devuelve true si quedó guardado. */
export function toggleSaved(proId: string): boolean {
  need('collections.manage'); const company = ownCompany(); let saved = false;
  mutate(d => {
    assertVisible(d, proId);
    let c = d.collections.find(x => x.companyId === company && x.name === 'Perfiles guardados');
    if (!c) { c = { id: uid('col'), companyId: company, name: 'Perfiles guardados', project: '', professionalIds: [], notes: {}, sharedWith: [], createdAt: nowIso() }; d.collections.push(c); }
    if (c.professionalIds.includes(proId)) c.professionalIds = c.professionalIds.filter(x => x !== proId); else { c.professionalIds.push(proId); saved = true; }
  });
  return saved;
}
export const isSaved = (proId: string) => { const s = sess(); return !!s?.companyId && getState().collections.some(c => c.companyId === s.companyId && c.professionalIds.includes(proId)); };

export interface RequestInput { type: ClientRequest['type']; title: string; challenge: string; professionalIds: string[]; techs: string[]; details?: ClientRequest['details'] }
export function createRequest(input: RequestInput): ClientRequest {
  need('requests.create' as Perm); const s = sess(); const errors: Record<string, string> = {};
  if (s?.role !== 'cliente' || !s.companyId) throw new ValidationError({ sesion: 'Las solicitudes las gestiona Kibernum a partir del código de selección.' });
  if (input.title.trim().length < 5) errors.title = 'Describe el proyecto en al menos 5 caracteres.';
  if (input.challenge.trim().length < 20) errors.challenge = 'Cuéntanos un poco más del desafío (mínimo 20 caracteres).';
  if (Object.keys(errors).length) throw new ValidationError(errors);
  let req!: ClientRequest;
  mutate(d => {
    input.professionalIds.forEach(id => assertVisible(d, id)); const co = d.companies.find(c => c.id === s.companyId)!;
    req = { id: uid('r'), companyId: co.id, contactName: s.name, type: input.type, title: input.title.trim(), challenge: input.challenge.trim(), professionalIds: [...new Set(input.professionalIds)], techs: input.techs, details: input.details, status: 'Nueva', createdAt: nowIso() };
    d.requests.unshift(req); act(d, `Solicitud «${req.title}» recibida de ${co.name}`, req.id); log(d, 'request.create', req.id, req.type);
  });
  return req;
}
// ---------- Selección anónima por código (sin datos personales del visitante) ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(d: AppState): string { for (let i = 0; i < 50; i++) { const c = 'SEL-' + Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); if (!d.selections.some(x => x.code === c)) return c; } throw new ValidationError({ code: 'No se pudo generar el código.' }); }
/** El visitante genera un código con los perfiles elegidos y lo entrega a Kibernum por su canal. */
export function createSelectionCode(professionalIds: string[], months: number): SelectionCode {
  need('talent.explore'); const ids = [...new Set(professionalIds)];
  if (!ids.length) throw new ValidationError({ seleccion: 'Agrega al menos un perfil a tu selección.' });
  if (ids.length > 12) throw new ValidationError({ seleccion: 'Una selección admite hasta 12 perfiles.' });
  let sel!: SelectionCode;
  mutate(d => {
    ids.forEach(id => assertVisible(d, id));
    sel = { code: newCode(d), professionalIds: ids, months: Math.min(36, Math.max(1, Math.round(months))), createdAt: nowIso(), status: 'Nueva' }; d.selections.unshift(sel);
    act(d, `Nueva selección ${sel.code} (${ids.length} perfiles) generada desde la web`, sel.code); USERS.filter(u => u.role === 'comercial' || u.role === 'talent_acquisition').forEach(u => notify(d, u.id, `Nueva selección ${sel.code} con ${ids.length} perfiles`, '/control/solicitudes')); log(d, 'selection.create', sel.code, `${ids.length} perfiles`);
  });
  return sel;
}
export function listSelections() { need('requests.triage'); return getState().selections; }
export function findSelection(code: string) { need('requests.triage'); return getState().selections.find(x => x.code === code.trim().toUpperCase()); }
/** Comercial asocia el código a una empresa (cuando el cliente se contacta) y se abre la solicitud normal. */
export function attendSelection(code: string, companyId: string): ClientRequest {
  need('requests.triage'); need('clients.read'); let req!: ClientRequest;
  mutate(d => {
    const sel = d.selections.find(x => x.code === code); const co = d.companies.find(c => c.id === companyId); if (!sel || !co) throw new ValidationError({ code: 'Código o empresa no encontrados.' });
    if (sel.status === 'Atendida') throw new ValidationError({ code: 'Este código ya fue atendido.' });
    req = { id: uid('r'), companyId, contactName: co.contacts[0]?.name ?? 'Contacto', type: 'conversacion', title: `Selección ${sel.code}`, challenge: `Selección de ${sel.professionalIds.length} perfiles entregada por la organización (plan de ${sel.months} meses). Desafío por conversar con el cliente.`, professionalIds: sel.professionalIds, techs: [], status: 'Nueva', createdAt: nowIso(), assignedTo: undefined };
    d.requests.unshift(req); sel.status = 'Atendida'; sel.requestId = req.id; co.interactions.unshift({ id: uid('i'), at: nowIso(), type: 'Selección', note: `Recibió código ${sel.code}`, by: actorName(d) }); act(d, `Código ${sel.code} asociado a ${co.name}`, req.id); log(d, 'selection.attend', sel.code, co.id);
  });
  return req;
}

// ---------- Agenda tu cita: solicitud de entrevista del cliente ----------
export interface InterviewInput { professionalIds: string[]; slots: [InterviewSlot, InterviewSlot]; durationMin: number; notes?: string; contact: { name: string; organization: string; email?: string; phone?: string } }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validateInterview(i: InterviewInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (!i.professionalIds.length) e.professionalIds = 'Elige al menos un perfil para entrevistar.'; if (i.professionalIds.length > 6) e.professionalIds = 'Puedes solicitar hasta 6 entrevistas a la vez.';
  Object.assign(e, validateSlots(i.slots[0], i.slots[1]));
  if (!DURATIONS.includes(i.durationMin)) e.durationMin = 'Elige una duración válida.';
  if (i.contact.name.trim().length < 3) e.contactName = 'Ingresa tu nombre.'; if (i.contact.organization.trim().length < 2) e.contactOrg = 'Ingresa tu organización.';
  const em = i.contact.email?.trim() ?? ''; const ph = i.contact.phone?.replace(/[\s()-]/g, '') ?? '';
  if (!em && !ph) e.contactChannel = 'Déjanos un correo o un teléfono para confirmarte el horario.'; else { if (em && !EMAIL_RE.test(em)) e.contactEmail = 'Ingresa un correo válido.'; if (ph && !/^\+?\d{8,15}$/.test(ph)) e.contactPhone = 'Ingresa un teléfono válido (8 a 15 dígitos).'; }
  if ((i.notes ?? '').length > 600) e.notes = 'Máximo 600 caracteres.';
  return e;
}
function pushMail(d: AppState, to: string, m: { subject: string; body: string }) { d.outbox.unshift({ id: uid('em'), at: nowIso(), to, subject: m.subject, body: m.body, simulated: true }); if (d.outbox.length > 200) d.outbox.length = 200; }
const talentsOf = (d: AppState, ids: string[]) => ids.map(id => d.professionals.find(p => p.id === id)).filter((p): p is Professional => !!p).map(toClientView);
/** El visitante propone 2 horarios para entrevistar a los perfiles elegidos. Kibernum recibe el correo (simulado) y gestiona el resto. */
export function requestInterview(input: InterviewInput): InterviewRequest {
  need('talent.explore'); const e = validateInterview(input); if (Object.keys(e).length) throw new ValidationError(e);
  let req!: InterviewRequest;
  mutate(d => {
    input.professionalIds.forEach(id => assertVisible(d, id));
    let code = ''; for (let i = 0; i < 50; i++) { const c = 'CIT-' + Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); if (!d.interviews.some(x => x.code === c)) { code = c; break; } }
    req = { id: uid('iv'), code, createdAt: nowIso(), professionalIds: [...new Set(input.professionalIds)], slots: input.slots, durationMin: input.durationMin, notes: input.notes?.trim() || undefined, contact: { name: input.contact.name.trim(), organization: input.contact.organization.trim(), email: input.contact.email?.trim() || undefined, phone: input.contact.phone?.trim() || undefined }, status: 'Nueva' };
    d.interviews.unshift(req); pushMail(d, d.settings.notifyEmail, interviewEmail(req, talentsOf(d, req.professionalIds)));
    USERS.filter(u => u.role === 'comercial' || u.role === 'talent_acquisition').forEach(u => notify(d, u.id, `Nueva solicitud de entrevista ${req.code} (${req.professionalIds.length} perfiles) de ${req.contact.organization}`, '/control/solicitudes'));
    act(d, `Solicitud de entrevista ${req.code} de ${req.contact.organization}`, req.id); log(d, 'interview.request', req.code, `${req.professionalIds.length} perfiles`);
  });
  return req;
}
export const listInterviews = () => { need('requests.triage'); return getState().interviews; };
export const listOutbox = () => { need('requests.triage'); return getState().outbox; };
/** Kibernum acepta la solicitud: crea (o reutiliza) al prospecto, la oportunidad y vincula a los perfiles para consultarles su interés. */
export function acceptInterview(id: string, owner: string): InterviewRequest {
  need('requests.triage'); need('opportunities.write'); need('pipeline.write'); let out!: InterviewRequest;
  mutate(d => {
    const r = d.interviews.find(x => x.id === id); if (!r) throw new ValidationError({ id: 'Solicitud no encontrada' }); if (r.status !== 'Nueva') throw new ValidationError({ id: 'Esta solicitud ya fue aceptada.' });
    const dom = r.contact.email?.split('@')[1]?.toLowerCase() ?? ''; const free = /^(gmail|hotmail|outlook|yahoo|live|icloud|me|proton|protonmail)\./i.test(dom);
    let co = d.companies.find(c => (dom && !free && c.domain === dom) || c.name.toLowerCase().startsWith(r.contact.organization.toLowerCase()));
    if (!co) { co = { id: uid('c'), name: `${r.contact.organization} (web)`, sector: 'Por definir', kind: 'prospecto', commercialOwner: 'u-com1', invited: false, active: false, domain: dom || 'sin-dominio', contacts: [{ id: uid('ct'), name: r.contact.name, email: r.contact.email ?? '', title: r.contact.phone ? `Tel. ${r.contact.phone}` : 'Contacto web' }], interactions: [], synthetic: true }; d.companies.push(co); }
    co.interactions.unshift({ id: uid('i'), at: nowIso(), type: 'Entrevista', note: `Solicitó entrevistar a ${r.professionalIds.length} perfil(es) (${r.code})`, by: r.contact.name });
    const pros = r.professionalIds.map(pid => d.professionals.find(p => p.id === pid)!).filter(Boolean); const techs = [...new Set(pros.flatMap(p => p.skills.filter(s => s.kind === 'principal').slice(0, 2).map(s => s.tech)))].slice(0, 4);
    const opp: Opportunity = { id: uid('o'), title: `Entrevista solicitada ${r.code}`, companyId: co.id, source: 'cliente', challenge: `El cliente pidió entrevistar a ${pros.length} perfil(es). Desafío por conversar en la entrevista.`, role: pros[0]?.specialty ?? 'Por definir', project: r.code, requirements: { mandatory: techs.length ? techs : ['Por definir'], desirable: [] }, location: 'Por definir', owner, status: 'En curso', createdAt: nowIso(), synthetic: true, validatedByTA: true, revealCompany: false };
    d.opportunities.unshift(opp);
    pros.forEach(p => { if (['Pausado', 'Archivado'].includes(p.status)) return; const t = nowIso(); d.applications.push({ id: uid('a'), opportunityId: opp.id, professionalId: p.id, stage: 'Pendiente de interés profesional', owner, nextAction: 'Esperar interés del profesional y confirmar horario', createdAt: t, updatedAt: t, history: [{ at: t, stage: 'Identificada', by: d.session!.userId }, { at: t, stage: 'Pendiente de validación', by: d.session!.userId }, { at: t, stage: 'Pendiente de interés profesional', by: d.session!.userId, note: `Entrevista solicitada ${r.code}` }] }); notify(d, p.id, `Tienes una oportunidad para conocer: ${opp.title}`, '/profesional'); });
    r.status = 'En coordinación'; r.companyId = co.id; r.opportunityId = opp.id; out = r; act(d, `Solicitud ${r.code} aceptada: oportunidad creada y perfiles consultados`, r.id); log(d, 'interview.accept', r.code);
  });
  return out;
}
/** Confirma uno de los dos horarios. Requiere que al menos un profesional haya expresado interés. */
export function confirmInterview(id: string, slot: 0 | 1): InterviewRequest {
  need('pipeline.write'); const s0 = getState(); const r0 = s0.interviews.find(x => x.id === id); if (!r0) throw new ValidationError({ id: 'Solicitud no encontrada' });
  if (r0.status !== 'En coordinación') throw new ValidationError({ estado: 'Primero acepta la solicitud para consultar a los profesionales.' });
  const apps = s0.applications.filter(a => a.opportunityId === r0.opportunityId && a.history.some(h => h.stage === 'Profesional interesado') && a.stage === 'Profesional interesado');
  if (!apps.length) throw new ValidationError({ interes: 'Aún ningún profesional confirmó su interés: no se puede confirmar el horario.' });
  apps.forEach(a => { moveApplication(a.id, 'Presentado al cliente'); moveApplication(a.id, 'Entrevista agendada'); });
  let out!: InterviewRequest;
  mutate(d => { const r = d.interviews.find(x => x.id === id)!; r.status = 'Confirmada'; r.confirmedSlot = slot; out = r; if (r.contact.email) pushMail(d, r.contact.email, confirmationEmail(r, talentsOf(d, apps.map(a => a.professionalId)))); act(d, `Entrevista ${r.code} confirmada`, r.id); log(d, 'interview.confirm', r.code, `opción ${slot + 1}`); });
  return out;
}
export function closeInterview(id: string, reason: string) {
  need('requests.triage'); if (reason.trim().length < 3) throw new ValidationError({ reason: 'Indica el motivo del cierre.' });
  mutate(d => { const r = d.interviews.find(x => x.id === id); if (!r) throw new ValidationError({ id: 'Solicitud no encontrada' }); r.status = 'Cerrada'; r.closeReason = reason.trim(); log(d, 'interview.close', r.code, reason.trim()); });
}
export function updateNotifyEmail(email: string) { need('clients.write'); if (!EMAIL_RE.test(email.trim())) throw new ValidationError({ email: 'Ingresa un correo válido.' }); mutate(d => { d.settings.notifyEmail = email.trim(); log(d, 'notify.update', 'plataforma'); }); }
export function updateContact(c: AppState['settings']['contact']) {
  need('clients.write'); if (c.label.trim().length < 3) throw new ValidationError({ label: 'Indica el nombre del canal.' }); if (c.href && !/^(https?:\/\/|mailto:|tel:)/i.test(c.href.trim())) throw new ValidationError({ href: 'El enlace debe empezar con https://, mailto: o tel:.' });
  mutate(d => { d.settings.contact = { label: c.label.trim(), detail: c.detail.trim(), href: c.href.trim() }; log(d, 'contact.update', 'plataforma'); });
}
export function updatePlan(plan: AppState['settings']['plan']) {
  need('clients.write'); const err = validatePlan(plan); if (err) throw new ValidationError({ plan: err });
  mutate(d => { d.settings.plan = plan; log(d, 'plan.update', 'plataforma', JSON.stringify(plan.discounts)); });
}
export const listMyRequests = () => { const s = sess(); return getState().requests.filter(r => r.companyId === s?.companyId); };

// ---------- Centro de operaciones: profesionales ----------
export const listProfessionals = (): Professional[] => { need('professionals.read'); return getState().professionals; };
export function getProfessional(id: string) { need('professionals.read'); const s = getState(); const p = s.professionals.find(x => x.id === id); return p ? { pro: p, internal: s.internals[id] } : undefined; }

export interface ProForm { name: string; specialty: string; family: string; years: number; seniority: Seniority; industries: string[]; techs: string[]; availability: Availability; modalities: Modality[]; location: string; summary?: string; nextChallenge?: string }
export function validateProForm(f: Partial<ProForm>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!f.name || f.name.trim().length < 3) e.name = 'Ingresa el nombre (mínimo 3 caracteres).';
  if (!f.specialty?.trim()) e.specialty = 'Indica la especialidad.';
  if (!f.family) e.family = 'Selecciona una familia tecnológica.';
  if (f.years === undefined || Number.isNaN(f.years) || f.years < 0 || f.years > 50) e.years = 'Años de experiencia entre 0 y 50.';
  if (!f.seniority || !SENIORITIES.includes(f.seniority)) e.seniority = 'Selecciona un seniority.';
  return e;
}
function buildProfessional(d: AppState, f: ProForm, status: ProfileStatus = 'Pendiente de caracterización'): Professional {
  const n = d.professionals.length + 1; const parts = f.name.trim().split(/\s+/);
  const skills: ProSkill[] = f.techs.map((tech, k) => ({ tech, kind: k < 4 ? 'principal' : 'secundaria', declaredLevel: 'Experiencia práctica', evidence: ['self'], status: 'autodeclarado' }));
  return {
    id: uid('p'), code: `KN-${100 + n}`, name: f.name.trim(), initials: ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase(), specialty: f.specialty.trim(), family: f.family, years: f.years, seniority: f.seniority,
    skills, industries: f.industries, summary: f.summary ?? '', nextChallenge: f.nextChallenge ?? '', aspirations: [], availability: f.availability, modalities: f.modalities, location: f.location || 'No informada',
    experience: [], projects: [], certifications: [], learning: [],
    consent: { publish: false, showName: false, showPhoto: false, showAvailability: false, showProjects: false, cvOnRequest: false, video: false, updatedAt: nowIso(), version: 0 },
    status, programEntry: nowIso(), rotationKey: Math.floor(Math.random() * 1e6), synthetic: true,
  };
}
export function createProfessional(f: ProForm): Professional {
  need('professionals.write'); const e = validateProForm(f); if (Object.keys(e).length) throw new ValidationError(e);
  let created!: Professional;
  mutate(d => {
    created = buildProfessional(d, f); d.professionals.push(created);
    d.internals[created.id] = { professionalId: created.id, ownerId: d.session!.userId, notes: [], interviews: [], history: [{ at: nowIso(), by: actorName(d), change: 'Perfil creado manualmente' }], lastActionAt: nowIso() };
    log(d, 'professional.create', created.id); act(d, `Perfil ${created.code} creado`, created.id);
  });
  return created;
}
export function updateProfessional(id: string, patch: Partial<Pick<Professional, 'specialty' | 'family' | 'years' | 'seniority' | 'summary' | 'nextChallenge' | 'availability' | 'modalities' | 'location' | 'industries' | 'aspirations'>>, change = 'Perfil editado') {
  need('professionals.write');
  if (patch.years !== undefined && (patch.years < 0 || patch.years > 50)) throw new ValidationError({ years: 'Años de experiencia entre 0 y 50.' });
  mutate(d => { const p = d.professionals.find(x => x.id === id); if (!p) throw new ValidationError({ id: 'No encontrado' }); Object.assign(p, patch); d.internals[id].history.unshift({ at: nowIso(), by: actorName(d), change }); d.internals[id].lastActionAt = nowIso(); log(d, 'professional.update', id, change); });
}
export function setProfileStatus(id: string, status: ProfileStatus) {
  need('professionals.write'); if (!PROFILE_STATUSES.includes(status)) throw new ValidationError({ status: 'Estado inválido' });
  mutate(d => {
    const p = d.professionals.find(x => x.id === id)!;
    if (status === 'Publicado') {
      if (!p.consent.publish) throw new ValidationError({ consent: 'No se puede publicar: el profesional aún no autoriza su visibilidad (consentimiento).' });
      if (!can(d.session?.role, 'professionals.validate')) throw new ValidationError({ rol: 'Solo Talent Acquisition puede publicar un perfil validado.' });
      if (!p.summary || !p.nextChallenge || !p.skills.some(s => s.status === 'validado')) throw new ValidationError({ perfil: 'Para publicar, el perfil necesita resumen, próximo desafío y al menos una tecnología validada.' });
    }
    const prev = p.status; p.status = status;
    if (status !== 'Publicado' && p.consent.publish && (status === 'Pausado' || status === 'Archivado')) { /* visibilidad se corta por estado */ }
    d.internals[id].history.unshift({ at: nowIso(), by: actorName(d), change: `Estado: ${prev} → ${status}` }); d.internals[id].lastActionAt = nowIso();
    act(d, `${p.code}: ${prev} → ${status}`, id); log(d, 'professional.status', id, `${prev}→${status}`);
  });
}
export function validateSkill(id: string, tech: string, level: SkillLevel) {
  need('professionals.validate'); if (!SKILL_LEVELS.includes(level)) throw new ValidationError({ level: 'Nivel inválido' });
  mutate(d => {
    const p = d.professionals.find(x => x.id === id)!; const s = p.skills.find(x => x.tech === tech); if (!s) throw new ValidationError({ tech: 'La tecnología no está en el perfil.' });
    s.validatedLevel = level; s.status = 'validado'; if (!s.evidence.includes('ta')) s.evidence.push('ta');
    d.internals[id].history.unshift({ at: nowIso(), by: actorName(d), change: `Validó ${tech} (${level})` }); d.internals[id].lastActionAt = nowIso(); log(d, 'skill.validate', id, tech);
  });
}
export function addNote(id: string, text: string) { need('internal.notes'); if (text.trim().length < 3) throw new ValidationError({ text: 'Escribe una observación.' }); mutate(d => { d.internals[id].notes.unshift({ id: uid('n'), at: nowIso(), by: actorName(d), text: text.trim() }); d.internals[id].lastActionAt = nowIso(); log(d, 'note.add', id); }); }
export function addInterview(id: string, summary: string, outcome: 'positiva' | 'con observaciones') { need('professionals.validate'); if (summary.trim().length < 10) throw new ValidationError({ summary: 'Resume la entrevista (mínimo 10 caracteres).' }); mutate(d => { d.internals[id].interviews.unshift({ id: uid('iv'), at: nowIso(), by: actorName(d), summary: summary.trim(), outcome }); d.internals[id].lastActionAt = nowIso(); log(d, 'interview.add', id); }); }
export function assignOwner(id: string, ownerId: string) { need('professionals.write'); mutate(d => { d.internals[id].ownerId = ownerId; d.internals[id].history.unshift({ at: nowIso(), by: actorName(d), change: `Responsable: ${USERS.find(u => u.id === ownerId)?.name}` }); log(d, 'owner.assign', id, ownerId); }); }

/** Consentimiento granular y revocable. El propio profesional o Talent Acquisition (registrando una autorización recibida). */
export function setConsent(id: string, patch: Partial<Professional['consent']>) {
  const s = sess(); const own = s?.role === 'profesional' && s.professionalId === id;
  if (!own) need('consent.manage');
  mutate(d => {
    const p = d.professionals.find(x => x.id === id)!; const before = p.consent.publish;
    p.consent = { ...p.consent, ...patch, updatedAt: nowIso(), version: p.consent.version + 1 };
    if (before && !p.consent.publish && p.status === 'Publicado') { p.status = 'Pausado'; act(d, `${p.code}: visibilidad retirada por el profesional (consentimiento revocado)`, id); }
    if (!before && p.consent.publish && p.status === 'Pausado') p.status = 'Pendiente de autorización';
    d.internals[id].history.unshift({ at: nowIso(), by: actorName(d), change: `Consentimiento actualizado (v${p.consent.version})` }); log(d, 'consent.update', id, JSON.stringify(patch));
  });
}

// ---------- Importación ----------
export interface ImportRow { name: string; specialty: string; family: string; years: number; seniority: Seniority; industries: string[]; techs: string[]; availability: Availability; modalities: Modality[]; location: string; summary?: string; nextChallenge?: string }
export function importProfessionals(rows: ImportRow[]): { created: number } {
  need('import.run'); if (!rows.length) throw new ValidationError({ rows: 'No hay filas válidas para importar.' });
  mutate(d => {
    rows.forEach(r => { const e = validateProForm(r); if (Object.keys(e).length) throw new ValidationError(e, 'Hay filas inválidas; corrige antes de importar.'); const p = buildProfessional(d, r); d.professionals.push(p); d.internals[p.id] = { professionalId: p.id, ownerId: d.session!.userId, notes: [], interviews: [], history: [{ at: nowIso(), by: actorName(d), change: 'Importado desde Excel/CSV' }], lastActionAt: nowIso() }; });
    log(d, 'import.run', 'professionals', `${rows.length} filas`); act(d, `Importación: ${rows.length} perfil(es) creados como «Pendiente de caracterización»`);
  });
  return { created: rows.length };
}

// ---------- Oportunidades, matching y pipeline ----------
const internalSubject = (p: Professional): MatchSubject => ({
  id: p.id, skills: p.skills.map(s => ({ tech: s.tech, level: s.validatedLevel ?? s.declaredLevel, validated: s.status === 'validado', evidence: s.evidence })),
  seniority: p.seniority, industries: p.industries, certifications: p.certifications.map(c => c.name), availability: p.availability, modalities: p.modalities,
});
export const eligibleForMatching = (p: Professional) => !['Archivado', 'Pausado', 'Pendiente de caracterización'].includes(p.status);
export function matchOpportunityInternal(oppId: string): { pro: Professional; match: MatchResult }[] {
  need('radar.use'); const s = getState(); const o = s.opportunities.find(x => x.id === oppId)!;
  const pool = s.professionals.filter(eligibleForMatching); const byId = new Map(pool.map(p => [p.id, p]));
  return matchMany(pool.map(internalSubject), o.requirements, dailySeed('ta')).map(m => ({ pro: byId.get(m.id)!, match: m }));
}
/** Matching inverso: qué oportunidades podrían ser relevantes para una persona. */
export function inverseMatch(proId: string): { opp: Opportunity; match: MatchResult }[] {
  need('radar.use'); const s = getState(); const p = s.professionals.find(x => x.id === proId)!; const subj = internalSubject(p);
  return s.opportunities.filter(o => o.status !== 'Cerrada').map(o => ({ opp: o, match: matchMany([subj], o.requirements, 'x')[0] })).filter(x => x.match);
}
export interface OppInput { title: string; companyId: string; source: Opportunity['source']; challenge: string; role: string; mandatory: string[]; desirable: string[]; seniority?: Seniority; industry?: string; modality?: Modality; startDate?: string; location: string; owner: string }
export function validateOpp(i: Partial<OppInput>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!i.title || i.title.trim().length < 5) e.title = 'Título de al menos 5 caracteres.';
  if (!i.companyId) e.companyId = 'Selecciona la empresa.';
  if (!i.challenge || i.challenge.trim().length < 20) e.challenge = 'Describe el desafío (mínimo 20 caracteres).';
  if (!i.role?.trim()) e.role = 'Indica el rol.';
  if (!i.mandatory?.length) e.mandatory = 'Agrega al menos una capacidad obligatoria.';
  if (i.startDate && Number.isNaN(new Date(i.startDate).getTime())) e.startDate = 'Fecha inválida.';
  return e;
}
export function createOpportunity(i: OppInput, fromRequestId?: string): Opportunity {
  need('opportunities.write'); const e = validateOpp(i); if (Object.keys(e).length) throw new ValidationError(e);
  const o: Opportunity = { id: uid('o'), title: i.title.trim(), companyId: i.companyId, source: i.source, challenge: i.challenge.trim(), role: i.role.trim(), project: i.title.trim(), requirements: { mandatory: i.mandatory, desirable: i.desirable, seniority: i.seniority, industry: i.industry, modality: i.modality, startDate: i.startDate }, location: i.location || 'Por definir', owner: i.owner, status: 'Abierta', createdAt: nowIso(), synthetic: true, validatedByTA: can(sess()?.role, 'professionals.validate'), revealCompany: false };
  mutate(d => { d.opportunities.unshift(o); if (fromRequestId) { const r = d.requests.find(x => x.id === fromRequestId); if (r) { r.opportunityId = o.id; r.status = 'Convertida en oportunidad'; } } act(d, `Oportunidad creada: ${o.title}`, o.id); log(d, 'opportunity.create', o.id); });
  return o;
}
export function linkProfessional(oppId: string, proId: string, stage: Stage = 'Identificada'): Application {
  need('pipeline.write'); let app!: Application;
  mutate(d => {
    const o = d.opportunities.find(x => x.id === oppId); const p = d.professionals.find(x => x.id === proId); if (!o || !p) throw new ValidationError({ id: 'No encontrado' });
    if (['Archivado', 'Pausado'].includes(p.status)) throw new ValidationError({ perfil: `${p.code} no está activo en el programa y no puede vincularse.` });
    if (d.applications.some(a => a.opportunityId === oppId && a.professionalId === proId)) throw new ValidationError({ perfil: `${p.code} ya está vinculado a esta oportunidad.` });
    app = { id: uid('a'), opportunityId: oppId, professionalId: proId, stage, owner: o.owner, nextAction: 'Validar oportunidad con Talent Acquisition', history: [{ at: nowIso(), stage, by: d.session!.userId }], createdAt: nowIso(), updatedAt: nowIso() };
    d.applications.push(app); d.internals[proId].lastActionAt = nowIso(); act(d, `${p.code} vinculado a «${o.title}»`, app.id); log(d, 'application.link', app.id);
  });
  return app;
}
export function convertRequest(requestId: string, extra: { mandatory: string[]; desirable?: string[]; seniority?: Seniority; role?: string; owner: string }): Opportunity {
  need('requests.triage'); need('opportunities.write'); const s = getState(); const r = s.requests.find(x => x.id === requestId); if (!r) throw new ValidationError({ id: 'Solicitud no encontrada' });
  if (r.opportunityId) throw new ValidationError({ id: 'La solicitud ya fue convertida en oportunidad.' });
  const o = createOpportunity({ title: r.title, companyId: r.companyId, source: 'cliente', challenge: r.challenge, role: extra.role ?? r.details?.role ?? 'Por definir', mandatory: extra.mandatory.length ? extra.mandatory : r.techs, desirable: extra.desirable ?? [], seniority: extra.seniority, modality: r.details?.modality as Modality | undefined, startDate: r.details?.startDate, location: r.details?.location ?? 'Por definir', owner: extra.owner }, requestId);
  r.professionalIds.forEach(pid => { try { linkProfessional(o.id, pid, 'Pendiente de validación'); } catch { /* ya vinculado o inactivo */ } });
  return o;
}
export function setRequestStatus(id: string, status: ClientRequest['status'], assignedTo?: string) { need('requests.triage'); mutate(d => { const r = d.requests.find(x => x.id === id)!; r.status = status; if (assignedTo) r.assignedTo = assignedTo; log(d, 'request.status', id, status); }); }

const idx = (s: Stage) => STAGES.indexOf(s);
const reachedStage = (a: Application, s: Stage) => a.history.some(h => h.stage === s);
export function checkTransition(a: Application, to: Stage, opts: { reason?: string; startDate?: string } = {}): string | null {
  if (to === a.stage) return null;
  if (to === 'Cerrada sin reubicación') return opts.reason?.trim() ? null : 'Indica el motivo del cierre (por ejemplo: el cliente optó por otro perfil).';
  if (idx(to) >= idx('Pendiente de interés profesional') && !reachedStage(a, 'Pendiente de validación') && a.stage !== 'Pendiente de validación') return 'Primero valida la oportunidad con Talent Acquisition («Pendiente de validación»).';
  if (idx(to) >= idx('Presentado al cliente') && !reachedStage(a, 'Profesional interesado')) return 'No se puede presentar al cliente sin el interés expresado por el profesional.';
  if (to === 'Reubicación confirmada' && !reachedStage(a, 'Oferta')) return 'Registra primero la oferta antes de confirmar la reubicación.';
  if (to === 'Asignación iniciada') {
    if (!reachedStage(a, 'Reubicación confirmada')) return 'Confirma la reubicación antes de registrar el inicio de la asignación.';
    if (!opts.startDate) return 'Indica la fecha real de inicio de la asignación.';
    if (new Date(opts.startDate).getTime() > Date.now() + 86400000) return 'La asignación solo se considera iniciada cuando la fecha de inicio ya ocurrió.';
  }
  return null;
}
export function moveApplication(id: string, to: Stage, opts: { reason?: string; startDate?: string; note?: string } = {}) {
  need('pipeline.write');
  mutate(d => {
    const a = d.applications.find(x => x.id === id); if (!a) throw new ValidationError({ id: 'No encontrado' });
    const err = checkTransition(a, to, opts); if (err) throw new ValidationError({ etapa: err });
    const p = d.professionals.find(x => x.id === a.professionalId)!; const o = d.opportunities.find(x => x.id === a.opportunityId)!; const from = a.stage;
    a.stage = to; a.updatedAt = nowIso(); a.history.push({ at: nowIso(), stage: to, by: d.session!.userId, note: opts.note ?? opts.reason });
    if (to === 'Cerrada sin reubicación') { a.closeReason = opts.reason; a.nextAction = undefined; a.nextActionDue = undefined; }
    if (to === 'Pendiente de interés profesional') notify(d, p.id, `Tienes una oportunidad para conocer: ${o.title}`, '/profesional');
    if (to === 'Asignación iniciada') {
      a.startDate = opts.startDate; a.nextAction = undefined; a.nextActionDue = undefined; p.status = 'Pausado'; o.status = 'En curso';
      d.applications.filter(x => x.professionalId === p.id && x.id !== a.id && x.stage !== 'Cerrada sin reubicación' && x.stage !== 'Asignación iniciada').forEach(x => { x.stage = 'Cerrada sin reubicación'; x.closeReason = 'El profesional inició otra asignación'; x.history.push({ at: nowIso(), stage: x.stage, by: d.session!.userId, note: x.closeReason }); });
    }
    d.internals[p.id].lastActionAt = nowIso(); act(d, `${p.code}: «${from}» → «${to}» en «${o.title}»`, a.id); log(d, 'application.move', a.id, `${from}→${to}`);
  });
}
export function setNextAction(id: string, text: string, due?: string) { need('pipeline.write'); mutate(d => { const a = d.applications.find(x => x.id === id)!; a.nextAction = text.trim() || undefined; a.nextActionDue = due || undefined; a.updatedAt = nowIso(); log(d, 'application.next', id); }); }
export function setOpportunityStatus(id: string, status: Opportunity['status']) { need('opportunities.write'); mutate(d => { d.opportunities.find(x => x.id === id)!.status = status; log(d, 'opportunity.status', id, status); }); }

export interface Alert { id: string; kind: string; text: string; link: string; severity: 'info' | 'atención' }
export function computeAlerts(s: AppState, now = Date.now()): Alert[] {
  const out: Alert[] = []; const stale = s.settings.staleDays * 86400000;
  s.opportunities.filter(o => o.status !== 'Cerrada').forEach(o => {
    const linked = new Set(s.applications.filter(a => a.opportunityId === o.id).map(a => a.professionalId));
    s.professionals.filter(eligibleForMatching).filter(p => !linked.has(p.id)).forEach(p => {
      const m = matchMany([internalSubject(p)], o.requirements, 'x')[0]; if (m?.category === 'Coincidencia relevante') out.push({ id: `m-${o.id}-${p.id}`, kind: 'Oportunidad compatible', text: `${p.code} es compatible con «${o.title}»`, link: '/control/radar', severity: 'info' });
    });
    if (!s.applications.some(a => a.opportunityId === o.id) && now - new Date(o.createdAt).getTime() > stale) out.push({ id: `ns-${o.id}`, kind: 'Sin seguimiento', text: `«${o.title}» no tiene profesionales vinculados`, link: '/control/radar', severity: 'atención' });
  });
  s.applications.forEach(a => {
    const pro = s.professionals.find(p => p.id === a.professionalId)!; const o = s.opportunities.find(x => x.id === a.opportunityId)!;
    if (a.stage === 'Entrevista agendada') out.push({ id: `iv-${a.id}`, kind: 'Entrevista pendiente', text: `Entrevista de ${pro.code} para «${o.title}»`, link: '/control/pipeline', severity: 'info' });
    if (a.stage === 'Feedback pendiente') out.push({ id: `fb-${a.id}`, kind: 'Feedback del cliente', text: `Falta feedback del cliente por ${pro.code} («${o.title}»)`, link: '/control/pipeline', severity: 'atención' });
    if (a.nextActionDue && new Date(a.nextActionDue).getTime() < now && !['Asignación iniciada', 'Cerrada sin reubicación'].includes(a.stage)) out.push({ id: `nd-${a.id}`, kind: 'Acción vencida', text: `${pro.code}: «${a.nextAction}» (vencida ${a.nextActionDue})`, link: '/control/pipeline', severity: 'atención' });
  });
  s.professionals.filter(p => ['Publicado', 'Caracterizado', 'En validación', 'Pendiente de autorización', 'Pendiente de caracterización'].includes(p.status)).forEach(p => {
    if (now - new Date(s.internals[p.id]?.lastActionAt ?? 0).getTime() > stale) out.push({ id: `st-${p.id}`, kind: 'Sin actividad reciente', text: `${p.code} lleva más de ${s.settings.staleDays} días sin acciones registradas`, link: '/control/profesionales', severity: 'atención' });
    if (!p.summary || !p.nextChallenge) out.push({ id: `up-${p.id}`, kind: 'Perfil por actualizar', text: `${p.code} tiene información incompleta`, link: '/control/profesionales', severity: 'info' });
  });
  return out;
}

// ---------- Clientes ----------
export function createCompany(name: string, sector: string, kind: Company['kind'], domain: string, owner: string, contact: { name: string; email: string; title: string }): Company {
  need('clients.write'); const e: Record<string, string> = {};
  if (name.trim().length < 3) e.name = 'Nombre de al menos 3 caracteres.'; if (!sector.trim()) e.sector = 'Indica el sector.';
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain.trim())) e.domain = 'Dominio inválido (ej. empresa.cl).';
  if (contact.name.trim().length < 3) e.contactName = 'Nombre del contacto requerido.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email) || !contact.email.toLowerCase().endsWith('@' + domain.trim().toLowerCase())) e.contactEmail = 'El correo debe pertenecer al dominio de la empresa.';
  if (Object.keys(e).length) throw new ValidationError(e);
  const c: Company = { id: uid('c'), name: name.trim(), sector, kind, commercialOwner: owner, invited: false, active: false, domain: domain.trim().toLowerCase(), contacts: [{ id: uid('ct'), ...contact }], interactions: [], synthetic: true };
  mutate(d => { d.companies.push(c); log(d, 'company.create', c.id); act(d, `Empresa creada: ${c.name}`, c.id); }); return c;
}
export function inviteCompany(id: string): string {
  need('clients.write'); const token = `demo-${Math.random().toString(36).slice(2, 10)}`;
  mutate(d => { const c = d.companies.find(x => x.id === id)!; c.invited = true; c.active = true; c.interactions.unshift({ id: uid('i'), at: nowIso(), type: 'Invitación', note: 'Invitación privada generada (token de demostración, expira en 7 días)', by: actorName(d) }); log(d, 'company.invite', id, 'token demo'); });
  return token;
}
export function revokeCompanyAccess(id: string) { need('clients.write'); mutate(d => { const c = d.companies.find(x => x.id === id)!; c.invited = false; c.active = false; log(d, 'company.revoke', id); }); }
export function logInteraction(id: string, type: string, note: string) { need('clients.write'); if (note.trim().length < 3) throw new ValidationError({ note: 'Describe la interacción.' }); mutate(d => { d.companies.find(x => x.id === id)!.interactions.unshift({ id: uid('i'), at: nowIso(), type, note: note.trim(), by: actorName(d) }); }); }
export function setCompanyNextAction(id: string, text: string, due: string) { need('clients.write'); if (!text.trim() || !due) throw new ValidationError({ next: 'Indica la acción y la fecha.' }); mutate(d => { d.companies.find(x => x.id === id)!.nextAction = { text: text.trim(), due }; }); }
export function setCompanyOwner(id: string, owner: string) { need('clients.write'); mutate(d => { d.companies.find(x => x.id === id)!.commercialOwner = owner; log(d, 'company.owner', id, owner); }); }

// ---------- Portal del profesional ----------
function ownPro(): string { const s = sess(); if (s?.role !== 'profesional' || !s.professionalId) throw new ValidationError({ sesion: 'Requiere sesión de profesional.' }); return s.professionalId; }
export function myProfile(): Professional { need('own.profile'); const id = ownPro(); return getState().professionals.find(p => p.id === id)!; }
export function myOpportunities() {
  need('own.profile'); const id = ownPro(); const s = getState();
  return s.applications.filter(a => a.professionalId === id && idx(a.stage) >= idx('Pendiente de interés profesional')).map(a => ({ app: a, opp: s.opportunities.find(o => o.id === a.opportunityId)!, company: s.companies.find(c => c.id === s.opportunities.find(o => o.id === a.opportunityId)!.companyId)! }));
}
export function respondInterest(appId: string, interested: boolean, note = '') {
  need('own.profile'); const id = ownPro();
  mutate(d => {
    const a = d.applications.find(x => x.id === appId && x.professionalId === id); if (!a) throw new ValidationError({ id: 'Oportunidad no encontrada' });
    if (a.stage !== 'Pendiente de interés profesional') throw new ValidationError({ etapa: 'Esta oportunidad ya fue respondida.' });
    const p = d.professionals.find(x => x.id === id)!; const o = d.opportunities.find(x => x.id === a.opportunityId)!;
    a.stage = interested ? 'Profesional interesado' : 'Cerrada sin reubicación'; a.updatedAt = nowIso();
    if (!interested) a.closeReason = 'El profesional prefirió no continuar con esta oportunidad';
    a.history.push({ at: nowIso(), stage: a.stage, by: id, note: note || undefined });
    if (interested) { a.nextAction = 'Presentar al cliente'; a.nextActionDue = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10); }
    USERS.filter(u => u.id === a.owner).forEach(u => notify(d, u.id, `${p.code} ${interested ? 'manifestó interés en' : 'prefiere no continuar con'} «${o.title}»`, '/control/pipeline'));
    act(d, `${p.code} ${interested ? 'manifestó interés' : 'declinó'} en «${o.title}»`, a.id); log(d, 'interest.respond', a.id, String(interested));
  });
}
export function updateMyProfile(patch: { summary?: string; nextChallenge?: string; aspirations?: string[]; modalities?: Modality[]; availability?: Availability; location?: string }) {
  need('own.profile'); const id = ownPro();
  if (patch.summary !== undefined && patch.summary.trim().length < 20) throw new ValidationError({ summary: 'Cuéntanos con al menos 20 caracteres qué puedes aportar.' });
  if (patch.nextChallenge !== undefined && patch.nextChallenge.trim().length < 10) throw new ValidationError({ nextChallenge: 'Describe tu próximo desafío (mínimo 10 caracteres).' });
  if (patch.modalities && !patch.modalities.length) throw new ValidationError({ modalities: 'Selecciona al menos una modalidad.' });
  mutate(d => { const p = d.professionals.find(x => x.id === id)!; Object.assign(p, patch); d.internals[id].history.unshift({ at: nowIso(), by: p.name, change: 'Actualizó su información (pendiente de revisión por Talent Acquisition)' }); d.internals[id].lastActionAt = nowIso(); log(d, 'profile.self_update', id); });
}
export function declareSkill(tech: string, level: SkillLevel, years?: number) {
  need('own.profile'); const id = ownPro(); if (!tech.trim()) throw new ValidationError({ tech: 'Indica la tecnología.' });
  mutate(d => { const p = d.professionals.find(x => x.id === id)!; if (p.skills.some(s => s.tech.toLowerCase() === tech.trim().toLowerCase())) throw new ValidationError({ tech: 'Esa tecnología ya está en tu perfil.' }); p.skills.push({ tech: tech.trim(), kind: 'secundaria', declaredLevel: level, years, lastUsed: new Date().getFullYear(), evidence: ['self'], status: 'autodeclarado' }); d.internals[id].history.unshift({ at: nowIso(), by: p.name, change: `Declaró ${tech} (autodeclarado)` }); log(d, 'skill.declare', id, tech); });
}
export function addMyCertification(name: string, issuer: string, year?: number, inProgress = false) {
  need('own.profile'); const id = ownPro(); if (name.trim().length < 3) throw new ValidationError({ name: 'Nombre de la certificación requerido.' });
  mutate(d => { const p = d.professionals.find(x => x.id === id)!; p.certifications.push({ name: name.trim(), issuer: issuer.trim() || 'No informado', year, inProgress }); d.internals[id].history.unshift({ at: nowIso(), by: p.name, change: `Agregó certificación ${name} (pendiente de validación)` }); log(d, 'cert.add', id); });
}
export function requestCorrection(text: string) {
  need('own.profile'); const id = ownPro(); if (text.trim().length < 10) throw new ValidationError({ text: 'Describe la corrección (mínimo 10 caracteres).' });
  mutate(d => { const p = d.professionals.find(x => x.id === id)!; d.internals[id].notes.unshift({ id: uid('n'), at: nowIso(), by: p.name, text: `[Solicitud de corrección del profesional] ${text.trim()}` }); USERS.filter(u => u.role === 'talent_acquisition').forEach(u => notify(d, u.id, `${p.code} solicitó una corrección de su perfil`, '/control/profesionales')); log(d, 'correction.request', id); });
}
export function contactTeam(text: string) {
  need('own.profile'); const id = ownPro(); if (text.trim().length < 5) throw new ValidationError({ text: 'Escribe tu mensaje.' });
  mutate(d => { const p = d.professionals.find(x => x.id === id)!; const owner = d.internals[id].ownerId; notify(d, owner, `${p.code} escribió al equipo: «${text.trim().slice(0, 140)}»`, '/control/profesionales'); d.internals[id].lastActionAt = nowIso(); log(d, 'contact.team', id); });
}

// ---------- Administración ----------
// ---------- Costos (CONFIDENCIAL) ----------
export function listCosts() { need('costs.view'); mutate(d => log(d, 'costs.view', 'costos', 'Consulta de costos')); return getState().costs; }
export function setCost(proId: string, v: { baseSalary: number; gratification: number; bonuses: number; otherMonthly: number }) {
  need('costs.edit'); const e: Record<string, string> = {};
  (Object.keys(v) as (keyof typeof v)[]).forEach(k => { if (!Number.isFinite(v[k]) || v[k] < 0 || v[k] > 100000000) e[k] = 'Ingresa un monto válido (0 a 100.000.000).'; });
  if (!(v.baseSalary > 0)) e.baseSalary = 'El sueldo base debe ser mayor que 0.';
  if (Object.keys(e).length) throw new ValidationError(e);
  mutate(d => { if (!d.professionals.some(p => p.id === proId)) throw new ValidationError({ id: 'Profesional no encontrado' }); d.costs[proId] = { professionalId: proId, ...v, updatedAt: nowIso(), updatedBy: d.session!.userId, synthetic: true }; log(d, 'costs.edit', proId, 'Actualización de costo (montos no registrados en auditoría)'); });
}
export function importCosts(rows: { code: string; baseSalary: number; gratification: number; bonuses: number; otherMonthly: number }[]): { updated: number } {
  need('costs.edit'); if (!rows.length) throw new ValidationError({ rows: 'No hay filas para importar.' });
  mutate(d => { rows.forEach(r => { const p = d.professionals.find(x => x.code === r.code); if (!p) throw new ValidationError({ code: `Código desconocido: ${r.code}` }); if (!(r.baseSalary > 0) || [r.gratification, r.bonuses, r.otherMonthly].some(x => !Number.isFinite(x) || x < 0)) throw new ValidationError({ monto: `Montos inválidos en ${r.code}` }); d.costs[p.id] = { professionalId: p.id, baseSalary: r.baseSalary, gratification: r.gratification, bonuses: r.bonuses, otherMonthly: r.otherMonthly, updatedAt: nowIso(), updatedBy: d.session!.userId, synthetic: true }; }); log(d, 'costs.import', 'costos', `${rows.length} filas`); });
  return { updated: rows.length };
}
export function updateCostParams(p: Partial<Pick<AppState['settings'], 'employerPct' | 'provisionsPct' | 'amberDays' | 'redDays' | 'costThresholdClp'>>) {
  need('costs.edit'); const n = { ...getState().settings, ...p };
  if (n.employerPct < 0 || n.employerPct > 60 || n.provisionsPct < 0 || n.provisionsPct > 60) throw new ValidationError({ pct: 'Los porcentajes deben estar entre 0 y 60.' });
  if (n.amberDays < 1 || n.redDays <= n.amberDays) throw new ValidationError({ days: 'El umbral alto debe ser mayor que el medio.' });
  mutate(d => { Object.assign(d.settings, p); log(d, 'costs.params', 'plataforma', JSON.stringify(p)); });
}
export const listAudit = () => { need('audit.view'); return getState().audit; };
export const listAccessLog = () => { need('audit.view'); return getState().accessLog; };
export function updateSettings(p: Partial<AppState['settings']>) { need('settings.edit'); mutate(d => { Object.assign(d.settings, p); log(d, 'settings.update', 'plataforma', JSON.stringify(p)); }); }
export function markNotificationsRead(to: string) { mutate(d => { d.notifications.filter(n => n.to === to).forEach(n => (n.read = true)); }); }
export const resetState = (fresh: AppState) => setState(fresh);
