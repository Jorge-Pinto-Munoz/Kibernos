import { describe, it, expect } from 'vitest';
import readXlsxFile, { readSheetNames } from 'read-excel-file/node';
import { analyzeWorkbook, issuesToCsv, type RawSheets } from '../src/domain/workbook';

const HDR = {
  Profesionales: ['id_profesional *', 'nombre_completo *', 'correo_corporativo *', 'especialidad *', 'familia_tecnologica *', 'anos_experiencia *', 'seniority *', 'industrias', 'ubicacion_region', 'modalidad', 'disponibilidad', 'resumen_aporte', 'proximo_desafio', 'aspiraciones', 'archivo_cv', 'fecha_termino_asignacion'],
  Habilidades: ['id_profesional *', 'tecnologia *', 'tipo *', 'nivel_declarado *', 'anos_experiencia_tec', 'ultimo_uso', 'evidencia'],
  Proyectos: ['id_profesional *', 'titulo *', 'industria', 'contexto', 'desafio', 'participacion', 'tecnologias', 'periodo', 'resultado_verificable', 'resultado_verificado', 'autorizado_publicar *'],
  Certificaciones: ['id_profesional *', 'nombre *', 'entidad', 'anio', 'en_curso'],
  Consentimiento: ['id_profesional *', 'autoriza_visibilidad *', 'muestra_nombre *', 'muestra_foto', 'muestra_disponibilidad', 'muestra_proyectos', 'cv_bajo_solicitud', 'fecha_consentimiento *', 'medio_registro *'],
};
const hint = (n: number) => ['Texto de ayuda largo con espacios', ...Array(n - 1).fill('ayuda')];
const sheets = (over: Partial<RawSheets> = {}): RawSheets => ({
  Profesionales: [HDR.Profesionales, hint(16), ['KN-901', 'Persona Prueba Uno', 'uno@ejemplo.invalid', 'Backend Engineer', 'Backend', 8, 'Senior', 'Servicios financieros;Seguros', 'RM', 'Híbrido;Remoto', 'Inmediata', 'Aporta modernización', 'Arquitectura', '', 'KN-901.pdf', '2026-11-01'],
    ['KN-902', 'Persona Prueba Dos', 'dos@ejemplo.invalid', 'QA', 'QA & Automation', 'abc', 'Experto', '', '', '', '', '', '', '', 'KN-902.pdf', ''], ['KN-EJEMPLO-1', 'Ejemplo', '', 'x', 'Backend', 1, 'Senior', '', '', '', '', '', '', '', '', '']],
  Habilidades: [HDR.Habilidades, hint(7), ['KN-901', 'Java', 'principal', 'Dominio avanzado', 6, 2026, 'Proyectos'], ['KN-901', 'Oracle', 'principal', 'Dominio avanzado'], ['KN-999', 'Java', 'principal', 'Dominio avanzado'], ['KN-901', 'Tecnología Rara', 'secundaria', 'Experiencia inicial']],
  Proyectos: [HDR.Proyectos, hint(11), ['KN-901', 'Plataforma', 'Servicios financieros', '', '', '', '', '', 'Reducción de costos de 40%', 'No', 'Sí']],
  Certificaciones: [HDR.Certificaciones, hint(5), ['KN-901', 'AWS SAA', 'AWS', 2024, 'No']],
  Consentimiento: [HDR.Consentimiento, hint(9), ['KN-901', 'Sí', 'Sí', 'No', 'Sí', 'Sí', 'Sí', '2026-11-20', 'Formulario']],
  ...over,
});

describe('plantilla real de carga', () => {
  it('se puede leer y no importa las filas de ejemplo', async () => {
    const path = 'plantillas/KiberNext_carga_profesionales.xlsx'; const names = await readSheetNames(path); const raw: RawSheets = {};
    for (const n of names.filter(x => x !== 'LEEME' && x !== 'Catalogos')) raw[n] = await readXlsxFile(path, { sheet: n });
    const r = analyzeWorkbook(raw, []); expect(r.missingSheets).toEqual([]); expect(r.examplesIgnored).toBe(1); expect(r.counts.Profesionales).toBe(0); expect(r.issues.filter(i => i.level === 'error')).toHaveLength(0);
  });
});

