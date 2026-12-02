import { useRef, useState } from 'react';
import readXlsxFile, { readSheetNames } from 'read-excel-file';
import { FileSpreadsheet, FolderOpen, ShieldCheck, FileDown } from 'lucide-react';
import { analyzeWorkbook, issuesToCsv, type RawSheets, type WorkbookReport } from '../../domain/workbook';
import { importProfessionals } from '../../services/api';
import { attempt, Confirm } from '../../components/ui';

export default function WorkbookValidator() {
  const [report, setReport] = useState<WorkbookReport | null>(null); const [fileName, setFileName] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [raw, setRaw] = useState<RawSheets | null>(null); const [cvs, setCvs] = useState<string[] | null>(null); const [lvl, setLvl] = useState<'todos' | 'error' | 'aviso'>('todos'); const [ask, setAsk] = useState(false);
  const xl = useRef<HTMLInputElement>(null); const cv = useRef<HTMLInputElement>(null);
  const run = (r: RawSheets | null, c: string[] | null) => { if (r) setReport(analyzeWorkbook(r, c)); };
  const onXlsx = async (f?: File) => {
    if (!f) return; setErr(''); setBusy(true); setFileName(f.name);
    try { const names = await readSheetNames(f); const r: RawSheets = {}; const bad: string[] = []; for (const n of names.filter(x => !['LEEME', 'Catalogos'].includes(x))) { try { r[n] = (await readXlsxFile(f, { sheet: n })) as RawSheets[string]; } catch { bad.push(n); } } if (bad.length) setErr(`No se pudo leer la(s) hoja(s): ${bad.join(', ')}. Revisa que no tengan celdas con formato extraño; guarda de nuevo el archivo desde Excel.`); setRaw(r); run(r, cvs); }
    catch (e) { setErr(/xlsx|zip|Unsupported|corrupt/i.test(String(e)) ? 'No se pudo leer el archivo. Verifica que sea .xlsx (no .xls) y que no esté protegido con contraseña.' : `No se pudo leer el archivo: ${String(e).slice(0, 120)}`); setReport(null); }
    setBusy(false);
  };
  const onCvs = (files: FileList | null) => { if (!files) return; const names = [...files].map(f => f.webkitRelativePath || f.name); setCvs(names); run(raw, names); }; // solo nombres: el contenido de los CVs no se lee ni se envía
  const dl = () => { if (!report) return; const url = URL.createObjectURL(new Blob(['﻿' + issuesToCsv(report)], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'informe-calidad-carga.csv'; a.click(); URL.revokeObjectURL(url); };
  const errs = report?.issues.filter(i => i.level === 'error').length ?? 0; const warns = report?.issues.filter(i => i.level === 'aviso').length ?? 0;
  const shown = report?.issues.filter(i => lvl === 'todos' || i.level === lvl) ?? [];
  const doImport = () => { if (!report) return; const r = attempt(() => importProfessionals(report.profiles.map(({ _id, ...p }) => (void _id, p))), `${report.profiles.length} perfil(es) importados al prototipo`); if (r.ok) setAsk(false); };
  return <section className="card stack" aria-labelledby="wbv" style={{ '--gap': '14px' } as React.CSSProperties}>
    <div><h2 id="wbv" className="h3">Validar Excel completo y CVs <span className="demo-tag">Modo revisión</span></h2><p className="small muted">Lee las 6 hojas de la plantilla y revisa la carpeta de CVs (<b>solo los nombres de archivo</b>). No guarda nada ni envía datos a ningún servicio: todo ocurre en tu navegador.</p></div>
    <div className="row"><button className="btn" onClick={() => xl.current?.click()}><FileSpreadsheet size={15} />Elegir Excel (.xlsx)</button><input ref={xl} type="file" accept=".xlsx" hidden aria-label="Excel de carga" onChange={e => onXlsx(e.target.files?.[0])} />
      <button className="btn" onClick={() => cv.current?.click()}><FolderOpen size={15} />Elegir carpeta de CVs</button><input ref={cv} type="file" hidden multiple aria-label="Carpeta de CVs" onChange={e => onCvs(e.target.files)} {...({ webkitdirectory: '', directory: '' } as object)} />
      {fileName && <span className="small muted">{fileName}{cvs ? ` · ${cvs.length} archivos de CV` : ''}</span>}</div>
    {busy && <div className="skeleton" style={{ height: 80 }} aria-busy="true" />}{err && <div className="alert danger" role="alert">{err}</div>}
    {report && <div className="stack fade-in" style={{ '--gap': '14px' } as React.CSSProperties}>
      <div className="grid c4">{Object.entries(report.counts).map(([k, v]) => <div className="card flat kpi" key={k}><div className="l">{k}</div><div className="n">{v}</div></div>)}<div className="card flat kpi"><div className="l">Listos para importar</div><div className="n">{report.validIds.length}</div><div className="note">sin errores bloqueantes</div></div></div>
      {report.examplesIgnored > 0 && <div className="alert info small">Se ignoraron {report.examplesIgnored} fila(s) de ejemplo (id con «EJEMPLO»).</div>}
      {report.sensitiveColumns.length > 0 && <div className="alert warn small"><ShieldCheck size={16} aria-hidden style={{ flex: 'none', marginTop: 2 }} /><div>Columnas sensibles detectadas e <b>ignoradas</b>: {report.sensitiveColumns.join(', ')}. Retíralas del archivo.</div></div>}
      <div className="grid c3">
        <div className="card flat"><b className="small">Completitud de campos (agregado)</b>{report.completeness.map(c => <div key={c.field} className="row between small" style={{ marginTop: 6 }}><span>{c.field}</span><b>{c.pct}%</b></div>)}</div>
        <div className="card flat"><b className="small">Consentimiento</b><div className="small" style={{ marginTop: 6 }}>Autoriza: <b>{report.consent.yes}</b> · No: <b>{report.consent.no}</b> · Sin registro: <b>{report.consent.missing}</b></div><p className="tiny muted" style={{ marginTop: 8 }}>Sin consentimiento vigente y con evidencia, el perfil no se publica. El consentimiento del Excel no se aplica automáticamente.</p></div>
        <div className="card flat"><b className="small">CVs</b>{report.cv.checked ? <div className="small" style={{ marginTop: 6 }}>Encontrados: <b>{report.cv.matched}</b><br />Faltantes: <b>{report.cv.missing.length}</b>{report.cv.missing.length > 0 && <span className="muted"> ({report.cv.missing.slice(0, 4).join(', ')}{report.cv.missing.length > 4 ? '…' : ''})</span>}<br />Sin perfil: <b>{report.cv.orphans.length}</b></div> : <p className="small muted" style={{ marginTop: 6 }}>Elige la carpeta de CVs para cruzarlos por nombre (KN-101.pdf).</p>}</div></div>
      <div className="row between"><div className="row"><b>Hallazgos:</b>{(['todos', 'error', 'aviso'] as const).map(l => <button key={l} className="chip" aria-pressed={lvl === l} onClick={() => setLvl(l)}>{l === 'todos' ? `Todos (${errs + warns})` : l === 'error' ? `Errores (${errs})` : `Avisos (${warns})`}</button>)}</div><div className="row"><button className="btn sm" onClick={dl}><FileDown size={14} />Descargar informe CSV</button><button className="btn sm accent" disabled={!report.profiles.length} onClick={() => setAsk(true)}>Importar {report.profiles.length} válidos al prototipo</button></div></div>
      {shown.length === 0 ? <div className="alert ok small">Sin hallazgos en esta categoría.</div> : <div className="table-wrap" style={{ maxHeight: 360 }}><table className="t"><thead><tr><th scope="col">Hoja</th><th scope="col">Fila</th><th scope="col">Nivel</th><th scope="col">Detalle</th></tr></thead><tbody>{shown.slice(0, 300).map((i, k) => <tr key={k}><td>{i.sheet}</td><td>{i.row || '—'}</td><td><span className={`tag ${i.level === 'error' ? 'danger' : 'warn'}`}>{i.level}</span></td><td>{i.msg}</td></tr>)}</tbody></table></div>}
    </div>}
    {ask && report && <Confirm title="Importar al prototipo" confirmLabel="Importar" onCancel={() => setAsk(false)} onConfirm={doImport}><p>Se crearán {report.profiles.length} perfiles como «Pendiente de caracterización», sin consentimiento ni costos.</p><div className="alert warn small">El prototipo guarda los datos en este navegador y no tiene seguridad de producción. <b>No importes datos reales aquí</b>: úsalo solo con datos de prueba hasta contar con el backend seguro.</div></Confirm>}
  </section>;
}
