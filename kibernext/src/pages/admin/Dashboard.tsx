import { useMemo, useState } from 'react';
import { Link } from '../../components/nav';
import { useAppState } from '../../services/store';
import { computeMetrics } from '../../domain/metrics';
import { computeAlerts } from '../../services/api';
import { can } from '../../domain/permissions';
import { PageHead, Modal, Empty, ago, DemoTag } from '../../components/ui';
import { STAGES } from '../../domain/types';

type Drill = { title: string; note?: string; pros?: string[]; opps?: string[] } | null;
function Kpi({ label, value, note, onClick, north }: { label: string; value: React.ReactNode; note?: string; onClick?: () => void; north?: boolean }) {
  const body = <><div className="l">{label}</div><div className="n">{value}</div>{note && <div className="note">{note}</div>}</>;
  return onClick ? <button className={`card kpi hover${north ? ' north' : ''}`} style={{ textAlign: 'left', cursor: 'pointer' }} onClick={onClick} aria-label={`${label}: ${value}. Ver respaldo`}>{body}</button> : <div className={`card kpi${north ? ' north' : ''}`}>{body}</div>;
}
const pctTxt = (v: number | null) => (v === null ? '—' : `${v}%`);

export default function Dashboard() {
  const s = useAppState(); const m = useMemo(() => computeMetrics(s), [s]); const alerts = useMemo(() => computeAlerts(s), [s]); const [drill, setDrill] = useState<Drill>(null);
  const role = s.session!.role; const named = can(role, 'dashboard.drill');
  const proLabel = (id: string) => { const p = s.professionals.find(x => x.id === id)!; return named ? `${p.code} · ${p.name} · ${p.specialty} (${p.status})` : `${p.code} · ${p.specialty}`; };
  const ids = (f: (p: typeof s.professionals[number]) => boolean) => s.professionals.filter(f).map(p => p.id);
  const maxF = Math.max(1, ...m.funnel.map(f => f.ids.length)); const maxStage = Math.max(1, ...Object.values(m.oppsByStage));
  const started = s.applications.filter(a => a.stage === 'Asignación iniciada');
  return <div className="stack" style={{ '--gap': '28px' } as React.CSSProperties}>
    <PageHead eyebrow="Dashboard ejecutivo" title="Reubicación de talento" actions={<DemoTag>Datos sintéticos</DemoTag>}>La métrica principal es la cantidad de profesionales efectivamente reubicados: una asignación o incorporación confirmada que ya inició. Ofertas, confirmaciones y actividad comercial se miden por separado.</PageHead>

    <section aria-labelledby="ns" className="stack"><h2 id="ns" className="eyebrow">North Star · personas únicas</h2>
      <div className="grid c4">
        <Kpi north label="Profesionales reubicados" value={m.relocated} note="Asignación iniciada realmente" onClick={() => setDrill({ title: 'Profesionales reubicados', pros: m.funnel[7].ids, note: 'Personas con asignación iniciada.' })} />
        <Kpi label="Tasa de reubicación" value={`${m.relocationRate}%`} note={`${m.relocated} de ${m.program} en el programa`} />
        <Kpi label="Con oferta (sin iniciar)" value={m.withOffer} note="Oferta registrada alguna vez" onClick={() => setDrill({ title: 'Profesionales con oferta', pros: m.funnel[6].ids })} />
        <Kpi label="Reubicación confirmada" value={m.confirmed} note="Confirmada, aún no necesariamente iniciada" onClick={() => setDrill({ title: 'Reubicación confirmada o posterior', pros: ids(p => s.applications.some(a => a.professionalId === p.id && a.history.some(h => h.stage === 'Reubicación confirmada'))) })} />
      </div></section>

    <section aria-labelledby="fn" className="card stack" style={{ '--gap': '8px' } as React.CSSProperties}><div className="row between"><h2 id="fn" className="h3">Embudo de reubicación (personas únicas)</h2><span className="small muted">Haz clic en una etapa para ver su respaldo</span></div>
      {m.funnel.map((f, i) => <div role="button" tabIndex={0} className="bar-h" key={f.key} style={{ cursor: 'pointer', gridTemplateColumns: '150px 1fr 56px' }} onClick={() => setDrill({ title: `Embudo · ${f.label}`, pros: f.ids, note: 'Personas únicas; una persona con varias oportunidades se cuenta una sola vez.' })} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDrill({ title: `Embudo · ${f.label}`, pros: f.ids, note: 'Personas únicas; una persona con varias oportunidades se cuenta una sola vez.' }); } }} aria-label={`${f.label}: ${f.ids.length} personas. Ver respaldo`}>
        <span>{i + 1}. {f.label}</span><span className="trk"><span className="fill" style={{ display: 'block', width: `${(f.ids.length / maxF) * 100}%`, background: i === 7 ? 'var(--ink)' : 'var(--accent)' }} /></span><b style={{ textAlign: 'right' }}>{f.ids.length}</b></div>)}
      <div className="row small muted" style={{ gap: 18, marginTop: 8 }}><span>Presentación → entrevista: <b>{pctTxt(m.conv.presentToInterview)}</b></span><span>Entrevista → oferta: <b>{pctTxt(m.conv.interviewToOffer)}</b></span><span>Oferta → asignación iniciada: <b>{pctTxt(m.conv.offerToStart)}</b></span></div></section>

    <section aria-labelledby="pg" className="stack"><h2 id="pg" className="eyebrow">Programa · personas</h2>
      <div className="grid c4">
        <Kpi label="Profesionales en el programa" value={m.program} onClick={() => setDrill({ title: 'Profesionales en el programa', pros: ids(p => p.status !== 'Archivado') })} />
        <Kpi label="Caracterizados" value={m.characterized} onClick={() => setDrill({ title: 'Caracterizados', pros: m.funnel[0].ids })} />
        <Kpi label="Perfiles validados" value={m.validated} onClick={() => setDrill({ title: 'Validados', pros: m.funnel[1].ids })} />
        <Kpi label="Autorizados para publicación" value={m.authorized} note="Publicados con consentimiento vigente" onClick={() => setDrill({ title: 'Autorizados y visibles', pros: ids(p => p.status === 'Publicado' && p.consent.publish) })} />
        <Kpi label="Pendientes de actualización" value={m.pendingUpdate} note="Datos incompletos" onClick={() => setDrill({ title: 'Perfiles con datos incompletos', pros: ids(p => p.status !== 'Archivado' && (!p.summary || !p.nextChallenge || p.skills.some(x => x.years === undefined))) })} />
        <Kpi label="Sin actividad reciente" value={m.noRecentActivity.length} note={`> ${s.settings.staleDays} días sin acciones`} onClick={() => setDrill({ title: 'Sin actividad reciente', pros: m.noRecentActivity })} />
        <Kpi label="Con oportunidades compatibles" value={m.prosWithOpp} onClick={() => setDrill({ title: 'Con al menos una oportunidad', pros: m.funnel[3].ids })} />
        <Kpi label="Entrevistados" value={m.interviewed} onClick={() => setDrill({ title: 'Entrevistados', pros: m.funnel[5].ids })} />
      </div></section>

    <section aria-labelledby="cm" className="stack"><h2 id="cm" className="eyebrow">Comercial y oportunidades · no sumar con personas</h2>
      <div className="grid c4">
        <Kpi label="Clientes invitados" value={m.invitedClients} /><Kpi label="Clientes activos" value={m.activeClients} />
        <Kpi label="Desafíos levantados" value={m.challenges} note="Oportunidades + solicitudes pendientes" />
        <Kpi label="Oportunidades" value={m.opportunities} note={`${m.activeOpportunities} activas`} onClick={() => setDrill({ title: 'Oportunidades', opps: s.opportunities.map(o => o.id) })} />
      </div></section>

    <section className="grid c2">
      <div className="card stack" style={{ '--gap': '6px' } as React.CSSProperties}><h2 className="h3">Oportunidades por etapa (vinculaciones, no personas)</h2>
        {STAGES.map(st => <div className="bar-h" key={st} style={{ gridTemplateColumns: '190px 1fr 36px' }}><span className="small">{st}</span><span className="trk"><span className="fill" style={{ display: 'block', width: `${(m.oppsByStage[st] / maxStage) * 100}%`, background: st === 'Asignación iniciada' ? 'var(--ink)' : st === 'Cerrada sin reubicación' ? 'var(--line-strong)' : 'var(--lilac)' }} /></span><b style={{ textAlign: 'right' }}>{m.oppsByStage[st]}</b></div>)}</div>
      <div className="stack"><div className="card stack" style={{ '--gap': '6px' } as React.CSSProperties}><h2 className="h3">Tiempos y resultados</h2>
        <div className="grid c2"><Kpi label="Tiempo promedio de reubicación" value={m.avgRelocationDays === null ? '—' : `${m.avgRelocationDays} d`} note={m.avgRelocationDays === null ? 'Sin asignaciones iniciadas' : `sobre ${started.length} asignación(es)`} />
          <Kpi label="Hasta la primera oportunidad" value={m.avgFirstOppDays === null ? '—' : `${m.avgFirstOppDays} d`} />
          <Kpi label="Días sin asignación evitados" value={m.avoidedDays === null ? '—' : m.avoidedDays} note={`Estimación vs. línea base de ${s.settings.baselineGapDays} días (configurable)`} />
          <Kpi label="Margen recuperado" value="Sin datos" note="Requiere datos económicos autorizados" /></div>
        <div className="grid c2"><Kpi label="Permanencia 30 / 60 / 90 d" value="Pendiente" note={m.retention.d30} /><Kpi label="Satisfacción profesional" value="Sin datos" note="Encuesta aún no implementada" /></div></div>
        <div className="card stack" style={{ '--gap': '6px' } as React.CSSProperties}><h2 className="h3">Oportunidades por cliente</h2>{m.oppsByCompany.slice(0, 6).map(c => <div className="row between small" key={c.name}><span>{c.name}</span><b>{c.count}</b></div>)}<h2 className="h3" style={{ marginTop: 10 }}>Vinculaciones por familia</h2>{m.oppsByFamily.slice(0, 6).map(c => <div className="row between small" key={c.family}><span>{c.family}</span><b>{c.count}</b></div>)}</div></div>
    </section>

    <section className="grid c2">
      <div className="card stack" style={{ '--gap': '8px' } as React.CSSProperties}><div className="row between"><h2 className="h3">Alertas y tareas ({alerts.length})</h2><Link to="/control/radar" className="small">Ver Talent Radar</Link></div>{alerts.length === 0 ? <p className="muted small">Sin alertas.</p> : alerts.slice(0, 8).map(a => <Link to={a.link} key={a.id} className="row small" style={{ textDecoration: 'none', gap: 8 }}><span className={`tag ${a.severity === 'atención' ? 'warn' : 'info'}`}>{a.kind}</span><span>{a.text}</span></Link>)}</div>
      <div className="card stack" style={{ '--gap': '8px' } as React.CSSProperties}><h2 className="h3">Actividad reciente</h2>{s.activities.slice(0, 8).map(a => <div className="small" key={a.id}><span className="muted">{ago(a.at)} · {a.actor}</span><br />{a.text}</div>)}</div>
    </section>

    {drill && <Modal title={drill.title} onClose={() => setDrill(null)} wide><div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
      {drill.note && <p className="small muted">{drill.note}</p>}{!named && <div className="alert info small">Tu rol ve identificadores sin datos personales.</div>}
      {drill.pros && (drill.pros.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{drill.pros.map(id => <li key={id}>{can(role, 'professionals.read') && named ? <Link to="/control/profesionales" onClick={() => setDrill(null)}>{proLabel(id)}</Link> : proLabel(id)}</li>)}</ul> : <Empty title="Sin registros" />)}
      {drill.opps && <ul style={{ margin: 0, paddingLeft: 18 }}>{drill.opps.map(id => { const o = s.opportunities.find(x => x.id === id)!; return <li key={id}>{o.title} · {s.companies.find(c => c.id === o.companyId)?.name} · {o.status}</li>; })}</ul>}
    </div></Modal>}
  </div>;
}
