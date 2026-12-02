// Validador del Excel de carga (6 hojas) y de la carpeta de CVs. Función pura: no guarda nada, no envía nada.
import { FAMILIES, INDUSTRIES, ALL_TECH_NAMES } from './taxonomy';
import { SENIORITIES, SKILL_LEVELS } from './types';
import type { ImportRow } from '../services/api';
import type { Availability, Modality, Seniority } from './types';

export type Cell = string | number | boolean | Date | null | undefined;
export type RawSheets = Record<string, Cell[][]>;
export interface Issue { sheet: string; row: number; level: 'error' | 'aviso'; msg: string }
export interface WorkbookReport {
  counts: Record<string, number>; examplesIgnored: number; issues: Issue[]; profiles: (ImportRow & { _id: string })[]; validIds: string[];
  completeness: { field: string; pct: number }[]; cv: { matched: number; missing: string[]; orphans: string[]; checked: boolean };
  consent: { yes: number; no: number; missing: number }; sensitiveColumns: string[]; missingSheets: string[];
}
const SHEETS = ['Profesionales', 'Habilidades', 'Proyectos', 'Certificaciones', 'Consentimiento'] as const;
const SENSITIVE = /(^|_)(rut|run|sueldo|salario|renta|remuneracion\w*|nacimiento|direccion|domicilio|estado_?civil|motivo\w*salida|finiquito|telefono|celular|nacionalidad|genero|sexo|edad)(_|$)/i;
const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\*\s*$/, '').trim().replace(/\s+/g, '_');
export const str = (c: Cell): string => (c instanceof Date ? c.toISOString().slice(0, 10) : c === null || c === undefined ? '' : String(c).trim());
const num = (c: Cell) => (typeof c === 'number' ? c : Number(str(c).replace(',', '.')));
const yes = (c: Cell) => ['si', 'sí', 's', 'true', '1', 'x'].includes(str(c).toLowerCase());
const isNo = (c: Cell) => ['no', 'n', 'false', '0'].includes(str(c).toLowerCase());
const list = (c: Cell) => str(c).split(/[;|]/).map(x => x.trim()).filter(Boolean);
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const pick = <T extends string>(opts: readonly T[], v: string) => opts.find(o => norm(o) === norm(v));

type Obj = Record<string, Cell> & { __row: number };
function toObjects(rows: Cell[][]): { headers: string[]; data: Obj[] } {
  if (!rows.length) return { headers: [], data: [] };
  const headers = rows[0].map(c => strip(str(c))); const out: Obj[] = [];
  rows.slice(1).forEach((r, i) => {
    const first = str(r[0]); const hint = i === 0 && /\s/.test(first);  // fila de ayuda de la plantilla
    if (hint || r.every(c => str(c) === '')) return;
    const o = { __row: i + 2 } as Obj; headers.forEach((h, k) => { if (h) o[h] = r[k]; }); out.push(o);
  });
  return { headers, data: out };
}

