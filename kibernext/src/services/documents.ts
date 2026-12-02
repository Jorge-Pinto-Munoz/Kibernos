// Documentos para el cliente, generados SOLO con la vista autorizada (ClientTalent): hoja resumen (PDF), CV anónimo de Kibernum (PDF),
// paquete ZIP y texto para compartir. Nunca incluyen nombre, foto, contacto ni el CV original: Kibernum media el contacto.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { zipSync } from 'fflate';
import type { ClientTalent } from '../domain/clientView';
import type { CommercialPlan } from '../domain/types';
import { summarizePlan } from '../domain/commercial';
import { buildSheets, exportSelection, buildExcelBytes } from './exportSelection';

export const cvAvailable = (t: ClientTalent) => t.cvOnRequest;
const DISCLAIMER = 'Documento preparado por Kibernum con la información que cada profesional autorizó. No incluye nombre ni datos de contacto: Kibernum coordina la presentación. Disponibilidad y condiciones sujetas a validación.';

// ---------- Contenido (testeable, sin dependencias de PDF) ----------
export interface DocBlock { kind: 'h1' | 'h2' | 'p' | 'kv' | 'bullet' | 'small'; text: string; value?: string }
export function cvContent(t: ClientTalent): DocBlock[] {
  const b: DocBlock[] = [{ kind: 'h1', text: `${t.seniority} ${t.specialty}` }, { kind: 'small', text: `Perfil ${t.code} · ${t.years} años de experiencia · ${t.location}` }];
  b.push({ kind: 'h2', text: 'Resumen profesional' }, { kind: 'p', text: t.summary || 'Sin información todavía.' });
  b.push({ kind: 'kv', text: 'Industrias', value: t.industries.join(', ') || '—' }, { kind: 'kv', text: 'Modalidad', value: t.modalities.join(', ') || '—' }, { kind: 'kv', text: 'Disponibilidad', value: t.availability ?? 'A consultar' });
  if (t.nextChallenge) b.push({ kind: 'kv', text: 'Próximo desafío', value: t.nextChallenge });
  b.push({ kind: 'h2', text: 'Tecnologías' });
  t.skills.forEach(s => b.push({ kind: 'bullet', text: `${s.tech} · ${s.level}${s.years ? ` · ~${s.years} años` : ''}${s.lastUsed ? ` · último uso ${s.lastUsed}` : ''} · ${s.validated ? 'validado por Talent Acquisition' : 'autodeclarado'}` }));
  if (t.experience.length) { b.push({ kind: 'h2', text: 'Trayectoria' }); t.experience.forEach(e => b.push({ kind: 'bullet', text: `${e.period} · ${e.role} · ${e.industry}. ${e.summary}` })); }
  if (t.projects.length) { b.push({ kind: 'h2', text: 'Proyectos relevantes' }); t.projects.forEach(p => { b.push({ kind: 'p', text: `${p.title} (${p.industry}, ${p.period})` }, { kind: 'kv', text: 'Contexto', value: p.context }, { kind: 'kv', text: 'Desafío', value: p.challenge }, { kind: 'kv', text: 'Participación', value: p.participation }, { kind: 'kv', text: 'Tecnologías', value: p.techs.join(', ') }); p.results.forEach(r => b.push({ kind: 'kv', text: 'Resultado', value: `${r.text} (${r.verified ? 'verificado' : 'por verificar'})` })); }); }
  if (t.certifications.length) { b.push({ kind: 'h2', text: 'Certificaciones' }); t.certifications.forEach(c => b.push({ kind: 'bullet', text: `${c.name}${c.year ? ` (${c.year})` : ''}` })); }
  if (t.inDevelopment.length) { b.push({ kind: 'h2', text: 'En formación' }); t.inDevelopment.forEach(x => b.push({ kind: 'bullet', text: `${x.title} · ${x.capability}` })); }
  b.push({ kind: 'small', text: DISCLAIMER });
  return b;
}
export function summaryContent(ts: ClientTalent[], code: string | null, plan: CommercialPlan, months: number): DocBlock[] {
  const ps = summarizePlan(plan, months, ts.length); const b: DocBlock[] = [{ kind: 'h1', text: 'Selección de talento' }, { kind: 'small', text: `${new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' })}${code ? ` · Código ${code}` : ''} · ${ts.length} perfil${ts.length === 1 ? '' : 'es'}` }];
  b.push({ kind: 'h2', text: 'Condiciones de lanzamiento (referenciales)' }, { kind: 'kv', text: 'Permanencia mínima', value: `${plan.minMonths} meses` });
  b.push({ kind: 'kv', text: 'Talentos en la selección', value: `${ts.length} (descuento escalonado: más talentos, mayor descuento inicial; tope ${plan.maxPct}%)` });
  ps.schedule.slice(0, 6).forEach(d => b.push({ kind: 'kv', text: `Mes ${d.month}`, value: `${d.pct}% de descuento sobre la tarifa acordada` }));
  b.push({ kind: 'kv', text: `Promedio en ${ps.months} meses`, value: ps.meetsMin ? `${ps.avgPct}% (equivale a ${ps.freeEquivalent} mes(es) sin costo)` : `Aplica desde ${plan.minMonths} meses` });
  b.push({ kind: 'h2', text: 'Perfiles' });
  ts.forEach(t => { b.push({ kind: 'p', text: `${t.code} · ${t.seniority} ${t.specialty}` }, { kind: 'small', text: `${t.years} años · ${t.industries.join(', ')} · ${t.modalities.join(', ')} · ${t.availability ?? 'disponibilidad a consultar'}` }, { kind: 'kv', text: 'Tecnologías', value: t.skills.filter(s => s.kind === 'principal').map(s => `${s.tech}${s.validated ? ' (validado)' : ''}`).join(', ') }, { kind: 'kv', text: 'Aporta', value: t.summary || '—' }, { kind: 'kv', text: 'Próximo desafío', value: t.nextChallenge || '—' }); });
  b.push({ kind: 'small', text: DISCLAIMER });
  return b;
}
export function shareText(ts: ClientTalent[], code: string | null, months: number): string {
  const lines = ts.slice(0, 12).map(t => `• ${t.code} · ${t.seniority} ${t.specialty} (${t.skills.filter(s => s.kind === 'principal').slice(0, 3).map(s => s.tech).join(', ')}) · ${t.years} años`);
  return [`Selección de talento Kibernum${code ? ` · ${code}` : ''}`, ...lines, `Plan de ${months} meses con condiciones de lanzamiento.`, 'Para avanzar, coordina con tu ejecutivo Kibernum indicando el código.'].join('\n');
}

