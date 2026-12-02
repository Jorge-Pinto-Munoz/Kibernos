import { useMemo, useState } from 'react';
import { Link } from '../../components/nav';
import { Trash2, FileSpreadsheet, Printer, GitCompareArrows, MessageCircle } from 'lucide-react';
import { listTalent, recordExport } from '../../services/api';
import { useAppState } from '../../services/store';
import { useVisitor, removeFromShortlist, clearShortlist, setMonths, saveLead, validateLead, SHORTLIST_MAX } from '../../services/visitor';
import { summarizePlan } from '../../domain/commercial';
import { exportSelection } from '../../services/exportSelection';
import { Avatar, roleTitle } from '../../components/TalentCard';
import { RequestModal } from '../../components/RequestModal';
import { PageHead, Empty, Modal, Field, attempt, toast } from '../../components/ui';

export default function Shortlist() {
  const s = useAppState(); const vis = useVisitor(); const pool = useMemo(() => listTalent(), [s.professionals]); const byId = new Map(pool.map(t => [t.id, t]));
  const list = vis.shortlist.map(id => byId.get(id)).filter((x): x is NonNullable<typeof x> => !!x); const plan = s.settings.plan; const ps = summarizePlan(plan, vis.months);
  const [talk, setTalk] = useState(false); const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false);
  const [lead, setLead] = useState({ name: vis.lead?.name ?? '', company: vis.lead?.company ?? '', email: vis.lead?.email ?? '' }); const [errs, setErrs] = useState<Record<string, string>>({});
  const doExport = async (l: typeof lead) => {
    setBusy(true);
    const r = attempt(() => recordExport(l, list.map(t => t.id), vis.months)); if (!r.ok) { setBusy(false); return; }
    try { await exportSelection(list, l, plan, vis.months); toast('Excel descargado: hojas «Resumen» y «Perfiles»'); }
    catch { toast('No se pudo generar el archivo en este visor. Abre la página en tu navegador o usa «Imprimir / PDF».', 'err'); }
    setBusy(false);
  };
  const start = () => { if (vis.lead) doExport(vis.lead); else { setErrs({}); setAsk(true); } };
  const submitLead = (e: React.FormEvent) => { e.preventDefault(); const v = validateLead(lead); if (Object.keys(v).length) { setErrs(v); return; } saveLead(lead); setAsk(false); doExport(lead); };
  return <div className="container section stack" style={{ '--gap': '22px' } as React.CSSProperties}>
    <PageHead eyebrow="Mi selección" title={list.length ? `${list.length} perfil${list.length > 1 ? 'es' : ''} en tu selección` : 'Tu selección está vacía'} actions={list.length > 0 ? <button className="btn sm ghost no-print" onClick={clearShortlist}>Vaciar</button> : undefined}>Se guarda en este dispositivo; no necesitas cuenta. Compara, exporta a Excel o cuéntanos tu desafío para avanzar.</PageHead>
    {list.length === 0 ? <Empty title="Aún no has agregado perfiles" action={<Link className="btn primary" to="/explorar">Explorar perfiles</Link>}>Usa «Agregar a mi selección» en cualquier perfil (hasta {SHORTLIST_MAX}).</Empty> : <>
      <div className="row no-print" style={{ gap: 10 }}><Link className="btn" to="/comparar"><GitCompareArrows size={16} />Comparar perfiles</Link><button className="btn accent" onClick={start} disabled={busy}><FileSpreadsheet size={16} />{busy ? 'Generando…' : 'Descargar Excel'}</button><button className="btn" onClick={() => window.print()}><Printer size={16} />Imprimir / PDF</button><button className="btn primary" onClick={() => setTalk(true)}><MessageCircle size={16} />Hablemos de esta selección</button></div>
      <div className="grid auto" style={{ '--gap': '12px' } as React.CSSProperties}>{list.map(t => <article className="card stack" style={{ '--gap': '8px' } as React.CSSProperties} key={t.id}>
        <div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><Avatar t={t} /><div style={{ minWidth: 0 }}><Link className="tlink" to={`/talento/${t.id}`}><b>{roleTitle(t)}</b></Link><div className="small muted">{t.displayName} · {t.years} años · {t.availability ?? 'disponibilidad a consultar'}</div></div></div><button className="btn sm ghost no-print" onClick={() => removeFromShortlist(t.id)} aria-label={`Quitar ${t.displayName}`}><Trash2 size={15} /></button></div>
        <div className="row" style={{ gap: 6 }}>{t.skills.filter(x => x.kind === 'principal').slice(0, 5).map(x => <span className="tag" key={x.tech}>{x.tech}</span>)}</div>
        <p className="small muted">{t.summary}</p></article>)}</div>
      <section className="card stack" style={{ '--gap': '10px' } as React.CSSProperties} aria-labelledby="pl"><h2 id="pl" className="h3">Condiciones de lanzamiento</h2>
        <div className="field no-print"><label htmlFor="mm">Duración que consideras: <b>{vis.months} meses</b></label><input id="mm" type="range" min={3} max={12} value={vis.months} onChange={e => setMonths(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)', height: 32 }} /></div>
        <div className="row" style={{ gap: 8 }}>{ps.schedule.slice(0, 6).map(m => <span className={`tag ${m.pct ? 'green' : ''}`} key={m.month}>Mes {m.month}: {m.pct ? `${m.pct}% dto.` : 'tarifa acordada'}</span>)}{ps.months > 6 && <span className="tag">… luego tarifa acordada</span>}</div>
        <p>{ps.meetsMin ? <>Descuento promedio en {ps.months} meses: <b>{ps.avgPct}%</b> (equivale a {ps.freeEquivalent} mes(es) sin costo).</> : <>Las condiciones aplican desde {plan.minMonths} meses de permanencia.</>}</p><p className="tiny muted">Referencial, sobre la tarifa que acuerde el equipo Comercial. {plan.note}</p></section>
      <p className="tiny muted">Cada perfil muestra solo lo que su titular autorizó. Disponibilidad sujeta a validación. Los CV se entregan con autorización específica de cada profesional (en el prototipo no hay archivos de CV reales).</p></>}
    {talk && <RequestModal kind="conversacion" talents={list} title={`Selección de ${list.length} perfiles`} challenge="" onClose={() => setTalk(false)} />}
    {ask && <Modal title="Antes de descargar" onClose={() => setAsk(false)}><form className="stack" noValidate onSubmit={submitLead}><p className="small muted">Para proteger la información de nuestros profesionales pedimos una identificación mínima. No creamos una cuenta; así Comercial puede enviarte la propuesta.</p>
      <Field id="l-n" label="Tu nombre" error={errs.leadName}><input id="l-n" className="input" autoComplete="name" value={lead.name} onChange={e => setLead({ ...lead, name: e.target.value })} aria-invalid={!!errs.leadName} /></Field>
      <Field id="l-c" label="Organización" error={errs.leadCompany}><input id="l-c" className="input" autoComplete="organization" value={lead.company} onChange={e => setLead({ ...lead, company: e.target.value })} aria-invalid={!!errs.leadCompany} /></Field>
      <Field id="l-e" label="Correo de trabajo" error={errs.leadEmail}><input id="l-e" type="email" className="input" autoComplete="email" value={lead.email} onChange={e => setLead({ ...lead, email: e.target.value })} aria-invalid={!!errs.leadEmail} /></Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => setAsk(false)}>Cancelar</button><button className="btn accent">Descargar Excel</button></div></form></Modal>}
  </div>;
}