export function analyzeWorkbook(raw: RawSheets, cvFiles: string[] | null = null, now = Date.now()): WorkbookReport {
  const issues: Issue[] = []; const add = (sheet: string, row: number, level: Issue['level'], msg: string) => issues.push({ sheet, row, level, msg });
  const missingSheets = SHEETS.filter(s => !raw[s]); missingSheets.forEach(s => add(s, 0, s === 'Profesionales' ? 'error' : 'aviso', `Falta la hoja «${s}».`));
  const t: Record<string, ReturnType<typeof toObjects>> = {}; SHEETS.forEach(s => (t[s] = toObjects(raw[s] ?? [])));
  const sensitiveColumns = [...new Set(Object.values(t).flatMap(x => x.headers).filter(h => SENSITIVE.test(h)))];
  sensitiveColumns.forEach(h => add('Todas', 0, 'aviso', `La columna «${h}» parece contener datos sensibles: se IGNORA y no se importa. Retírala del archivo.`));
  let examplesIgnored = 0; const isEx = (o: Obj) => /ejemplo/i.test(str(o.id_profesional));
  SHEETS.forEach(s => { const before = t[s].data.length; t[s].data = t[s].data.filter(o => !isEx(o)); if (s === 'Profesionales') examplesIgnored = before - t[s].data.length; });

  const profs = t.Profesionales.data; const ids = new Set<string>(); const profiles: (ImportRow & { _id: string })[] = []; const bad = new Set<string>();
  for (const o of profs) {
    const id = str(o.id_profesional); const R = o.__row; const err = (m: string) => { add('Profesionales', R, 'error', m); bad.add(id || `fila${R}`); };
    if (!id) { err('Falta id_profesional.'); continue; }
    if (!/^KN-\d{3,}$/i.test(id)) add('Profesionales', R, 'aviso', `${id}: el formato esperado es KN-101.`);
    if (ids.has(id)) err(`${id}: id_profesional duplicado.`); ids.add(id);
    const name = str(o.nombre_completo); if (name.length < 3) err(`${id}: falta el nombre.`);
    const email = str(o.correo_corporativo); if (!email) add('Profesionales', R, 'aviso', `${id}: sin correo corporativo.`); else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) add('Profesionales', R, 'aviso', `${id}: correo con formato inválido.`);
    if (!str(o.especialidad)) err(`${id}: falta la especialidad.`);
    const fam = pick(FAMILIES, str(o.familia_tecnologica)); if (!fam) err(`${id}: familia tecnológica «${str(o.familia_tecnologica)}» no reconocida.`);
    const yrs = num(o.anos_experiencia); if (str(o.anos_experiencia) === '' || Number.isNaN(yrs) || yrs < 0 || yrs > 50) err(`${id}: años de experiencia inválidos (0 a 50).`);
    const sen = pick(SENIORITIES, str(o.seniority)); if (!sen) err(`${id}: seniority «${str(o.seniority)}» no válido.`);
    const inds = list(o.industrias); inds.forEach(i => { if (!pick(INDUSTRIES, i)) add('Profesionales', R, 'aviso', `${id}: industria «${i}» fuera de catálogo.`); });
    const mods = list(o.modalidad).map(m => pick(['Remoto', 'Híbrido', 'Presencial'] as const, m)); if (list(o.modalidad).length && mods.some(m => !m)) add('Profesionales', R, 'aviso', `${id}: modalidad no reconocida.`);
    const av = pick(['Inmediata', 'En 2 semanas', 'En 30 días', 'A convenir'] as const, str(o.disponibilidad)); if (str(o.disponibilidad) && !av) add('Profesionales', R, 'aviso', `${id}: disponibilidad no reconocida (queda «A convenir»).`);
    const fin = str(o.fecha_termino_asignacion); if (fin) { const d = new Date(fin).getTime(); if (Number.isNaN(d)) add('Profesionales', R, 'aviso', `${id}: fecha_termino_asignacion inválida (usa AAAA-MM-DD).`); else if (d > now + 86400000) add('Profesionales', R, 'aviso', `${id}: la fecha de término es futura.`); } else add('Profesionales', R, 'aviso', `${id}: sin fecha de término de asignación (no se podrán calcular días sin asignación).`);
    if (!str(o.resumen_aporte)) add('Profesionales', R, 'aviso', `${id}: sin «lo que puedo aportar» (no podrá publicarse).`);
    if (!str(o.proximo_desafio)) add('Profesionales', R, 'aviso', `${id}: sin «próximo desafío» (no podrá publicarse).`);
    if (fam && sen && !bad.has(id)) profiles.push({ _id: id, name, specialty: str(o.especialidad), family: fam, years: yrs, seniority: sen as Seniority, industries: inds.map(i => pick(INDUSTRIES, i) ?? i), techs: [], availability: (av ?? 'A convenir') as Availability, modalities: mods.filter((m): m is Modality => !!m), location: str(o.ubicacion_region) || 'No informada', summary: str(o.resumen_aporte) || undefined, nextChallenge: str(o.proximo_desafio) || undefined });
  }
  const idOf = (p: { _id: string }) => p._id;
  // Habilidades
  const seen = new Set<string>(); const withSkills = new Set<string>();
  for (const o of t.Habilidades.data) {
    const id = str(o.id_profesional); const R = o.__row; if (!ids.has(id)) { add('Habilidades', R, 'error', `id «${id}» no existe en Profesionales.`); continue; }
    const tech = str(o.tecnologia); if (!tech) { add('Habilidades', R, 'error', `${id}: falta la tecnología.`); continue; }
    if (!ALL_TECH_NAMES.some(n => norm(n) === norm(tech))) add('Habilidades', R, 'aviso', `${id}: «${tech}» está fuera de catálogo (Talent Acquisition deberá revisarla).`);
    if (!pick(['principal', 'secundaria'] as const, str(o.tipo))) add('Habilidades', R, 'error', `${id}: tipo debe ser principal o secundaria.`);
    if (!pick(SKILL_LEVELS, str(o.nivel_declarado))) add('Habilidades', R, 'error', `${id}: nivel_declarado no válido.`);
    const key = `${id}|${norm(tech)}`; if (seen.has(key)) add('Habilidades', R, 'aviso', `${id}: «${tech}» repetida.`); seen.add(key); withSkills.add(id);
    const pr = profiles.find(p => idOf(p) === id); if (pr) pr.techs.push(ALL_TECH_NAMES.find(n => norm(n) === norm(tech)) ?? tech);
  }
  profs.forEach(o => { const id = str(o.id_profesional); if (id && !withSkills.has(id)) add('Profesionales', o.__row, 'aviso', `${id}: sin habilidades cargadas.`); });
  // Proyectos
  for (const o of t.Proyectos.data) {
    const id = str(o.id_profesional); const R = o.__row; if (!ids.has(id)) { add('Proyectos', R, 'error', `id «${id}» no existe en Profesionales.`); continue; }
    if (!str(o.titulo)) add('Proyectos', R, 'error', `${id}: proyecto sin título.`);
    if (!str(o.autorizado_publicar) || (!yes(o.autorizado_publicar) && !isNo(o.autorizado_publicar))) add('Proyectos', R, 'error', `${id}: autorizado_publicar debe ser Sí o No.`);
    if (str(o.resultado_verificable) && !yes(o.resultado_verificado)) add('Proyectos', R, 'aviso', `${id}: resultado sin verificar (se mostrará como «Por verificar»).`);
    if (yes(o.resultado_verificado) && !str(o.resultado_verificable)) add('Proyectos', R, 'error', `${id}: marcado como verificado pero sin resultado.`);
    if (/\d+\s*%|\$\s*\d|millon|millón/i.test(str(o.resultado_verificable)) && !yes(o.resultado_verificado)) add('Proyectos', R, 'aviso', `${id}: el resultado incluye cifras sin verificar. No se publican cifras de impacto no verificadas.`);
  }
  // Certificaciones
  for (const o of t.Certificaciones.data) { const id = str(o.id_profesional); const R = o.__row; if (!ids.has(id)) { add('Certificaciones', R, 'error', `id «${id}» no existe en Profesionales.`); continue; } if (!str(o.nombre)) add('Certificaciones', R, 'error', `${id}: certificación sin nombre.`); const y = num(o.anio); if (str(o.anio) && (Number.isNaN(y) || y < 1990 || y > new Date(now).getFullYear())) add('Certificaciones', R, 'aviso', `${id}: año de certificación inusual.`); }
  // Consentimiento
  const consentIds = new Set<string>(); const consent = { yes: 0, no: 0, missing: 0 };
  for (const o of t.Consentimiento.data) {
    const id = str(o.id_profesional); const R = o.__row; if (!ids.has(id)) { add('Consentimiento', R, 'error', `id «${id}» no existe en Profesionales.`); continue; }
    if (consentIds.has(id)) add('Consentimiento', R, 'error', `${id}: consentimiento duplicado.`); consentIds.add(id);
    const pub = yes(o.autoriza_visibilidad); pub ? consent.yes++ : consent.no++;
    if (!yes(o.autoriza_visibilidad) && !isNo(o.autoriza_visibilidad)) add('Consentimiento', R, 'error', `${id}: autoriza_visibilidad debe ser Sí o No.`);
    if (pub) { const d = str(o.fecha_consentimiento); if (!d || Number.isNaN(new Date(d).getTime())) add('Consentimiento', R, 'error', `${id}: «Sí» sin fecha de consentimiento válida.`); if (!str(o.medio_registro)) add('Consentimiento', R, 'error', `${id}: «Sí» sin medio de registro (sin evidencia no se publica).`); }
  }
  ids.forEach(id => { if (!consentIds.has(id)) { consent.missing++; add('Consentimiento', 0, 'aviso', `${id}: sin registro de consentimiento: el perfil no se publicará.`); } });
  // CVs
  const cvIssues = { matched: 0, missing: [] as string[], orphans: [] as string[], checked: cvFiles !== null };
  if (cvFiles) {
    const files = new Map(cvFiles.map(f => [norm(f.split('/').pop()!), f])); const used = new Set<string>();
    profs.forEach(o => { const id = str(o.id_profesional); if (!id) return; const declared = str(o.archivo_cv) || `${id}.pdf`; const k = norm(declared); if (files.has(k)) { cvIssues.matched++; used.add(k); if (!k.endsWith('.pdf')) add('Profesionales', o.__row, 'aviso', `${id}: el CV no es PDF.`); } else { cvIssues.missing.push(id); add('Profesionales', o.__row, 'error', `${id}: no se encontró el CV «${declared}» en la carpeta.`); bad.add(id); } });
    files.forEach((orig, k) => { if (!used.has(k)) { cvIssues.orphans.push(orig); add('CVs', 0, 'aviso', `El archivo «${orig}» no corresponde a ningún profesional.`); } });
  }
  const fields: [string, string][] = [['resumen_aporte', 'Lo que puedo aportar'], ['proximo_desafio', 'Próximo desafío'], ['industrias', 'Industrias'], ['modalidad', 'Modalidad'], ['disponibilidad', 'Disponibilidad'], ['fecha_termino_asignacion', 'Fecha término asignación'], ['correo_corporativo', 'Correo corporativo'], ['archivo_cv', 'Archivo CV']];
  const completeness = fields.map(([f, l]) => ({ field: l, pct: profs.length ? Math.round((profs.filter(o => str(o[f]) !== '').length / profs.length) * 100) : 0 }));
  const validIds = profiles.map(idOf).filter(id => !bad.has(id));
  return { counts: { Profesionales: profs.length, Habilidades: t.Habilidades.data.length, Proyectos: t.Proyectos.data.length, Certificaciones: t.Certificaciones.data.length, Consentimiento: t.Consentimiento.data.length }, examplesIgnored, issues, profiles: profiles.filter(p => validIds.includes(idOf(p))), validIds, completeness, cv: cvIssues, consent, sensitiveColumns, missingSheets };
}
export const issuesToCsv = (r: WorkbookReport) => 'hoja,fila,nivel,detalle\n' + r.issues.map(i => [i.sheet, i.row || '', i.level, `"${i.msg.replace(/"/g, '""')}"`].join(',')).join('\n');
