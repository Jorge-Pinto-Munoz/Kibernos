// Solicitud de entrevista: validación de horarios y construcción del correo para Kibernum. Los correos usan SOLO códigos de perfil (sin nombres).
import type { InterviewRequest, InterviewSlot } from './types';
import type { ClientTalent } from './clientView';

/** Entrevistas de 30 minutos en bloques fijos, de lunes a viernes, entre 09:00 y 17:30 (el último bloque empieza a las 17:00). */
export const DURATIONS = [30]; export const BLOCK_MIN = 30;
/** Las entrevistas son siempre por Microsoft Teams: la invitación llega al correo del cliente. */
export const MEETING_CHANNEL = 'Microsoft Teams';
export const BUSINESS_START = '09:00'; export const BUSINESS_END = '17:30';
const pad = (n: number) => String(n).padStart(2, '0');
export const SLOT_TIMES: string[] = (() => { const out: string[] = []; for (let m = 9 * 60; m + BLOCK_MIN <= 17 * 60 + 30; m += BLOCK_MIN) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`); return out; })();
export const blockLabel = (t: string) => { const [h, m] = t.split(':').map(Number); const e = h * 60 + m + BLOCK_MIN; return `${t} – ${pad(Math.floor(e / 60))}:${pad(e % 60)}`; };
const toDate = (s: InterviewSlot) => new Date(`${s.date}T${s.time || '00:00'}:00`);
export const tomorrowIso = (now = Date.now()) => new Date(now + 86400000).toISOString().slice(0, 10);

export function validateSlot(s: InterviewSlot, label: string, now = Date.now()): string | null {
  if (!s.date) return `${label}: elige una fecha.`; if (!s.time) return `${label}: elige una hora.`;
  const d = toDate(s); if (Number.isNaN(d.getTime())) return `${label}: fecha u hora inválida.`;
  if (s.date < tomorrowIso(now)) return `${label}: elige una fecha desde mañana.`;
  const wd = new Date(`${s.date}T12:00:00`).getDay(); if (wd === 0 || wd === 6) return `${label}: elige un día hábil (lunes a viernes).`;
  if (!SLOT_TIMES.includes(s.time)) return `${label}: elige un bloque de 30 minutos entre ${BUSINESS_START} y ${BUSINESS_END}.`;
  return null;
}
export function validateSlots(a: InterviewSlot, b: InterviewSlot, now = Date.now()): Record<string, string> {
  const e: Record<string, string> = {}; const ea = validateSlot(a, 'Opción 1', now); const eb = validateSlot(b, 'Opción 2', now); if (ea) e.slot1 = ea; if (eb) e.slot2 = eb;
  if (!ea && !eb && toDate(a).getTime() === toDate(b).getTime()) e.slot2 = 'Opción 2: elige un bloque distinto al de la opción 1.';
  return e;
}
export const fmtSlot = (s: InterviewSlot) => `${new Date(`${s.date}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'long', day: '2-digit', month: 'long' })} a las ${s.time}`;

export function describeProfile(t: ClientTalent) { return `${t.code} · ${t.seniority} ${t.specialty} (${t.skills.filter(s => s.kind === 'principal').slice(0, 4).map(s => s.tech).join(', ')}) · ${t.years} años`; }
export function interviewEmail(r: InterviewRequest, ts: ClientTalent[]): { subject: string; body: string } {
  const c = r.contact;
  return {
    subject: `Solicitud de entrevista ${r.code} · ${ts.length} perfil${ts.length === 1 ? '' : 'es'} · ${c.organization}`,
    body: [`Nueva solicitud de entrevista ${r.code}`, '', `Perfiles a entrevistar (${ts.length}):`, ...ts.map(t => `  • ${describeProfile(t)}`), '',
      'Horarios propuestos por el cliente:', `  Opción 1: ${fmtSlot(r.slots[0])}`, `  Opción 2: ${fmtSlot(r.slots[1])}`, `  Duración: ${r.durationMin} minutos · Modalidad: ${MEETING_CHANNEL}`, '',
      `Contacto del cliente: ${c.name} · ${c.organization}`, `  ${c.email ? `Correo: ${c.email}` : ''}${c.email && c.phone ? ' · ' : ''}${c.phone ? `Teléfono: ${c.phone}` : ''}`, ...(r.notes ? ['', `Comentarios: ${r.notes}`] : []), '',
      'Siguiente paso: consultar interés y disponibilidad de cada profesional, confirmar uno de los dos horarios y enviar la invitación de Microsoft Teams al correo del cliente.'].join('\n'),
  };
}
export function confirmationEmail(r: InterviewRequest, ts: ClientTalent[]): { subject: string; body: string } {
  const slot = r.slots[r.confirmedSlot ?? 0];
  return { subject: `Entrevista confirmada ${r.code}`, body: [`Hola ${r.contact.name},`, '', `Confirmamos tu entrevista para el ${fmtSlot(slot)} (${r.durationMin} minutos, por ${MEETING_CHANNEL}).`, '', 'Perfiles:', ...ts.map(t => `  • ${t.code} · ${t.seniority} ${t.specialty}`), '', `Recibirás la invitación de ${MEETING_CHANNEL} en este correo.`, '', 'Kibernum · El talento sigue avanzando.'].join('\n') };
}
