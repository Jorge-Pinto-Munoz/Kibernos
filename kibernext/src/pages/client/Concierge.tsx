import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from '../../components/nav';
import { Check, HelpCircle, X as XIcon, Sparkles, BookmarkPlus } from 'lucide-react';
import { concierge, createCollection, addToCollection, ValidationError } from '../../services/api';
import { useAppState } from '../../services/store';
import { Avatar, MatchBadge, roleTitle } from '../../components/TalentCard';
import { RequestModal } from '../../components/RequestModal';
import { PageHead, DemoTag, Empty, attempt, toast } from '../../components/ui';
import type { ConciergeResult } from '../../domain/concierge';

const EXAMPLES = ['Necesito modernizar una plataforma bancaria desarrollada en Java y Oracle, incorporar microservicios y automatizar pruebas.', 'Quiero automatizar mis procesos de QA con pruebas de API.', 'Necesito fortalecer mi equipo de datos con Python, SQL y Spark.'];

export default function Concierge() {
  const s = useAppState(); const [sp] = useSearchParams(); const [text, setText] = useState(sp.get('q') ?? ''); const [res, setRes] = useState<ConciergeResult | null>(null); const [busy, setBusy] = useState(false); const [req, setReq] = useState(false);
  const run = (t: string) => { if (t.trim().length < 6) { toast('Cuéntanos un poco más sobre tu desafío (mínimo 6 caracteres).', 'err'); return; } setBusy(true); setTimeout(() => { const r = attempt(() => concierge(t)); if (r.ok) setRes(r.value); setBusy(false); }, 450); };
  useEffect(() => { if (sp.get('q')) run(sp.get('q')!); /* eslint-disable-next-line */ }, []);
  const refine = (w: string) => { const t = `${text.trim()} ${w}`.trim(); setText(t); run(t); };
  const topTalents = useMemo(() => res ? [...new Map(res.groups.flatMap(g => g.matches.slice(0, 2)).map(m => [m.talent.id, m.talent])).values()] : [], [res]);
  const saveAll = () => {
    if (!topTalents.length) return;
    const r = attempt(() => { const c = createCollection(`Concierge: ${text.slice(0, 40)}`, text); topTalents.forEach(t => addToCollection(c.id, t.id)); return c; }, 'Recomendaciones guardadas en «Mis selecciones»');
    void r;
  };
  void s; void ValidationError;
  return <div className="container section stack" style={{ '--gap': '24px' } as React.CSSProperties}>
    <PageHead eyebrow="AI Talent Concierge" title="Cuéntanos tu desafío" actions={<DemoTag>Demostración · motor por reglas, sin IA</DemoTag>}>Describe lo que necesitas con tus palabras. Interpretamos el desafío, identificamos capacidades complementarias y te mostramos por qué existe cada coincidencia.</PageHead>
    <form className="card stack" onSubmit={e => { e.preventDefault(); run(text); }} style={{ '--gap': '12px' } as React.CSSProperties}>
      <label htmlFor="cq" className="label">¿Cuál es tu desafío?</label>
      <textarea id="cq" className="textarea" value={text} onChange={e => setText(e.target.value)} placeholder="Ej.: Necesito modernizar una plataforma bancaria desarrollada en Java y Oracle, incorporar microservicios y automatizar pruebas." />
      <div className="row between"><div className="row" style={{ gap: 6 }}>{EXAMPLES.map((x, i) => <button type="button" className="chip" key={i} onClick={() => { setText(x); run(x); }}>Ejemplo {i + 1}</button>)}</div><button className="btn primary" disabled={busy}><Sparkles size={15} />{busy ? 'Interpretando…' : 'Interpretar desafío'}</button></div>
    </form>
    <div className="alert lilac small">Esta es una <b>demostración por reglas y palabras clave</b>. No usa inteligencia artificial ni envía datos a servicios externos. La arquitectura está preparada para incorporar un proveedor de IA autorizado; toda recomendación seguirá siendo explicable y validada por Talent Acquisition. Una coincidencia no es garantía de idoneidad.</div>

    {busy && <div aria-busy="true"><div className="skeleton" style={{ height: 120, marginBottom: 12 }} /><div className="skeleton" style={{ height: 220 }} /></div>}
    {!busy && res && <div className="stack fade-in" style={{ '--gap': '24px' } as React.CSSProperties}>
      <section className="card soft stack" aria-label="Interpretación" style={{ '--gap': '10px' } as React.CSSProperties}>
        <h2 className="h3">Cómo entendimos tu desafío</h2><p>{res.summary}</p>
        <div className="row" style={{ gap: 6 }}>{res.parsed.techs.map(t => <span className="tag green" key={t}>{t}</span>)}{res.parsed.industries.map(t => <span className="tag lilac" key={t}>{t}</span>)}{res.parsed.seniority.map(t => <span className="tag info" key={t}>{t}</span>)}{res.parsed.modality && <span className="tag">{res.parsed.modality}</span>}</div>
        {res.questions.length > 0 && <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><b className="small">Para afinar la búsqueda, ¿puedes contarnos…?</b>
          <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>{res.questions.map(q => <li key={q}>{q}</li>)}</ul>
          <div className="row" style={{ gap: 6 }}>{!res.parsed.seniority.length && ['Senior', 'Lead', 'Semi Senior'].map(x => <button className="chip" key={x} onClick={() => refine(x)}>{x}</button>)}{!res.parsed.modality && ['remoto', 'híbrido', 'presencial'].map(x => <button className="chip" key={x} onClick={() => refine(x)}>{x}</button>)}</div></div>}
      </section>

      {res.groups.length === 0 ? <Empty title="Aún no identificamos capacidades específicas" action={<Link className="btn" to="/capacidades">Explorar el mapa de capacidades</Link>}>Menciona tecnologías (Java, Python, AWS…), tipos de trabajo (pruebas automatizadas, datos, seguridad) o el problema que quieres resolver.</Empty> : <>
        <div className="row between"><h2 className="h2">Capacidades complementarias</h2><div className="row"><button className="btn" onClick={saveAll}><BookmarkPlus size={15} />Guardar recomendaciones</button><button className="btn accent" onClick={() => setReq(true)}>Solicitar conversación con Talent Acquisition</button></div></div>
        {res.groups.map(g => <section key={g.group.id} className="stack" style={{ '--gap': '12px' } as React.CSSProperties} aria-label={g.group.title}>
          <div><h3 className="h3">{g.group.title}</h3><div className="row" style={{ gap: 6, marginTop: 6 }}>{g.requirements.mandatory.map(t => <span key={t} className={`tag ${g.uncovered.includes(t) ? 'warn' : 'green'}`}>{t}</span>)}</div></div>
          {g.matches.length === 0 ? <div className="card soft small">No encontramos perfiles autorizados con estas capacidades registradas. Esto no implica que no exista talento: Talent Acquisition puede explorarlo con las personas del programa.</div> :
            <div className="grid auto">{g.matches.map(({ talent: t, match: m }) => <article className="card stack" style={{ '--gap': '10px' } as React.CSSProperties} key={t.id}>
              <div className="row between"><div className="row"><Avatar t={t} /><div><b>{roleTitle(t)}</b><div className="small muted">{t.displayName} · {t.years} años</div></div></div></div>
              <MatchBadge m={m} /><p className="small">{m.explanation}</p>
              <div>{m.results.filter(r => ['obligatoria', 'seniority', 'modalidad', 'disponibilidad'].includes(r.kind)).map(r => <div className="match-line" key={r.label}><span aria-hidden>{r.status === 'met' ? <Check size={15} className="ok-i" /> : r.status === 'unmet' ? <XIcon size={15} className="no-i" /> : <HelpCircle size={15} className="unk-i" />}</span><span><b>{r.label}</b> <span className="muted">{r.status === 'met' ? 'cumple' : r.status === 'unmet' ? 'no cumple' : 'sin información'} — {r.detail}</span></span></div>)}</div>
              {m.pending.length > 0 && <div className="small"><b>Pendiente de validar:</b> {m.pending.join(' · ')}</div>}
              <div className="row"><Link className="btn sm primary" to={`/talento/${t.id}`}>Conocer trayectoria</Link></div>
            </article>)}</div>}
        </section>)}
        {res.gaps.length > 0 && <section className="card flat stack" style={{ '--gap': '6px' } as React.CSSProperties}><h3 className="h3">Brechas o requisitos sin cobertura</h3>{res.gaps.map(g => <p className="small" key={g}>• {g}</p>)}</section>}
      </>}
    </div>}
    {req && <RequestModal kind="concierge" talents={topTalents} techs={res?.parsed.techs ?? []} title={text.slice(0, 60)} challenge={text} onClose={() => setReq(false)} />}
  </div>;
}