// ---------- Render PDF ----------
const MAP: Record<string, string> = { '‘': "'", '’': "'", '“': '"', '”': '"', '→': '->', '≥': '>=', '≤': '<=', '✓': 'v', ' ': ' ' };
export const safe = (s: string) => Array.from(s).map(ch => { if (MAP[ch]) return MAP[ch]; const c = ch.codePointAt(0)!; return c <= 255 || [0x2013, 0x2014, 0x2022, 0x2026, 0x20ac].includes(c) ? ch : '?'; }).join('');
const INK = rgb(0.173, 0.173, 0.169); const GREY = rgb(0.373, 0.369, 0.353); const GREEN = rgb(0.725, 0.831, 0.69); const LINE = rgb(0.902, 0.898, 0.89);
function wrap(text: string, font: PDFFont, size: number, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of safe(text).split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, size) > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}
async function render(blocks: DocBlock[], title: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create(); pdf.setTitle(safe(title)); pdf.setAuthor('Kibernum'); pdf.setCreator('Kibernum'); pdf.setProducer('Kibernum');
  const reg = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold); const W = 595.28, H = 841.89, M = 48, CW = W - M * 2;
  let page!: PDFPage; let y = 0;
  const newPage = () => { page = pdf.addPage([W, H]); page.drawRectangle({ x: 0, y: H - 44, width: W, height: 44, color: INK }); page.drawText('KIBERNUM', { x: M, y: H - 28, size: 11, font: bold, color: rgb(1, 1, 1) }); page.drawRectangle({ x: M + 78, y: H - 34, width: 0.8, height: 18, color: GREY }); page.drawText(safe(title.toUpperCase()), { x: M + 90, y: H - 28, size: 8.5, font: reg, color: rgb(0.76, 0.76, 0.76) }); page.drawRectangle({ x: 0, y: H - 46.5, width: W, height: 2.5, color: GREEN }); y = H - 84; };
  const need = (h: number) => { if (y - h < 56) newPage(); };
  newPage();
  for (const b of blocks) {
    if (b.kind === 'h1') { const ls = wrap(b.text, reg, 22, CW); need(ls.length * 28 + 8); ls.forEach(l => { page.drawText(l, { x: M, y, size: 22, font: reg, color: INK }); y -= 28; }); y -= 2; }
    else if (b.kind === 'h2') { need(46); y -= 10; page.drawRectangle({ x: M, y: y - 3, width: 22, height: 14, color: GREEN }); page.drawText(safe(b.text.toUpperCase()), { x: M + 30, y, size: 9.5, font: bold, color: INK }); y -= 8; page.drawRectangle({ x: M, y: y - 2, width: CW, height: 0.6, color: LINE }); y -= 18; }
    else if (b.kind === 'p') { const ls = wrap(b.text, bold, 11, CW); need(ls.length * 15 + 6); y -= 4; ls.forEach(l => { page.drawText(l, { x: M, y, size: 11, font: bold, color: INK }); y -= 15; }); }
    else if (b.kind === 'small') { const ls = wrap(b.text, reg, 8.5, CW); need(ls.length * 12 + 6); ls.forEach(l => { page.drawText(l, { x: M, y, size: 8.5, font: reg, color: GREY }); y -= 12; }); y -= 4; }
    else if (b.kind === 'bullet') { const ls = wrap(b.text, reg, 9.5, CW - 14); need(ls.length * 13 + 4); page.drawCircle({ x: M + 3, y: y + 3, size: 1.6, color: INK }); ls.forEach(l => { page.drawText(l, { x: M + 14, y, size: 9.5, font: reg, color: INK }); y -= 13; }); y -= 2; }
    else { const label = safe(b.text); const ls = wrap(b.value ?? '', reg, 9.5, CW - 118); need(Math.max(1, ls.length) * 13 + 3); page.drawText(label, { x: M, y, size: 8.5, font: bold, color: GREY }); (ls.length ? ls : ['—']).forEach(l => { page.drawText(l, { x: M + 118, y, size: 9.5, font: reg, color: INK }); y -= 13; }); y -= 3; }
  }
  const pages = pdf.getPages(); pages.forEach((p, i) => p.drawText(`${i + 1} / ${pages.length}`, { x: W - M - 24, y: 28, size: 8, font: reg, color: GREY }));
  return pdf.save();
}
export const buildSummaryPdf = (ts: ClientTalent[], code: string | null, plan: CommercialPlan, months: number) => render(summaryContent(ts, code, plan, months), 'Seleccion de talento');
export const buildCvPdf = (t: ClientTalent) => render(cvContent(t), `Perfil ${t.code}`);

