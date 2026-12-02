// Motor de matching por reglas (DEMOSTRACIÓN, sin IA). Explicable y validable por Talent Acquisition.
// Principios: orientado a oportunidades (no a rankings de personas); la falta de evidencia NO equivale a falta de capacidad;
// solo usa campos relevantes al desempeño (lista cerrada MATCH_FIELDS) → no usa nombre, foto, edad, género ni origen.
import type { Availability, Modality, Requirements, Seniority, SkillLevel, EvidenceKind } from './types';
import { SENIORITIES } from './types';
import { relatedTechs } from './taxonomy';
import { EVIDENCE_LABEL } from './types';

export const MATCH_FIELDS = ['skills', 'seniority', 'industries', 'certifications', 'availability', 'modalities'] as const;

export interface MatchSubject {
  id: string;
  skills: { tech: string; level: SkillLevel; validated: boolean; evidence: EvidenceKind[] }[];
  seniority: Seniority; industries: string[]; certifications: string[];
  availability: Availability | null; modalities: Modality[];
}
export type ReqStatus = 'met' | 'unmet' | 'unknown';
export interface ReqResult { label: string; kind: 'obligatoria' | 'deseable' | 'seniority' | 'industria' | 'modalidad' | 'disponibilidad' | 'certificación'; status: ReqStatus; detail: string }
export type MatchCategory = 'Coincidencia relevante' | 'Coincidencia parcial' | 'Requiere validación';
export interface MatchResult {
  id: string; category: MatchCategory; results: ReqResult[]; metCount: number; pending: string[]; gaps: string[];
  evidence: string[]; explanation: string; tier: number;
}
export const CATEGORY_ORDER: Record<MatchCategory, number> = { 'Coincidencia relevante': 0, 'Coincidencia parcial': 1, 'Requiere validación': 2 };

const norm = (s: string) => s.toLowerCase();
const AVAIL_DAYS: Record<Availability, number | null> = { 'Inmediata': 0, 'En 2 semanas': 14, 'En 30 días': 30, 'A convenir': null };

