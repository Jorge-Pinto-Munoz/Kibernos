import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { useAppState } from '../../services/store';
import { listCosts, setCost, importCosts, updateCostParams } from '../../services/api';
import { can } from '../../domain/permissions';
import { costRows, costTotals, clp, grossMonthly, employerCostMonthly, type Priority } from '../../domain/costs';
import { parseCSV } from '../../domain/csv';
import { PageHead, Modal, Field, attempt, Empty, NotImplemented } from '../../components/ui';

export const PRIO_TAG: Record<Priority, [string, string]> = { asignado: ['green', 'Asignado'], baja: ['', 'Prioridad baja'], media: ['warn', 'Prioridad media'], alta: ['danger', 'Prioridad alta'] };
const N = (v: string) => Number(v.replace(/[.\s$]/g, '').replace(',', '.'));

export default function Costs() {
  const s = useAppState(); const edit = can(s.session!.role, 'costs.edit'); useEffect(() => { listCosts(); }, []); // registra el acceso una sola vez (auditoría)
  const rows = useMemo(() => costRows(s), [s]); const t = useMemo(() => costTotals(rows), [rows]);
  const [sort, setSort] = useState<'days' | 'monthly' | 'acc'>('days'); const [openId, setOpenId] = useState<string | null>(null); const [imp, setImp] = useState(false);
  const sorted = [...rows].sort((a, b) => (sort === 'days' ? b.days - a.days : sort === 'monthly' ? b.monthly - a.monthly : b.accumulated - a.accumulated));
  const [par, setPar] = useState({ e: String(s.settings.employerPct), p: String(s.settings.provisionsPct), a: String(s.settings.amberDays), r: String(s.settings.redDays), c: String(s.settings.costThresholdClp) });
  const pro = (id: string) => s.professionals.find(p => p.id === id)!;
  return <div className="stack" style={{ '--gap': '20px' } as React.CSSProperties}>
    <PageHead eyebrow="Costos y rentabilidad · confidencial" title="Costo de permanencia sin asignación">Cada día sin asignación tiene un costo para Kibernum. Esta vista ayuda a priorizar la reubicación; no se usa para decidir sobre las personas y no es visible para clientes ni para los profesionales.</PageHead>
    <div className="alert warn small"><Lock size={16} aria-hidden style={{ flex: 'none', marginTop: 2 }} /><div><b>Información salarial.</b> Acceso restringido a Service Manager. Cada consulta y edición queda auditada. El matching, el explorador y los Talent Passports <b>nunca</b> usan ni exponen estos datos. Los parámetros son referenciales y deben validarlos Finanzas y RR.HH.</div></div>
    <div className="grid c4">
      <div className="card kpi"><div className="l">Costo mensual sin asignación</div><div className="n">{clp(t.unassignedMonthly)}</div><div className="note">{t.unassignedCount} personas sin asignación</div></div>
      <div className="card kpi"><div className="l">Costo acumulado en curso</div><div className="n">{clp(t.accumulatedOpen)}</div><div className="note">Desde el ingreso al programa</div></div>
      <div className="card kpi"><div className="l">Costo evitado por reubicación</div><div className="n">{clp(t.avoided)}</div><div className="note">vs. línea base de {s.settings.baselineGapDays} días</div></div>
      <div className="card kpi"><div className="l">Prioridad alta / sobre umbral</div><div className="n">{t.high} / {t.overThreshold}</div><div className="note">≥ {s.settings.redDays} días · ≥ {clp(s.settings.costThresholdClp)}</div></div>
    </div>
    <details className="card"><summary style={{ cursor: 'pointer', fontWeight: 600 }}>Parámetros de cálculo (referenciales)</summary>
      <form className="grid c3" style={{ marginTop: 14 }} noValidate onSubmit={e => { e.preventDefault(); attempt(() => updateCostParams({ employerPct: N(par.e), provisionsPct: N(par.p), amberDays: N(par.a), redDays: N(par.r), costThresholdClp: N(par.c) }), 'Parámetros guardados'); }}>
        <Field id="pe" label="Aportes del empleador (% de la renta bruta)" hint="Validar con RR.HH."><input id="pe" className="input" inputMode="decimal" disabled={!edit} value={par.e} onChange={e => setPar({ ...par, e: e.target.value })} /></Field>
        <Field id="pp" label="Provisiones (% de la renta bruta)" hint="Vacaciones, indemnizaciones: validar con Finanzas."><input id="pp" className="input" inputMode="decimal" disabled={!edit} value={par.p} onChange={e => setPar({ ...par, p: e.target.value })} /></Field>
        <Field id="pc" label="Umbral de costo acumulado (CLP)"><input id="pc" className="input" inputMode="numeric" disabled={!edit} value={par.c} onChange={e => setPar({ ...par, c: e.target.value })} /></Field>
        <Field id="pa" label="Días para prioridad media"><input id="pa" className="input" inputMode="numeric" disabled={!edit} value={par.a} onChange={e => setPar({ ...par, a: e.target.value })} /></Field>
        <Field id="pr" label="Días para prioridad alta"><input id="pr" className="input" inputMode="numeric" disabled={!edit} value={par.r} onChange={e => setPar({ ...par, r: e.target.value })} /></Field>
        {edit && <div className="field"><label>&nbsp;</label><button className="btn primary">Guardar parámetros</button></div>}
      </form>
      <p className="tiny muted" style={{ marginTop: 10 }}>Costo empresa mensual = (sueldo base + gratificación + bonos + otros) × (1 + aportes % + provisiones %). Costo acumulado = costo diario (÷30) × días sin asignación; se congela cuando inicia la nueva asignación.</p></details>
    <div className="row between"><div className="row"><span className="small muted">Ordenar por:</span>{([['days', 'Días sin asignación'], ['monthly', 'Costo mensual'], ['acc', 'Costo acumulado']] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>)}</div>{edit && <button className="btn" onClick={() => setImp(true)}>Importar costos (CSV)</button>}</div>
    {sorted.length === 0 ? <Empty title="Sin datos de costo" /> : <div className="table-wrap"><table className="t"><thead><tr><th scope="col">Profesional</th><th scope="col">Días sin asignación</th><th scope="col">Prioridad</th><th scope="col">Renta bruta mensual</th><th scope="col">Costo empresa mensual</th><th scope="col">Costo acumulado</th><th scope="col"></th></tr></thead><tbody>{sorted.map(r => { const c = s.costs[r.id]; const [cls, lbl] = PRIO_TAG[r.priority]; return <tr key={r.id}><td><b>{pro(r.id).code}</b> {pro(r.id).name}<div className="tiny muted">{pro(r.id).seniority} {pro(r.id).specialty}</div></td><td>{r.days}</td><td><span className={`tag ${cls}`}>{lbl}</span>{r.overThreshold && <span className="tag danger" style={{ marginLeft: 4 }}>Sobre umbral</span>}</td><td>{clp(grossMonthly(c))}</td><td>{clp(r.monthly)}</td><td><b>{clp(r.accumulated)}</b></td><td>{edit && <button className="btn sm" onClick={() => setOpenId(r.id)}>Editar</button>}</td></tr>; })}</tbody></table></div>}
    <NotImplemented><b>Pendiente (requiere datos que hoy no tenemos):</b> margen por facturación de cada asignación y punto de equilibrio real. Hoy el umbral es una regla configurable (días y monto acumulado), no un cálculo de rentabilidad contable.</NotImplemented>
    {openId && <EditModal id={openId} onClose={() => setOpenId(null)} />}{imp && <ImportModal onClose={() => setImp(false)} />}
  </div>;
}