// ---------- Paquetes ----------
const bytes = (s: string) => new TextEncoder().encode(s);
export interface PackOptions { summary?: boolean; excel?: boolean; cvs?: boolean }
export async function buildPack(ts: ClientTalent[], code: string | null, plan: CommercialPlan, months: number, o: PackOptions): Promise<{ data: Uint8Array; missingCv: string[] }> {
  const files: Record<string, Uint8Array> = {}; const missing: string[] = [];
  if (o.summary) files['Kibernum-resumen-seleccion.pdf'] = await buildSummaryPdf(ts, code, plan, months);
  if (o.excel) files['Kibernum-resumen-seleccion.xlsx'] = await buildExcelBytes(ts, code, plan, months);
  if (o.cvs) for (const t of ts) { if (cvAvailable(t)) files[`CV/${t.code}-CV-Kibernum.pdf`] = await buildCvPdf(t); else missing.push(t.code); }
  if (missing.length) files['LEEME.txt'] = bytes(`Perfiles sin CV autorizado para entrega: ${missing.join(', ')}.\nKibernum puede gestionarlo con cada profesional cuando avancemos.\n\n${DISCLAIMER}`);
  return { data: zipSync(files, { level: 6 }), missingCv: missing };
}
export function download(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export const stamp = () => new Date().toISOString().slice(0, 10);
export const canShareFiles = () => typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof navigator.share === 'function';
export async function shareNative(text: string, files?: File[]) {
  if (files && navigator.canShare?.({ files })) { await navigator.share({ files, text, title: 'Selección de talento Kibernum' }); return true; }
  if (navigator.share) { await navigator.share({ text, title: 'Selección de talento Kibernum' }); return true; } return false;
}
export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const mailUrl = (text: string) => `mailto:?subject=${encodeURIComponent('Selección de talento Kibernum')}&body=${encodeURIComponent(text)}`;
export { buildSheets, exportSelection };