export function hash32(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Rotación equitativa: orden pseudoaleatorio estable por (semilla, id). Cambia cada día para repartir la exposición. */
export function rotation(id: string, seed: string): number { return hash32(`${seed}|${id}`); }

function techResult(s: MatchSubject, tech: string, kind: 'obligatoria' | 'deseable'): ReqResult {
  const sk = s.skills.find(x => norm(x.tech) === norm(tech));
  if (sk) {
    const ev = sk.evidence.map(e => EVIDENCE_LABEL[e].toLowerCase()).join(', ');
    return { label: tech, kind, status: 'met', detail: `${sk.level} · ${sk.validated ? 'validado' : 'pendiente de validar'} (${ev})` };
  }
  const rel = relatedTechs(tech).filter(r => s.skills.some(x => norm(x.tech) === norm(r)));
  return { label: tech, kind, status: 'unknown', detail: rel.length ? `Sin información directa; registra experiencia relacionada: ${rel.slice(0, 3).join(', ')}` : 'Sin información en el perfil (esto no implica falta de capacidad)' };
}

export function evaluate(s: MatchSubject, req: Requirements, now = Date.now()): MatchResult | null {
  const results: ReqResult[] = [];
  req.mandatory.forEach(t => results.push(techResult(s, t, 'obligatoria')));
  req.desirable.forEach(t => results.push(techResult(s, t, 'deseable')));
  if (req.seniority) {
    const ok = SENIORITIES.indexOf(s.seniority) >= SENIORITIES.indexOf(req.seniority);
    results.push({ label: `Seniority ${req.seniority}`, kind: 'seniority', status: ok ? 'met' : 'unmet', detail: ok ? `Seniority ${s.seniority}` : `Seniority registrado: ${s.seniority}` });
  }
  if (req.industry) {
    const ok = s.industries.includes(req.industry);
    results.push({ label: `Industria: ${req.industry}`, kind: 'industria', status: ok ? 'met' : 'unknown', detail: ok ? 'Experiencia registrada en la industria' : 'Sin experiencia registrada en esta industria (no es un impedimento)' });
  }
  if (req.modality) {
    const ok = s.modalities.includes(req.modality);
    results.push({ label: `Modalidad: ${req.modality}`, kind: 'modalidad', status: ok ? 'met' : 'unmet', detail: ok ? 'Compatible con su preferencia' : `Prefiere: ${s.modalities.join(', ')}` });
  }
  if (req.startDate) {
    const days = s.availability ? AVAIL_DAYS[s.availability] : null;
    const needDays = Math.round((new Date(req.startDate).getTime() - now) / 86400000);
    results.push(days === null
      ? { label: 'Disponibilidad', kind: 'disponibilidad', status: 'unknown', detail: 'Disponibilidad a convenir o no informada' }
      : { label: 'Disponibilidad', kind: 'disponibilidad', status: days <= Math.max(0, needDays) ? 'met' : 'unmet', detail: `Disponibilidad: ${s.availability}` });
  }
  (req.certifications ?? []).forEach(c => {
    const ok = s.certifications.some(x => norm(x).includes(norm(c)));
    results.push({ label: `Certificación: ${c}`, kind: 'certificación', status: ok ? 'met' : 'unknown', detail: ok ? 'Certificación registrada' : 'Sin certificación registrada' });
  });

  const mand = results.filter(r => r.kind === 'obligatoria');
  const metM = mand.filter(r => r.status === 'met').length;
  const relatedM = mand.filter(r => r.status === 'unknown' && r.detail.includes('relacionada')).length;
  const other = results.filter(r => ['seniority', 'modalidad', 'disponibilidad'].includes(r.kind));
  const unmetOther = other.filter(r => r.status === 'unmet').length;
  const desMet = results.filter(r => r.kind === 'deseable' && r.status === 'met').length;
  const M = mand.length;

  let category: MatchCategory | null = null;
  if (M === 0) category = desMet > 0 ? (desMet === req.desirable.length && !unmetOther ? 'Coincidencia relevante' : 'Coincidencia parcial') : null;
  else if (metM === M && unmetOther === 0) category = 'Coincidencia relevante';
  else if (metM > 0 && metM >= Math.ceil(M / 2)) category = 'Coincidencia parcial';
  else if (metM + relatedM > 0) category = 'Requiere validación';
  if (!category) return null;
  if (category === 'Coincidencia relevante' && unmetOther) category = 'Coincidencia parcial';

  const metCount = results.filter(r => r.status === 'met').length;
  const pending = results.filter(r => r.status === 'met' && (r.kind === 'obligatoria' || r.kind === 'deseable') && r.detail.includes('pendiente de validar')).map(r => `Validar ${r.label}`);
  results.filter(r => r.status === 'unknown' && r.kind === 'obligatoria').forEach(r => pending.push(`Confirmar experiencia en ${r.label}`));
  const gaps = results.filter(r => r.status === 'unmet').map(r => `${r.label}: ${r.detail}`);
  const evidence = results.filter(r => r.status === 'met').map(r => `${r.label} — ${r.detail}`);
  const metLabels = results.filter(r => r.status === 'met' && (r.kind === 'obligatoria' || r.kind === 'deseable')).map(r => r.label);
  const explanation = metLabels.length
    ? `Coincide en ${metLabels.join(', ')}${M ? ` (${metM} de ${M} requisitos obligatorios)` : ''}. ${pending.length ? 'Quedan puntos por validar con Talent Acquisition.' : 'Evidencia respaldada en el perfil.'}`
    : 'Existe experiencia en tecnologías relacionadas; requiere validación con Talent Acquisition.';
  return { id: s.id, category, results, metCount, pending, gaps, evidence, explanation, tier: metCount };
}

export function matchMany(subjects: MatchSubject[], req: Requirements, seed: string, now = Date.now()): MatchResult[] {
  return subjects.map(s => evaluate(s, req, now)).filter((m): m is MatchResult => !!m)
    .sort((a, b) => CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] || b.tier - a.tier || rotation(a.id, seed) - rotation(b.id, seed));
}
