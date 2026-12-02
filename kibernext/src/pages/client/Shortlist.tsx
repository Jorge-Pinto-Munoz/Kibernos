import { useMemo, useState } from 'react';
import { Link } from '../../components/nav';
import { Trash2, GitCompareArrows, MessageCircle, CalendarCheck } from 'lucide-react';
import { DownloadPanel } from '../../components/DownloadPanel';
import { listTalent } from '../../services/api';
import { useAppState } from '../../services/store';
import { useVisitor, removeFromShortlist, clearShortlist, setMonths, SHORTLIST_MAX } from '../../services/visitor';
import { summarizePlan } from '../../domain/commercial';
import { Avatar, roleTitle } from '../../components/TalentCard';
import { ContactModal } from '../../components/ContactModal';
import { ScheduleModal } from '../../components/ScheduleModal';
import { PageHead, Empty } from '../../components/ui';

export default function Shortlist() {
  const s = useAppState(); const vis = useVisitor(); const pool = useMemo(() => listTalent(), [s.professionals]); const byId = new Map(pool.map(t => [t.id, t]));
  const list = vis.shortlist.map(id => byId.get(id)).filter((x): x is NonNullable<typeof x> => !!x); const plan = s.settings.plan; const ps = summarizePlan(plan, vis.months, list.length);
  const [talk, setTalk] = useState(false); const [sched, setSched] = useState(false);
  return <div className="container section stack" style={{ '--gap': '22px' } as React.CSSProperties}>
    <PageHead eyebrow="Mi selección" title={list.length ? `Mi selección de talento · ${list.length}` : 'Tu selección de talento está vacía'} actions={list.length > 0 ? <button className="btn sm ghost no-print" onClick={clearShortlist}>Vaciar</button> : undefined}>Se guarda en este dispositivo; no necesitas cuenta ni dejar datos. Compara, descarga la información o compártela con tu equipo.</PageHead>
    {list.length === 0 ? <Empty title="Aún no has agregado perfiles" action={<Link className="btn primary" to="/explorar">Explorar perfiles</Link>}>Usa «Seleccionar» en cualquier perfil (hasta {SHORTLIST_MAX}).</Empty> : <>
      <div className="btns cols no-print"><button className="btn primary" onClick={() => setSched(true)}><CalendarCheck />Agendar entrevista</button><Link className="btn" to="/comparar"><GitCompareArrows />Comparar perfiles</Link><button className="btn" onClick={() => setTalk(true)}><MessageCircle />Contactar a Kibernum</button></div>
      <div className="grid auto" style={{ '--gap': '12px' } as React.CSSProperties}>{list.map(t => <article className="card stack" style={{ '--gap': '8px' } as React.CSSProperties} key={t.id}>
        <div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><Avatar t={t} /><div style={{ minWidth: 0 }}><Link className="tlink" to={`/talento/${t.id}`}><b>{roleTitle(t)}</b></Link><div className="small muted">{t.displayName} · {t.years} años · {t.availability ?? 'disponibilidad a consultar'}</div></div></div><button className="btn sm ghost no-print" onClick={() => removeFromShortlist(t.id)} aria-label={`Quitar ${t.displayName}`}><Trash2 size={15} /></button></div>
        <div className="row" style={{ gap: 6 }}>{t.skills.filter(x => x.kind === 'principal').slice(0, 5).map(x => <span className="tag" key={x.tech}>{x.tech}</span>)}</div>
        <p className="small muted">{t.summary}</p></article>)}</div>
      <div className="no-print"><DownloadPanel talents={list} /></div>
      <section className="card stack" style={{ '--gap': '10px' } as React.CSSProperties} aria-labelledby="pl"><h2 id="pl" className="h3">Condiciones de lanzamiento</h2><p className="small">Con <b>{list.length} talento{list.length > 1 ? 's' : ''}</b> tu descuento del primer mes es de <b>{ps.firstMonthPct}%</b>{ps.firstMonthPct < plan.maxPct ? <> · suma más talentos para llegar hasta {plan.maxPct}%.</> : <> (el máximo).</>}</p>
        <div className="field no-print"><label htmlFor="mm">Duración que consideras: <b>{vis.months} meses</b></label><input id="mm" type="range" min={3} max={12} value={vis.months} onChange={e => setMonths(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--ink)', height: 32 }} /></div>
        <div className="row" style={{ gap: 8 }}>{ps.schedule.slice(0, 6).map(m => <span className={`tag ${m.pct ? 'green' : ''}`} key={m.month}>Mes {m.month}: {m.pct ? `${m.pct}% dto.` : 'tarifa acordada'}</span>)}{ps.months > 6 && <span className="tag">… luego tarifa acordada</span>}</div>
        <p>{ps.meetsMin ? <>Descuento promedio en {ps.months} meses: <b>{ps.avgPct}%</b> (equivale a {ps.freeEquivalent} mes(es) sin costo).</> : <>Las condiciones aplican desde {plan.minMonths} meses de permanencia.</>}</p><p className="tiny muted">Referencial, sobre la tarifa que acuerde el equipo Comercial. {plan.note}</p></section>
      <p className="tiny muted">Los perfiles se identifican solo con un código y muestran lo que su titular autorizó. Kibernum coordina la presentación y comparte la documentación con autorización específica de cada profesional.</p></>}
    {talk && <ContactModal onClose={() => setTalk(false)} />}
    {sched && <ScheduleModal onClose={() => setSched(false)} />}
  </div>;
}
