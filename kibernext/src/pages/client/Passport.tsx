import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Link } from '../../components/nav';
import { ArrowLeft, Bookmark, BookmarkCheck, FileText, Play, ShieldCheck, Lock } from 'lucide-react';
import { getTalent } from '../../services/api';
import { useVisitor, toggleShortlist } from '../../services/visitor';
import { DownloadPanel } from '../../components/DownloadPanel';
import { SelectButton } from '../../components/TalentCard';
import { useAppState } from '../../services/store';
import { Avatar, roleTitle } from '../../components/TalentCard';
import { ContactModal } from '../../components/ContactModal';
import { ScheduleModal } from '../../components/ScheduleModal';
import { LevelBar, Empty, attempt, toast, Modal } from '../../components/ui';
import { EVIDENCE_LABEL } from '../../domain/types';

export default function Passport() {
  const { id } = useParams(); const s = useAppState(); const [talk, setTalk] = useState(false); const [sched, setSched] = useState(false); const vis = useVisitor(); const nav = useNavigate();
  const t = useMemo(() => (id ? getTalent(id) : undefined), [id]); // eslint-disable-line
  if (!t) return <div className="container section"><Empty title="Este perfil no está disponible" action={<Link className="btn primary" to="/explorar">Volver al explorador</Link>}>El perfil puede haber cambiado de estado o retirado su autorización de visibilidad.</Empty></div>;
  const saved = vis.shortlist.includes(t.id); void s.collections;
  const principal = t.skills.filter(x => x.kind === 'principal'); const secondary = t.skills.filter(x => x.kind === 'secundaria');
  const SkillRow = ({ x, sec }: { x: typeof t.skills[number]; sec?: boolean }) => <div className="dna-row"><div><b>{x.tech}</b></div><div><LevelBar level={x.level} secondary={sec} /><div className="tiny muted" style={{ marginTop: 4 }}>{x.level}{x.years ? ` · ~${x.years} años` : ''}{x.lastUsed ? ` · último uso ${x.lastUsed}` : ''}</div></div><div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>{x.evidence.map(e => <span key={e} className={`tag ${e === 'self' ? '' : 'green'}`} title={EVIDENCE_LABEL[e]}>{e === 'self' ? 'Autodeclarado' : e === 'ta' ? 'Validado TA' : e === 'project' ? 'Proyectos' : 'Certificación'}</span>)}</div></div>;
  return <div className="container section">
    <Link to="/explorar" className="btn sm ghost" style={{ marginBottom: 16 }}><ArrowLeft size={14} />Volver a los perfiles</Link>
    <div className="passport-grid">
      <article aria-label={`Talent Passport de ${t.displayName}`}>
        <header className="stack" style={{ '--gap': '14px', paddingBottom: 28 } as React.CSSProperties}>
          <div className="row" style={{ gap: 18 }}><Avatar t={t} size="lg" /><div><div className="eyebrow">Talent Passport · Mi identidad profesional</div><h1 className="h1">{roleTitle(t)}</h1><div className="muted"><b>{t.displayName}</b> · {t.years} años de experiencia · {t.location}</div></div></div>
          {t.summary && <p className="lead">{t.summary}</p>}
          <div className="row" style={{ gap: 6 }}>{t.industries.map(i => <span className="tag lilac" key={i}>{i}</span>)}{t.modalities.map(m => <span className="tag" key={m}>{m}</span>)}{t.availability && <span className="tag green">Disponibilidad: {t.availability}</span>}</div>
          <div className="btns cols until-lg"><button className="btn primary" onClick={() => setSched(true)}>Agendar entrevista</button><SelectButton selected={saved} label={t.displayName} onClick={() => { const r = toggleShortlist(t.id); toast(r.full ? 'Tu selección está completa (máx. 12).' : r.added ? 'Perfil seleccionado' : 'Perfil quitado de tu selección', r.full ? 'err' : 'ok'); }} /><button className="btn" onClick={() => document.getElementById('descargar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Descargar información</button></div>
          <div className="alert info small"><ShieldCheck size={16} aria-hidden style={{ flex: 'none', marginTop: 2 }} /><div>Esta persona autorizó la información que ves. Los niveles se basan en experiencia y evaluación, y distinguimos lo <b>autodeclarado</b> de lo <b>validado</b>. Datos sintéticos de demostración.</div></div>
        </header>

        <section className="psec"><h2>Mi ADN tecnológico</h2>
          <div className="small muted" style={{ marginBottom: 10 }}>Principales</div>{principal.map(x => <SkillRow key={x.tech} x={x} />)}
          {secondary.length > 0 && <><div className="small muted" style={{ margin: '14px 0 4px' }}>Secundarias</div>{secondary.map(x => <SkillRow key={x.tech} x={x} sec />)}</>}
          <div className="row small muted" style={{ marginTop: 12, gap: 14 }}><span>Niveles:</span>{['Experiencia inicial', 'Experiencia práctica', 'Dominio avanzado', 'Experiencia experta'].map((l, i) => <span key={l}>{i + 1} · {l}</span>)}</div>
        </section>

        <section className="psec"><h2>Mi trayectoria</h2>
          {t.experience.length ? <div className="timeline">{t.experience.map((e, i) => <div className={`tl-item${i ? ' past' : ''}`} key={i}><div className="small muted">{e.period} · {e.industry}</div><b>{e.role}</b><div className="small muted">{e.summary}</div></div>)}</div> : <p className="muted">La persona aún no completó su trayectoria.</p>}
          <p className="tiny muted">Los nombres de clientes anteriores se mantienen confidenciales.</p>
        </section>

        <section className="psec"><h2>Lo que puedo aportar</h2>
          {t.summary ? <p>{t.summary}</p> : <p className="muted">Sin información todavía.</p>}
        </section>

        <section className="psec"><h2>Proyectos relevantes</h2>
          {t.projects.length ? t.projects.map(p => <details className="proj" key={p.id}><summary><span>{p.title}</span><span className="tag">{p.industry} · {p.period}</span></summary><div className="pb">
            <div><b className="small">Contexto</b><p className="small">{p.context}</p></div><div><b className="small">Desafío</b><p className="small">{p.challenge}</p></div><div><b className="small">Participación profesional</b><p className="small">{p.participation}</p></div>
            <div className="row" style={{ gap: 6 }}>{p.techs.map(x => <span className="tag" key={x}>{x}</span>)}</div>
            <div><b className="small">Resultados verificables</b>{p.results.map((r, i) => <p className="small" key={i}>{r.text} {r.verified ? <span className="tag green">Verificado</span> : <span className="tag warn">Por verificar</span>}</p>)}</div>
          </div></details>) : <p className="muted">No hay proyectos autorizados para mostrar.</p>}
        </section>

        <section className="psec"><h2>Mi siguiente desafío</h2>
          {t.nextChallenge ? <p>{t.nextChallenge}</p> : <p className="muted">Sin información todavía.</p>}
          {t.aspirations.length > 0 && <div className="row" style={{ gap: 6, marginTop: 10 }}>{t.aspirations.map(a => <span className="tag lilac" key={a}>{a}</span>)}</div>}
        </section>

        <section className="psec"><h2>Mi evolución profesional</h2>
          <div className="grid c2"><div className="card flat soft"><b className="small">Capacidades actuales</b><div className="row" style={{ gap: 6, marginTop: 8 }}>{principal.map(x => <span className="tag green" key={x.tech}>{x.tech}</span>)}</div></div>
            <div className="card flat soft"><b className="small">Capacidades en formación</b>{t.inDevelopment.length ? <ul className="small" style={{ paddingLeft: 18, margin: '8px 0 0' }}>{t.inDevelopment.map(x => <li key={x.title}>{x.title} <span className="muted">· {x.capability}</span></li>)}</ul> : <p className="small muted" style={{ marginTop: 8 }}>Sin rutas informadas.</p>}</div></div>
          {t.certifications.length > 0 && <div style={{ marginTop: 12 }}><b className="small">Certificaciones</b><ul className="small" style={{ paddingLeft: 18 }}>{t.certifications.map(c => <li key={c.name}>{c.name}{c.year ? ` (${c.year})` : ''}</li>)}</ul></div>}
        </section>

        <section className="psec"><h2>Siguiente paso</h2>
          <p>Kibernum es el puente entre tu organización y las personas: validamos la oportunidad, coordinamos entrevistas y compartimos la documentación (incluido el currículum) con autorización específica de cada profesional cuando avanzamos. Por eso los perfiles no muestran nombre, foto, video ni datos de contacto.</p>
        </section>
      </article>

      <aside className="sticky-cta stack" aria-label="Acciones" style={{ '--gap': '16px' } as React.CSSProperties}>
        <div className="card stack" style={{ '--gap': '16px' } as React.CSSProperties}>
          <h2 className="h3">¿Te interesa este perfil?</h2><p className="small muted">Agenda una entrevista con dos opciones de horario, o selecciónalo para comparar y descargar su información.</p>
          <div className="btns"><button className="btn primary lg block" onClick={() => setSched(true)}>Agendar entrevista</button><SelectButton selected={saved} label={t.displayName} onClick={() => { const r = toggleShortlist(t.id); toast(r.full ? 'Tu selección está completa (máx. 12).' : r.added ? 'Perfil seleccionado' : 'Perfil quitado de tu selección', r.full ? 'err' : 'ok'); }} />
            <button className="btn block" onClick={() => { if (!saved) toggleShortlist(t.id); nav(`/comparar?ids=${[t.id, ...vis.shortlist.filter(x => x !== t.id)].slice(0, 4).join(',')}`); }}>Comparar con otros perfiles</button>
            <button className="btn block" onClick={() => setTalk(true)}>Contactar a Kibernum</button></div>
        </div>
        <DownloadPanel talents={[t]} single />
      </aside>
    </div>
    {talk && <ContactModal onClose={() => setTalk(false)} />}
    {sched && <ScheduleModal preselect={[t.id]} onClose={() => setSched(false)} />}
  </div>;
}