function EditModal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useAppState(); const c = s.costs[id]; const p = s.professionals.find(x => x.id === id)!;
  const [f, setF] = useState({ b: String(c.baseSalary), g: String(c.gratification), o: String(c.bonuses), x: String(c.otherMonthly) }); const [e, setE] = useState<Record<string, string>>({});
  const live = { ...c, baseSalary: N(f.b) || 0, gratification: N(f.g) || 0, bonuses: N(f.o) || 0, otherMonthly: N(f.x) || 0 };
  return <Modal title={`Costo · ${p.code} ${p.name}`} onClose={onClose}><form className="stack" noValidate onSubmit={ev => { ev.preventDefault(); const r = attempt(() => setCost(id, { baseSalary: N(f.b), gratification: N(f.g), bonuses: N(f.o), otherMonthly: N(f.x) }), 'Costo actualizado'); if (r.ok) onClose(); else setE(r.errors); }}>
    <div className="grid c2"><Field id="cb" label="Sueldo base mensual (CLP)" error={e.baseSalary}><input id="cb" className="input" inputMode="numeric" value={f.b} onChange={ev => setF({ ...f, b: ev.target.value })} aria-invalid={!!e.baseSalary} /></Field><Field id="cg" label="Gratificación mensual" error={e.gratification}><input id="cg" className="input" inputMode="numeric" value={f.g} onChange={ev => setF({ ...f, g: ev.target.value })} /></Field><Field id="co" label="Bonos / asignaciones mensuales" error={e.bonuses}><input id="co" className="input" inputMode="numeric" value={f.o} onChange={ev => setF({ ...f, o: ev.target.value })} /></Field><Field id="cx" label="Otros haberes mensuales" error={e.otherMonthly}><input id="cx" className="input" inputMode="numeric" value={f.x} onChange={ev => setF({ ...f, x: ev.target.value })} /></Field></div>
    <div className="card soft flat small">Renta bruta: <b>{clp(grossMonthly(live))}</b> · Costo empresa mensual: <b>{clp(employerCostMonthly(live, s.settings))}</b></div>
    <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary">Guardar</button></div></form></Modal>;
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const [txt, setTxt] = useState('codigo,sueldo_base,gratificacion,bonos,otros\nKN-101,3600000,250000,0,0'); const [err, setErr] = useState('');
  const run = () => { const g = parseCSV(txt); const h = g[0]?.map(x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) ?? []; const col = (n: string) => h.indexOf(n);
    if (col('codigo') < 0 || col('sueldo_base') < 0) { setErr('Faltan las columnas «codigo» y «sueldo_base».'); return; }
    const rows = g.slice(1).map(r => ({ code: r[col('codigo')], baseSalary: N(r[col('sueldo_base')] ?? ''), gratification: N(r[col('gratificacion')] ?? '0') || 0, bonuses: N(r[col('bonos')] ?? '0') || 0, otherMonthly: N(r[col('otros')] ?? '0') || 0 }));
    const r = attempt(() => importCosts(rows), `${rows.length} costos actualizados`); if (r.ok) onClose(); else setErr(Object.values(r.errors)[0] ?? ''); };
  return <Modal title="Importar costos (CSV confidencial)" onClose={onClose}><div className="stack"><p className="small muted">Usa el archivo de costos <b>separado</b> de la carga de profesionales. Se asocia por código (KN-xxx). Nada se muestra a clientes.</p><textarea className="textarea" aria-label="CSV de costos" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={txt} onChange={e => setTxt(e.target.value)} />{err && <div className="err" role="alert">{err}</div>}<div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" onClick={run}>Importar</button></div></div></Modal>;
}
