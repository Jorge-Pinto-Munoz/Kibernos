// Interpretación de consultas en lenguaje natural + búsqueda semántica básica por conceptos (sinónimos y tecnologías relacionadas).
import { TECHS, INDUSTRIES, INDUSTRY_ALIASES, SENIORITY_ALIASES, FAMILIES, relatedTechs } from './taxonomy';
import type { ClientTalent } from './clientView';
import type { Modality, Seniority } from './types';
import { rotation } from './matching';

export interface ParsedQuery { techs: string[]; industries: string[]; seniority: Seniority[]; families: string[]; modality?: Modality; keywords: string[]; ambiguities: string[] }
const STOP = new Set(['necesito', 'busco', 'quiero', 'que', 'una', 'un', 'de', 'la', 'el', 'los', 'las', 'en', 'y', 'e', 'o', 'con', 'para', 'por', 'mi', 'mis', 'del', 'al', 'a', 'se', 'su', 'sus', 'es', 'lo', 'nuestro', 'nuestra', 'equipo', 'especialistas', 'especialista', 'profesionales', 'procesos', 'plataforma']);
const stripAcc = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const tokenize = (s: string) => stripAcc(s.toLowerCase()).split(/[^a-z0-9#+.\/]+/).filter(Boolean);
const hasPhrase = (text: string, phrase: string) => {
  const t = ` ${stripAcc(text.toLowerCase()).replace(/[,;:()¿?¡!]/g, ' ')} `; const p = stripAcc(phrase.toLowerCase());
  return t.includes(` ${p} `) || t.includes(` ${p}.`) || t.includes(` ${p}s `);
};

export function parseQuery(text: string): ParsedQuery {
  const techs = new Set<string>(); const used = new Set<string>();
  // frases largas primero para evitar que "java" capture "javascript" y similares
  const entries = TECHS.flatMap(t => [t.name.toLowerCase(), ...t.aliases].map(a => ({ a, t: t.name }))).sort((x, y) => y.a.length - x.a.length);
  for (const { a, t } of entries) if (hasPhrase(text, a)) { techs.add(t); a.split(/\s+/).forEach(w => used.add(stripAcc(w))); }
  const industries = INDUSTRIES.filter(i => (INDUSTRY_ALIASES[i] ?? []).some(a => hasPhrase(text, a)));
  const seniority = (Object.entries(SENIORITY_ALIASES).filter(([, al]) => al.some(a => hasPhrase(text, a))).map(([k]) => k)) as Seniority[];
  const families = FAMILIES.filter(f => hasPhrase(text, f));
  const modality = (['Remoto', 'Híbrido', 'Presencial'] as Modality[]).find(m => hasPhrase(text, m) || (m === 'Híbrido' && hasPhrase(text, 'hibrido')));
  const keywords = tokenize(text).filter(w => w.length > 2 && !STOP.has(w) && !used.has(w));
  const ambiguities: string[] = [];
  if (!techs.size && !families.length) ambiguities.push('No identificamos tecnologías específicas. ¿Con qué tecnologías o lenguajes trabaja hoy tu equipo?');
  if (/modern|migra|transform/.test(stripAcc(text.toLowerCase())) && techs.size < 2) ambiguities.push('Mencionas modernización o migración: ¿cuál es el punto de partida (tecnología actual) y el destino deseado?');
  if (!seniority.length) ambiguities.push('¿Qué nivel de seniority necesitas (Semi Senior, Senior, Lead)?');
  if (!modality) ambiguities.push('¿Qué modalidad de trabajo prefieres (remoto, híbrido o presencial)?');
  return { techs: [...techs], industries, seniority, families, modality, keywords, ambiguities };
}

export interface Filters {
  families: string[]; techs: string[]; techMode: 'todas' | 'cualquiera'; seniority: string[]; industries: string[];
  modality: string[]; availability: string[]; minYears: number; certs: string[]; projectIndustry: string[]; prefs: string[]; text: string;
}
export const EMPTY_FILTERS: Filters = { families: [], techs: [], techMode: 'todas', seniority: [], industries: [], modality: [], availability: [], minYears: 0, certs: [], projectIndustry: [], prefs: [], text: '' };
export const activeFilterCount = (f: Filters) => f.families.length + f.techs.length + f.seniority.length + f.industries.length + f.modality.length + f.availability.length + f.certs.length + f.projectIndustry.length + f.prefs.length + (f.minYears > 0 ? 1 : 0) + (f.text.trim() ? 1 : 0);

export interface TalentHit { talent: ClientTalent; matchedTechs: string[]; relatedMatched: string[]; relevance: number; why: string[] }

export function searchTalent(pool: ClientTalent[], f: Filters, seed: string): TalentHit[] {
  const q = f.text.trim() ? parseQuery(f.text) : null;
  const hits: TalentHit[] = [];
  for (const t of pool) {
    const techSet = new Set(t.skills.map(s => s.tech));
    if (f.families.length && !f.families.includes(t.family)) continue;
    if (f.seniority.length && !f.seniority.includes(t.seniority)) continue;
    if (f.industries.length && !f.industries.some(i => t.industries.includes(i))) continue;
    if (f.modality.length && !f.modality.some(m => t.modalities.includes(m as Modality))) continue;
    if (f.availability.length && !(t.availability && f.availability.includes(t.availability))) continue;
    if (f.minYears && t.years < f.minYears) continue;
    if (f.certs.length && !f.certs.some(c => t.certifications.some(x => x.name.toLowerCase().includes(c.toLowerCase())))) continue;
    if (f.projectIndustry.length && !t.projects.some(p => f.projectIndustry.includes(p.industry))) continue;
    if (f.prefs.length) { const pv = stripAcc(`${t.nextChallenge} ${t.aspirations.join(' ')}`.toLowerCase()); if (!f.prefs.some(k => pv.includes(stripAcc(k.toLowerCase())))) continue; }
    if (f.techs.length) { const ok = f.techMode === 'todas' ? f.techs.every(x => techSet.has(x)) : f.techs.some(x => techSet.has(x)); if (!ok) continue; }
    let relevance = 0; const matched: string[] = []; const related: string[] = []; const why: string[] = [];
    f.techs.forEach(x => { if (techSet.has(x)) { matched.push(x); relevance += 3; } });
    if (q) {
      let qScore = 0;
      q.techs.forEach(x => { if (techSet.has(x)) { if (!matched.includes(x)) matched.push(x); qScore += 3; } else { const r = relatedTechs(x).filter(y => techSet.has(y)); if (r.length) { related.push(...r.filter(y => !related.includes(y))); qScore += 1; } } });
      q.industries.forEach(i => { if (t.industries.includes(i)) { qScore += 2; why.push(`Industria: ${i}`); } });
      q.seniority.forEach(s => { if (t.seniority === s) qScore += 2; });
      q.families.forEach(fm => { if (t.family === fm) qScore += 2; });
      const hay = stripAcc(`${t.specialty} ${t.summary} ${t.nextChallenge} ${t.projects.map(p => p.title + ' ' + p.context).join(' ')}`.toLowerCase());
      q.keywords.forEach(k => { if (hay.includes(k)) qScore += 1; });
      if (qScore === 0) continue;
      relevance += qScore;
    }
    if (matched.length) why.unshift(`Tecnologías: ${matched.join(', ')}`);
    if (related.length) why.push(`Experiencia relacionada: ${related.slice(0, 3).join(', ')}`);
    hits.push({ talent: t, matchedTechs: matched, relatedMatched: related, relevance, why });
  }
  const hasQuery = !!q || f.techs.length > 0;
  hits.sort((a, b) => (hasQuery ? b.relevance - a.relevance : 0) || rotation(a.talent.id, seed) - rotation(b.talent.id, seed));
  return hits;
}
