import { useMemo, useRef, useState } from 'react';
import { Upload, FileDown, CheckCircle2 } from 'lucide-react';
import { parseCSV, autoMap, buildCandidates, IMPORT_FIELDS, FIELD_LABEL, SAMPLE_CSV, type ImportField } from '../../domain/csv';
import { importProfessionals } from '../../services/api';
import { PageHead, NotImplemented, attempt, Empty } from '../../components/ui';
import WorkbookValidator from './WorkbookValidator';

export default function Import() {
  const [text, setText] = useState(''); const [map, setMap] = useState<Record<number, ImportField | ''>>({}); const [done, setDone] = useState<number | null>(null); const fileRef = useRef<HTMLInputElement>(null); const [err, setErr] = useState('');
  const grid = useMemo(() => { try { return text.trim() ? parseCSV(text) : []; } catch { return []; } }, [text]);
  const headers = grid[0] ?? []; const body = grid.slice(1);
  const load = (t: string) => { setText(t); setDone(null); setErr(''); const g = parseCSV(t); setMap(g[0] ? autoMap(g[0]) : {}); };
  const cands = useMemo(() => buildCandidates(body, map), [body, map]);
  const valid = cands.filter(c => !c.errors.length); const invalid = cands.filter(c => c.errors.length);
  const onFile = (f?: File) => { if (!f) return; if (/\.xlsx?$/i.test(f.name)) { setErr('La lectura directa de archivos .xlsx aún no está implementada. Guarda el Excel como CSV (UTF-8) o pega las celdas copiadas.'); return; } const r = new FileReader(); r.onload = () => load(String(r.result)); r.onerror = () => setErr('No se pudo leer el archivo.'); r.readAsText(f, 'utf-8'); };
  const missing = IMPORT_FIELDS.filter(f => ['name', 'specialty', 'family', 'years', 'seniority'].includes(f) && !Object.values(map).includes(f));
  const run = () => { const r = attempt(() => importProfessionals(valid.map(c => c.data)), `${valid.length} perfil(es) importados como «Pendiente de caracterización»`); if (r.ok) { setDone(valid.length); setText(''); setMap({}); } };
  const download = () => { const url = URL.createObjectURL(new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'kibernext-plantilla.csv'; a.click(); URL.revokeObjectURL(url); };
  return <div className="stack" style={{ '--gap': '20px' } as React.CSSProperties}>
    <PageHead eyebrow="Gestión de profesionales" title="Importar desde Excel o CSV">Carga las respuestas del formulario. Los perfiles entran como «Pendiente de caracterización», sin consentimiento y sin visibilidad para clientes.</PageHead>
    <NotImplemented><b>Alcance del prototipo:</b> el validador lee el .xlsx de 6 hojas y cruza nombres de CV, pero no sube los CVs (irán a almacenamiento privado en el backend). OneDrive, Microsoft Forms y Microsoft Graph son integraciones futuras (no simuladas).</NotImplemented>
    <WorkbookValidator />
    <h2 className="h2">Importación rápida de una hoja (CSV)</h2>
    {done !== null && <div className="alert ok"><CheckCircle2 size={18} aria-hidden /><div>Importación completada: <b>{done}</b> perfil(es) creados. Revísalos en «Profesionales».</div></div>}
    {err && <div className="alert danger" role="alert">{err}</div>}
    <section className="card stack"><div className="row"><button className="btn" onClick={() => fileRef.current?.click()}><Upload size={15} />Elegir archivo CSV</button><input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden onChange={e => onFile(e.target.files?.[0])} aria-label="Archivo CSV" /><button className="btn" onClick={download}><FileDown size={15} />Descargar plantilla</button><button className="btn ghost" onClick={() => load(SAMPLE_CSV)}>Cargar ejemplo (con errores a propósito)</button></div>
      <div className="field"><label htmlFor="paste">…o pega aquí las filas (con encabezados)</label><textarea id="paste" className="textarea" style={{ minHeight: 120, fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={text} onChange={e => load(e.target.value)} placeholder="Nombre,Especialidad,Familia tecnológica,…" /></div></section>
    {!text.trim() ? <Empty title="Aún no hay datos para importar">Elige un archivo, pega celdas desde Excel o carga el ejemplo.</Empty> : <>
      <section className="card stack"><h2 className="h3">1 · Mapeo de columnas</h2>{missing.length > 0 && <div className="alert warn small">Faltan columnas obligatorias sin mapear: {missing.map(m => FIELD_LABEL[m]).join(', ')}.</div>}
        <div className="grid auto" style={{ '--gap': '10px' } as React.CSSProperties}>{headers.map((h, i) => <div className="field" key={i}><label htmlFor={`mp-${i}`}>Columna «{h}»</label><select id={`mp-${i}`} className="select" value={map[i] ?? ''} onChange={e => setMap({ ...map, [i]: e.target.value as ImportField | '' })}><option value="">— Ignorar —</option>{IMPORT_FIELDS.map(f => <option key={f} value={f}>{FIELD_LABEL[f]}</option>)}</select></div>)}</div></section>
      <section className="stack"><div className="row between"><h2 className="h3">2 · Revisión ({cands.length} filas)</h2><div className="row"><span className="tag green">{valid.length} válidas</span><span className="tag danger">{invalid.length} con errores</span><button className="btn accent" disabled={!valid.length || missing.length > 0} onClick={run}>Importar {valid.length} válidas</button></div></div>
        <div className="table-wrap"><table className="t"><thead><tr><th scope="col">Fila</th><th scope="col">Nombre</th><th scope="col">Especialidad</th><th scope="col">Familia</th><th scope="col">Años</th><th scope="col">Seniority</th><th scope="col">Resultado</th></tr></thead><tbody>{cands.map(c => <tr key={c.line}><td>{c.line}</td><td>{c.data.name || '—'}</td><td>{c.data.specialty || '—'}</td><td>{c.data.family || '—'}</td><td>{c.data.years}</td><td>{c.data.seniority}</td><td>{c.errors.map(e => <div key={e} className="err">✕ {e}</div>)}{c.warnings.map(w => <div key={w} className="small" style={{ color: 'var(--warn)' }}>⚠ {w}</div>)}{!c.errors.length && !c.warnings.length && <span className="tag green">Lista</span>}</td></tr>)}</tbody></table></div>
        <p className="tiny muted">Las filas con errores no se importan. Los avisos (⚠) se importan como datos incompletos para que Talent Acquisition los complete.</p></section></>}
  </div>;
}
