import { useState } from 'react';
import { Link } from '../../components/nav';
import { Heart, MessageCircle, Eye } from 'lucide-react';
import { useAppState } from '../../services/store';
import { myOpportunities, myProfile, respondInterest, contactTeam } from '../../services/api';
import { attempt, Field, Modal, fmtDate, Empty } from '../../components/ui';
import type { Stage } from '../../domain/types';

const STATUS_TXT: Partial<Record<Stage, string>> = {
  'Pendiente de interés profesional': 'Esperamos tu respuesta', 'Profesional interesado': 'Preparando la presentación', 'Presentado al cliente': 'Presentado a la organización', 'Entrevista agendada': 'Entrevista agendada',
  'Entrevista realizada': 'Entrevista realizada', 'Feedback pendiente': 'Esperando comentarios', 'Oferta': 'Hay una oferta en conversación', 'Reubicación confirmada': 'Nueva asignación confirmada', 'Asignación iniciada': 'Asignación iniciada', 'Cerrada sin reubicación': 'Proceso cerrado',
};

export default function ProHome() {
  const s = useAppState(); const p = myProfile(); void s.applications; const opps = myOpportunities(); const [msg, setMsg] = useState(false); const [text, setText] = useState(''); const [terr, setTerr] = useState('');
  const pending = opps.filter(o => o.app.stage === 'Pendiente de interés profesional'); const others = opps.filter(o => o.app.stage !== 'Pendiente de interés profesional');
  const completeness = [p.summary, p.nextChallenge, p.aspirations.length, p.skills.some(x => x.status === 'validado'), p.consent.version > 0].filter(Boolean).length;
  const respond = (id: string, yes: boolean) => attempt(() => respondInterest(id, yes), yes ? '¡Gracias! Talent Acquisition continuará el proceso contigo.' : 'Gracias por avisarnos. Seguiremos buscando oportunidades alineadas contigo.');
  return <div className="container section stack" style={{ '--gap': '32px' } as React.CSSProperties}>
    <header className="stack" style={{ '--gap': '10px' } as React.CSSProperties}><div className="eyebrow">My Next Challenge</div><h1 className="display" style={{ fontSize: 'clamp(30px,5vw,52px)' }}>Hola, {p.name.split(' ')[0]}. Tu próximo desafío se construye contigo.</h1><p className="lead">Kibernum está moviendo su red de organizaciones para encontrar oportunidades que valoren tu experiencia. Tú decides qué información se comparte y a qué oportunidades quieres responder.</p>
      <div className="alert lilac small">Portal con datos sintéticos. Aquí no verás rankings, comparaciones con otras personas ni métricas de descarte.</div></header>

    <section aria-labelledby="op" className="stack"><h2 id="op" className="h2">Oportunidades para ti</h2>
      {pending.length === 0 && others.length === 0 ? <Empty title="Aún no hay oportunidades comunicadas">Cuando Talent Acquisition valide una oportunidad compatible contigo, aparecerá aquí para que decidas si quieres conocerla.</Empty> : null}
      {pending.map(({ app, opp, company }) => <article key={app.id} className="card stack" style={{ '--gap': '10px', borderColor: 'var(--accent)' } as React.CSSProperties}>
        <div className="row between"><div><span className="tag green">Nueva oportunidad</span><h3 className="h3" style={{ marginTop: 6 }}>{opp.title}</h3><div className="small muted">Organización del sector {company.sector.toLowerCase()} · el nombre se revela si decides continuar</div></div><span className="small muted">{fmtDate(app.updatedAt)}</span></div>
        <p>{opp.challenge}</p>
        <div className="row" style={{ gap: 6 }}>{opp.requirements.mandatory.concat(opp.requirements.desirable).map(t => <span className="tag" key={t}>{t}</span>)}{opp.requirements.modality && <span className="tag lilac">{opp.requirements.modality}</span>}<span className="tag">{opp.location}</span></div>
        {opp.growth && <p className="small muted"><b>Posibilidades de desarrollo:</b> {opp.growth}</p>}{opp.conditions && <p className="small muted"><b>Condiciones:</b> {opp.conditions}</p>}
        <div className="row"><button className="btn accent" onClick={() => respond(app.id, true)}><Heart size={15} />Me interesa conocerla</button><button className="btn" onClick={() => respond(app.id, false)}>Por ahora prefiero no continuar</button></div>
        <p className="tiny muted">Tu respuesta no afecta tu participación en otras oportunidades. Nadie verá tu decisión salvo tu equipo de acompañamiento.</p>
      </article>)}
    </section>

    {others.length > 0 && <section aria-labelledby="pr" className="stack"><h2 id="pr" className="h2">Estado de mis procesos</h2>
      <div className="grid auto">{others.map(({ app, opp, company }) => <article key={app.id} className="card stack" style={{ '--gap': '6px' } as React.CSSProperties}><div className="small muted">{company.name}</div><b>{opp.title}</b><span className={`tag ${app.stage === 'Cerrada sin reubicación' ? '' : 'green'}`} style={{ alignSelf: 'flex-start' }}>{STATUS_TXT[app.stage] ?? app.stage}</span>{app.nextAction && <div className="small muted">Siguiente paso: {app.nextAction}</div>}{app.stage === 'Cerrada sin reubicación' && <div className="small muted">Cada proceso aporta aprendizajes; seguimos buscando contigo.</div>}</article>)}</div></section>}

    <section className="grid c3" aria-label="Accesos rápidos">
      <Link className="card hover stack" to="/profesional/perfil" style={{ '--gap': '6px' } as React.CSSProperties}><Eye size={20} aria-hidden /><b>Mi perfil y preferencias</b><span className="small muted">Revisa tu información, declara capacidades y cuéntanos qué desafío quieres.</span><div className="progress" aria-label={`Perfil completo ${completeness} de 5`}><i style={{ width: `${completeness * 20}%` }} /></div></Link>
      <Link className="card hover stack" to="/profesional/privacidad" style={{ '--gap': '6px' } as React.CSSProperties}><Heart size={20} aria-hidden /><b>Privacidad y consentimiento</b><span className="small muted">Tú decides qué se muestra y a quién. Puedes cambiarlo cuando quieras.</span><span className="tag" style={{ alignSelf: 'flex-start' }}>{p.consent.publish ? 'Perfil visible para clientes autorizados' : 'Perfil no visible'}</span></Link>
      <button className="card hover stack" onClick={() => setMsg(true)} style={{ '--gap': '6px', textAlign: 'left', cursor: 'pointer' } as React.CSSProperties}><MessageCircle size={20} aria-hidden /><b>Hablar con Talent Acquisition o Delivery</b><span className="small muted">Estamos para acompañarte. Escríbenos tus dudas o ideas.</span></button>
    </section>
    {msg && <Modal title="Contactar a tu equipo de acompañamiento" onClose={() => setMsg(false)}><form className="stack" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => contactTeam(text), 'Mensaje enviado. Te responderemos pronto.'); if (r.ok) { setMsg(false); setText(''); setTerr(''); } else setTerr(r.errors.text ?? ''); }}><Field id="cm" label="Tu mensaje" error={terr}><textarea id="cm" className="textarea" value={text} onChange={e => setText(e.target.value)} aria-invalid={!!terr} /></Field><div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => setMsg(false)}>Cancelar</button><button className="btn primary">Enviar</button></div></form></Modal>}
  </div>;
}
