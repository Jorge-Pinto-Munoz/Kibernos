// Solicitud de entrevista: validación de horarios y construcción del correo para Kibernum. Los correos usan SOLO códigos de perfil (sin nombres).
import type { InterviewRequest, InterviewSlot } from './types';
import type { ClientTalent } from './clientView';

export const DURATIONS = [30, 45, 60];
export const BUSINESS_START = '08:00'; export const BUSINESS_END = '19:00';
const toDate = (s: InterviewSlot) => new Date(`${s.date}T${s.time || '00:00'}:00`);
export const tomorrowIso = (now = Date.now()) => new Date(now + 86400000).toISOString().slice(0, 10);

export function validateSlot(s: InterviewSlot, label: string, now = Date.now()): string | null {
  if (!s.date) return `${label}: elige una fecha.`; if (!s.time) return `${label}: elige una hora.`;
  const d = toDate(s); if (Number.isNaN(d.getTime())) return `${label}: fecha u hora inválida.`;
  if (s.date < tomorrowIso(now)) return `${label}: elige una fecha desde mañana.`;
  const wd = new Date(`${s.date}T12:00:00`).getDay(); if (wd === 0 || wd === 6) return `${label}: elige un día hábil (lunes a viernes).`;
  if (s.time < BUSINESS_START || s.time > BUSINESS_END) return `${label}: elige una hora entre ${BUSINESS_START} y ${BUSINESS_END}.`;
  return null;
}
export function validateSlots(a: InterviewSlot, b: InterviewSlot, now = Date.now()): Record<string, string> {
  const e: Record<string, string> = {}; const ea = validateSlot(a, 'Opción 1', now); const eb = validateSlot(b, 'Opción 2', now); if (ea) e.slot1 = ea; if (eb) e.slot2 = eb;
  if (!ea && !eb && Math.abs(toDate(a).getTime() - toDate(b).getTime()) < 3600000) e.slot2 = 'Opción 2: propón un horario que difiera al menos 1 hora de la opción 1.';
  return e;
}
export const fmtSlot = (s: InterviewSlot) => `${new Date(`${s.date}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'long', day: '2-digit', month: 'long' })} a las ${s.time}`;

export function describeProfile(t: ClientTalent) { return `${t.code} · ${t.seniority} ${t.specialty} (${t.skills.filter(s => s.kind === 'principal').slice(0, 4).map(s => s.tech).join(', ')}) · ${t.years} años`; }
export function interviewEmail(r: InterviewRequest, ts: ClientTalent[]): { subject: string; body: string } {
  const c = r.contact;
  return {
    subject: `Solicitud de entrevista ${r.code} · ${ts.length} perfil${ts.length === 1 ? '' : 'es'} · ${c.organization}`,
    body: [`Nueva solicitud de entrevista ${r.code}`, '', `Perfiles a entrevistar (${ts.length}):`, ...ts.map(t => `  • ${describeProfile(t)}`), '',
      'Horarios propuestos por el cliente:', `  Opción 1: ${fmtSlot(r.slots[0])}`, `  Opción 2: ${fmtSlot(r.slots[1])}`, `  Duración estimada: ${r.durationMin} minutos`, '',
      `Contacto del cliente: ${c.name} · ${c.organization}`, `  ${c.email ? `Correo: ${c.email}` : ''}${c.email && c.phone ? ' · ' : ''}${c.phone ? `Teléfono: ${c.phone}` : ''}`, ...(r.notes ? ['', `Comentarios: ${r.notes}`] : []), '',
      'Siguiente paso: consultar interés y disponibilidad de cada profesional y confirmar uno de los dos horarios.'].join('\n'),
  };
}
export function confirmationEmail(r: InterviewRequest, ts: ClientTalent[]): { subject: string; body: string } {
  const slot = r.slots[r.confirmedSlot ?? 0];
  return { subject: `Entrevista confirmada ${r.code}`, body: [`Hola ${r.contact.name},`, '', `Confirmamos tu entrevista para el ${fmtSlot(slot)} (${r.durationMin} minutos).`, '', 'Perfiles:', ...ts.map(t => `  • ${t.code} · ${t.seniority} ${t.specialty}`), '', 'Tu ejecutivo de Kibernum coordinará el enlace o lugar de la reunión.', '', 'Kibernum · El talento sigue avanzando.'].join('\n') };
}