describe('validación del Excel y los CVs', () => {
  it('acepta lo válido, marca errores y avisos con hoja y fila, y descarta ejemplos', () => {
    const r = analyzeWorkbook(sheets(), ['KN-901.pdf', 'KN-902.pdf', 'suelto.pdf'], Date.parse('2026-12-02'));
    expect(r.counts.Profesionales).toBe(2); expect(r.examplesIgnored).toBe(1); expect(r.validIds).toEqual(['KN-901']); expect(r.profiles[0].techs).toEqual(['Java', 'Oracle', 'Tecnología Rara']);
    const msgs = r.issues.map(i => `${i.level}|${i.sheet}|${i.msg}`).join('\n');
    expect(msgs).toMatch(/error\|Profesionales\|KN-902: años de experiencia inválidos/); expect(msgs).toMatch(/error\|Profesionales\|KN-902: seniority/); expect(msgs).toMatch(/error\|Habilidades\|id «KN-999» no existe/);
    expect(msgs).toMatch(/aviso\|Habilidades\|KN-901: «Tecnología Rara» está fuera de catálogo/); expect(msgs).toMatch(/cifras sin verificar/); expect(msgs).toMatch(/KN-902: sin registro de consentimiento/);
    expect(r.cv.orphans).toEqual(['suelto.pdf']); expect(r.consent).toEqual({ yes: 1, no: 0, missing: 1 });
  });
  it('detecta CV faltante y lo excluye de los importables', () => {
    const r = analyzeWorkbook(sheets(), ['KN-902.pdf']); expect(r.cv.missing).toContain('KN-901'); expect(r.validIds).not.toContain('KN-901');
  });
  it('ignora y advierte columnas sensibles (RUT, sueldo, nacimiento…)', () => {
    const s = sheets(); s.Profesionales[0] = [...s.Profesionales[0], 'RUT', 'sueldo_base', 'fecha_nacimiento']; s.Profesionales[2] = [...s.Profesionales[2], '1-9', 3000000, '1990-01-01'];
    const r = analyzeWorkbook(s, null); expect(r.sensitiveColumns).toEqual(expect.arrayContaining(['rut', 'sueldo_base', 'fecha_nacimiento'])); expect(JSON.stringify(r.profiles)).not.toMatch(/3000000|1990|1-9/);
  });
  it('consentimiento «Sí» exige fecha y medio de registro; ids duplicados son error', () => {
    const s = sheets({ Consentimiento: [HDR.Consentimiento, hint(9), ['KN-901', 'Sí', 'Sí', '', '', '', '', '', '']] }); s.Profesionales.push(['KN-901', 'Duplicada', '', 'x', 'Backend', 3, 'Senior']);
    const r = analyzeWorkbook(s, null); expect(r.issues.some(i => /sin fecha de consentimiento/.test(i.msg))).toBe(true); expect(r.issues.some(i => /sin medio de registro/.test(i.msg))).toBe(true); expect(r.issues.some(i => /duplicado/.test(i.msg))).toBe(true);
  });
  it('informe CSV y completitud agregada (sin puntuar personas)', () => {
    const r = analyzeWorkbook(sheets(), null); expect(issuesToCsv(r).split('\n')[0]).toBe('hoja,fila,nivel,detalle'); expect(r.completeness.every(c => c.pct >= 0 && c.pct <= 100)).toBe(true); expect(Object.keys(r)).not.toContain('score');
  });
  it('hoja Profesionales ausente es error; las demás son avisos', () => {
    const r = analyzeWorkbook({ Habilidades: [] }, null); expect(r.issues.find(i => i.msg.includes('«Profesionales»'))!.level).toBe('error'); expect(r.issues.find(i => i.msg.includes('«Proyectos»'))!.level).toBe('aviso');
  });
});
