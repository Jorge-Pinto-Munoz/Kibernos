import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '../../components/nav';
import { ArrowRight, Search, Compass, MessageSquareText, Users2, ShieldCheck, Handshake, Sparkles } from 'lucide-react';
import { useAppState } from '../../services/store';
import { publicIndicators } from '../../domain/metrics';

const PLACEHOLDERS = ['Necesito modernizar una plataforma bancaria.', 'Busco especialistas en Java y Spring Boot.', 'Quiero automatizar mis procesos de QA.', 'Necesito fortalecer mi equipo de datos.', 'Quiero construir un equipo de desarrollo.'];

export default function Home() {
  const s = useAppState(); const nav = useNavigate(); const [q, setQ] = useState(''); const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % PLACEHOLDERS.length), 3200); return () => clearInterval(t); }, []);
  const ind = publicIndicators(s);
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(q.trim() ? `/concierge?q=${encodeURIComponent(q.trim())}` : '/explorar'); };
  const stats: [string, number | null, string][] = [['Profesionales participantes', ind.professionals, 'con perfil autorizado'], ['Capacidades tecnológicas', ind.capabilities, 'tecnologías y especialidades'], ['Familias de especialización', ind.families, 'del ecosistema'], ['Industrias con experiencia', ind.industries, 'con al menos 3 perfiles'], ['Oportunidades conectadas', ind.opportunities, 'abiertas o en curso']];
  return <>
    <div className="hero-wrap"><section className="container hero stack" style={{ '--gap': '24px' } as React.CSSProperties}>
      <div className="eyebrow">Kibernum · Talent & Opportunity Platform</div>
      <h1 className="display">El talento<br />sigue avanzando.</h1>
      <p className="lead">Conectamos experiencia tecnológica con los próximos grandes desafíos de tu organización.</p>
      <form onSubmit={go} className="stack" style={{ '--gap': '10px' } as React.CSSProperties} role="search">
        <label htmlFor="hero-q" className="label">¿Qué quieres construir hoy?</label>
        <div className="searchbar"><Search size={20} aria-hidden style={{ alignSelf: 'center', marginLeft: 8, color: 'var(--ink-3)' }} /><input id="hero-q" value={q} onChange={e => setQ(e.target.value)} placeholder={PLACEHOLDERS[i]} autoComplete="off" /><button className="btn primary" type="submit">Descubrir <ArrowRight size={16} /></button></div>
        <div className="row" style={{ gap: 8 }}><span className="small muted">Prueba con:</span>{['Java, Spring Boot y Oracle', 'automatizar QA', 'equipo de datos'].map(x => <button key={x} type="button" className="chip" onClick={() => nav(`/concierge?q=${encodeURIComponent(x)}`)}>{x}</button>)}</div>
      </form>
    </section></div>

    <section className="container section" aria-labelledby="doors"><h2 id="doors" className="sr-only">Tres puertas de acceso</h2>
      <div className="grid c3 doors">
        <Link to="/capacidades" className="card hover door"><span className="num">01</span><Compass size={22} aria-hidden /><h3 className="h3">Explorar capacidades</h3><p className="muted">Para organizaciones que conocen las tecnologías o especialidades que necesitan.</p><span className="go">Explorar <ArrowRight size={16} /></span></Link>
        <Link to="/concierge" className="card hover door"><span className="num">02</span><MessageSquareText size={22} aria-hidden /><h3 className="h3">Cuéntanos tu desafío</h3><p className="muted">Para organizaciones que conocen su problema de negocio y necesitan orientación para identificar las capacidades adecuadas.</p><span className="go">Conversar con el Concierge <ArrowRight size={16} /></span></Link>
        <Link to="/equipo" className="card hover door"><span className="num">03</span><Users2 size={22} aria-hidden /><h3 className="h3">Construye tu equipo</h3><p className="muted">Para organizaciones que necesitan un conjunto complementario de especialistas.</p><span className="go">Configurar un squad <ArrowRight size={16} /></span></Link>
      </div>
    </section>

    <section className="container section" aria-labelledby="ind" style={{ paddingTop: 0 }}>
      <div className="row between" style={{ marginBottom: 8 }}><h2 id="ind" className="eyebrow">El ecosistema hoy</h2><span className="tiny muted">Datos agregados de perfiles autorizados · demostración</span></div>
      <div className="grid c4" style={{ '--gap': '28px' } as React.CSSProperties}>
        {stats.slice(0, 4).map(([l, n, d]) => <div className="stat" key={l}><div className="n">{n ?? '—'}</div><div className="l"><b style={{ color: 'var(--ink)', fontWeight: 600 }}>{l}</b><br />{n === null ? 'Se publica al superar el mínimo de privacidad' : d}</div></div>)}
      </div>
      <div className="stat" style={{ marginTop: 28 }}><div className="n">{ind.opportunities}</div><div className="l"><b style={{ color: 'var(--ink)', fontWeight: 600 }}>Oportunidades conectadas</b> · abiertas o en curso. No publicamos cifras que permitan identificar a una persona.</div></div>
    </section>

    <section className="container section" style={{ paddingTop: 0 }}>
      <div className="card soft" style={{ padding: 'clamp(24px,4vw,44px)' }}>
        <div className="grid c3" style={{ '--gap': '28px' } as React.CSSProperties}>
          <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><Handshake size={22} aria-hidden style={{ color: 'var(--accent)' }} /><h3 className="h3">Conexiones humanas reales</h3><p className="muted">Cada contacto lo valida Talent Acquisition y requiere el interés de ambas partes.</p></div>
          <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><ShieldCheck size={22} aria-hidden style={{ color: 'var(--accent)' }} /><h3 className="h3">Información autorizada</h3><p className="muted">Cada profesional decide qué se muestra. Distinguimos lo autodeclarado de lo validado.</p></div>
          <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><Sparkles size={22} aria-hidden style={{ color: 'var(--accent)' }} /><h3 className="h3">Recomendaciones explicables</h3><p className="muted">Mostramos por qué existe una coincidencia, qué falta validar y qué no tenemos información de verificar.</p></div>
        </div>
      </div>
      <p className="center" style={{ marginTop: 28, textAlign: 'center' }}><Link className="btn lg primary" to="/explorar">Explorar talento <ArrowRight size={18} /></Link></p>
    </section>
  </>;
}
