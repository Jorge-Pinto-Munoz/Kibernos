// Exportación de la selección a Excel: hoja «Resumen» + hoja «Perfiles». Solo usa la vista de cliente (datos autorizados).
import writeXlsxFile from 'write-excel-file';
import type { ClientTalent } from '../domain/clientView';
import type { CommercialPlan } from '../domain/types';
import { summarizePlan } from '../domain/commercial';

type Cell = { value: string | number; fontWeight?: 'bold'; wrap?: boolean; backgroundColor?: string; color?: string; fontSize?: number } | null;
const H = (v: string): Cell => ({ value: v, fontWeight: 'bold', backgroundColor: '#0E0F0C', color: '#FFFFFF', wrap: true });
const T = (v: string | number): Cell => ({ value: v, wrap: true });
export const exportFileName = () => `Kibernum-seleccion-${new Date().toISOString().slice(0, 10)}.xlsx`;

export function buildSheets(talents: ClientTalent[], code: string | null, plan: CommercialPlan, months: number) {
  const ps = summarizePlan(plan, months, talents.length); const date = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' });
  const resumen: Cell[][] = [
    [{ value: 'Kibernum · El talento sigue avanzando', fontWeight: 'bold', fontSize: 14 }], [T(`Selección de perfiles · ${date}`)], [],
    [H('Código de selección'), T(code ?? '—')], [H('Perfiles seleccionados'), T(talents.length)],
    [H('Familias'), T([...new Set(talents.map(t => t.family))].join(', ') || '—')], [],
    [H('Condiciones de lanzamiento (referenciales)'), null], [H('Permanencia mínima'), T(`${plan.minMonths} meses`)], [H('Duración considerada'), T(`${ps.months} meses${ps.meetsMin ? '' : ' (bajo el mínimo: no aplica)'}`)],
    [H('Talentos en la selección'), T(`${talents.length} (más talentos, mayor descuento inicial; tope ${plan.maxPct}%)`)],
    ...ps.schedule.slice(0, 6).map(d => [H(`Mes ${d.month}`), T(`${d.pct}% de descuento sobre la tarifa acordada`)] as Cell[]),
    [H('Descuento promedio en el período'), T(ps.meetsMin ? `${ps.avgPct}% (equivale a ${ps.freeEquivalent} mes(es) sin costo)` : 'No aplica')], [],
    [H('Importante'), T('Cada perfil muestra solo lo que su titular autorizó. La disponibilidad y las condiciones están sujetas a validación por Talent Acquisition y a una propuesta comercial formal. Kibernum coordina la presentación y comparte la documentación (incluido el CV) con autorización específica de cada profesional; por eso los perfiles no incluyen nombre ni datos de contacto.')],
  ];
  const head = ['Perfil', 'Especialidad', 'Seniority', 'Años de experiencia', 'Industrias', 'Tecnologías principales (nivel)', 'Tecnologías secundarias', 'Modalidad', 'Disponibilidad', 'Lo que puedo aportar', 'Mi próximo desafío', 'Certificaciones', 'En formación', 'Estado de validación'].map(H);
  const rows: Cell[][] = talents.map(t => [
    T(t.code), T(t.specialty), T(t.seniority), T(t.years), T(t.industries.join('; ')),
    T(t.skills.filter(s => s.kind === 'principal').map(s => `${s.tech} (${s.level}${s.validated ? ', validado' : ', autodeclarado'})`).join('; ')),
    T(t.skills.filter(s => s.kind === 'secundaria').map(s => s.tech).join('; ')), T(t.modalities.join('; ')), T(t.availability ?? 'Consultar'),
    T(t.summary), T(t.nextChallenge), T(t.certifications.map(c => c.name).join('; ') || '—'), T(t.inDevelopment.map(x => x.title).join('; ') || '—'),
    T(`${t.skills.filter(s => s.validated).length} de ${t.skills.length} tecnologías validadas`), T(t.cvOnRequest ? 'Autorizado: se envía con la propuesta (paquete de CV de Kibernum)' : 'No autorizado'),
  ]);
  return { resumen, perfiles: [head, ...rows] };
}
export async function buildExcelBytes(talents: ClientTalent[], code: string | null, plan: CommercialPlan, months: number): Promise<Uint8Array> {
  const { resumen, perfiles } = buildSheets(talents, code, plan, months);
  const blob = await writeXlsxFile([resumen as never, perfiles as never], { sheets: ['Resumen', 'Perfiles'] } as never) as unknown as Blob;
  return new Uint8Array(await blob.arrayBuffer());
}
export async function exportSelection(talents: ClientTalent[], code: string | null, plan: CommercialPlan, months: number) {
  const { resumen, perfiles } = buildSheets(talents, code, plan, months);
  await writeXlsxFile([resumen as never, perfiles as never], { sheets: ['Resumen', 'Perfiles'], fileName: exportFileName(), columns: [[{ width: 42 }, { width: 80 }], [{ width: 22 }, { width: 26 }, { width: 13 }, { width: 11 }, { width: 28 }, { width: 52 }, { width: 34 }, { width: 18 }, { width: 16 }, { width: 50 }, { width: 40 }, { width: 30 }, { width: 30 }, { width: 24 }]] as never });
}
