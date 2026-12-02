// Parser CSV/TSV mínimo (comillas, saltos de línea en celdas, delimitador autodetectado) y mapeo a perfiles.
import type { Availability, Modality, Seniority } from './types';
import { SENIORITIES } from './types';
import { FAMILIES, ALL_TECH_NAMES, TECHS, INDUSTRIES } from './taxonomy';

export function detectDelimiter(text: string): string {
  const head = text.split(/\r?\n/).slice(0, 3).join('\n'); const c = (d: string) => (head.match(new RegExp(d === '\t' ? '\t' : `\\${d}`, 'g')) ?? []).length;
  return [',', ';', '\t'].map(d => [d, c(d)] as const).sort((a, b) => b[1] - a[1])[0][0];
}
export function parseCSV(text: string, delim = detectDelimiter(text)): string[][] {
  const out: string[][] = []; let row: string[] = []; let cur = ''; let q = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && src[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(c => c.trim() !== '')) out.push(row); row = []; }
    else cur += ch;
  }
  row.push(cur); if (row.some(c => c.trim() !== '')) out.push(row);
  return out.map(r => r.map(c => c.trim()));
}

export const IMPORT_FIELDS = ['name', 'specialty', 'family', 'years', 'seniority', 'industries', 'techs', 'availability', 'modalities', 'location', 'summary', 'nextChallenge'] as const;
export type ImportField = typeof IMPORT_FIELDS[number];
export const FIELD_LABEL: Record<ImportField, string> = { name: 'Nombre', specialty: 'Especialidad', family: 'Familia tecnológica', years: 'Años de experiencia', seniority: 'Seniority', industries: 'Industrias', techs: 'Tecnologías', availability: 'Disponibilidad', modalities: 'Modalidad', location: 'Ubicación', summary: 'Resumen (lo que puedo aportar)', nextChallenge: 'Próximo desafío' };
const ALIAS: Record<ImportField, string[]> = {
  name: ['nombre', 'nombre completo', 'name', 'profesional'], specialty: ['especialidad', 'cargo', 'rol', 'specialty', 'perfil'], family: ['familia', 'familia tecnologica', 'area', 'área'], years: ['años', 'anos', 'años de experiencia', 'experiencia', 'years'],
  seniority: ['seniority', 'nivel'], industries: ['industria', 'industrias', 'sector'], techs: ['tecnologias', 'tecnologías', 'stack', 'stack tecnologico', 'skills', 'tecnologias principales'], availability: ['disponibilidad'],
  modalities: ['modalidad', 'modalidad de trabajo'], location: ['ubicacion', 'ubicación', 'region', 'región', 'ciudad'], summary: ['resumen', 'lo que puedo aportar', 'aporte'], nextChallenge: ['proximo desafio', 'próximo desafío', 'aspiraciones', 'desafio'],
};
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export function autoMap(headers: string[]): Record<number, ImportField | ''> {
  const m: Record<number, ImportField | ''> = {}; const used = new Set<ImportField>();
  headers.forEach((h, i) => { const f = IMPORT_FIELDS.find(k => !used.has(k) && ALIAS[k].some(a => norm(a) === norm(h))); if (f) { m[i] = f; used.add(f); } else m[i] = ''; });
  return m;
}
const split = (v: string) => v.split(/[;,|/]/).map(x => x.trim()).filter(Boolean);
const canonTech = (t: string) => { const n = norm(t); return TECHS.find(x => norm(x.name) === n || x.aliases.some(a => norm(a) === n))?.name ?? t; };

export interface ImportCandidate { line: number; data: { name: string; specialty: string; family: string; years: number; seniority: Seniority; industries: string[]; techs: string[]; availability: Availability; modalities: Modality[]; location: string; summary?: string; nextChallenge?: string }; errors: string[]; warnings: string[] }
export function buildCandidates(rows: string[][], map: Record<number, ImportField | ''>): ImportCandidate[] {
  return rows.map((r, idx) => {
    const g = (f: ImportField) => { const col = Object.entries(map).find(([, v]) => v === f)?.[0]; return col === undefined ? '' : (r[Number(col)] ?? '').trim(); };
    const errors: string[] = []; const warnings: string[] = [];
    const name = g('name'); if (name.length < 3) errors.push('Falta el nombre');
    const yearsRaw = g('years'); const years = Number(yearsRaw.replace(',', '.'));
    if (yearsRaw === '' || Number.isNaN(years) || years < 0 || years > 50) errors.push('Años de experiencia inválidos');
    const sen = SENIORITIES.find(x => norm(x) === norm(g('seniority'))) ?? (norm(g('seniority')).replace(/[- ]/g, '') === 'semisenior' || norm(g('seniority')) === 'ssr' ? 'Semi Senior' : undefined);
    if (!sen) errors.push('Seniority no reconocido (Junior, Semi Senior, Senior, Lead)');
    const specialty = g('specialty'); if (!specialty) errors.push('Falta la especialidad');
    const fam = FAMILIES.find(f => norm(f) === norm(g('family')));
    if (!fam) errors.push('Familia tecnológica no reconocida');
    const techs = split(g('techs')).map(canonTech); const unknown = techs.filter(t => !ALL_TECH_NAMES.includes(t));
    if (!techs.length) warnings.push('Sin tecnologías (queda como dato incompleto)'); if (unknown.length) warnings.push(`Tecnologías fuera del catálogo: ${unknown.join(', ')}`);
    const inds = split(g('industries')).map(i => INDUSTRIES.find(x => norm(x) === norm(i)) ?? i); if (!inds.length) warnings.push('Sin industria');
    const av = (['Inmediata', 'En 2 semanas', 'En 30 días', 'A convenir'] as Availability[]).find(a => norm(a) === norm(g('availability'))) ?? 'A convenir';
    const mods = split(g('modalities')).map(m => (['Remoto', 'Híbrido', 'Presencial'] as Modality[]).find(x => norm(x) === norm(m))).filter((m): m is Modality => !!m);
    if (!mods.length) warnings.push('Modalidad no informada');
    return { line: idx + 2, errors, warnings, data: { name, specialty, family: fam ?? '', years: Number.isNaN(years) ? 0 : years, seniority: sen ?? 'Semi Senior', industries: inds, techs, availability: av, modalities: mods.length ? mods : ['Remoto'], location: g('location') || 'No informada', summary: g('summary') || undefined, nextChallenge: g('nextChallenge') || undefined } };
  });
}
export const SAMPLE_CSV = `Nombre,Especialidad,Familia tecnológica,Años de experiencia,Seniority,Industrias,Tecnologías,Disponibilidad,Modalidad,Ubicación
Persona Ficticia Uno,Backend Engineer,Backend,8,Senior,Servicios financieros;Seguros,Java;Spring Boot;Oracle,Inmediata,Híbrido,Región Metropolitana
Persona Ficticia Dos,QA Automation Engineer,QA & Automation,5,Semi Senior,Retail,Selenium;Postman,En 2 semanas,Remoto,Valparaíso
Persona Ficticia Tres,Data Engineer,Data & Analytics,abc,Senior,Minería,Python;SQL,Inmediata,Remoto,Antofagasta
Persona Ficticia Cuatro,Cloud Engineer,Cloud,9,Experto,Energía,AWS;Terraform,A convenir,Remoto,Atacama
`;
