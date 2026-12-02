import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '../../components/nav';
import { CalendarCheck, ArrowRight, Search, ShieldCheck, Handshake, Layers, GitCompareArrows, FileSpreadsheet, MessageCircle } from 'lucide-react';
import { useAppState } from '../../services/store';
import { publicIndicators } from '../../domain/metrics';
import { exploreTalent } from '../../services/api';
import { EMPTY_FILTERS } from '../../domain/search';
import { TalentCard } from '../../components/TalentCard';
import { useVisitor, toggleShortlist } from '../../services/visitor';
import { summarizePlan } from '../../domain/commercial';
import { toast } from '../../components/ui';
import { ContactModal } from '../../components/ContactModal';
import { ScheduleModal } from '../../components/ScheduleModal';

const PLACEHOLDERS = ['Necesito modernizar una plataforma bancaria.', 'Busco especialistas en Java y Spring Boot.', 'Quiero automatizar mis procesos de QA.', 'Necesito fortalecer mi equipo de datos.', 'Quiero construir un equipo de desarrollo.'];

export default function Home() {
  const s = useAppState(); const vis = useVisitor(); const nav = useNavigate(); const [q, setQ] = useState(''); const [i, setI] = useState(0); const [fam, setFam] = useState<string>(''); const [months, setMonths] = useState(vis.months); const [talk, setTalk] = useState(false); const [sched, setSched] = useState(false);
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % PLACEHOLDERS.length), 3200); return () => clearInterval(t); }, []);
  const ind = publicIndicators(s); const plan = s.settings.plan; const ps = summarizePlan(plan, months);
  const all = useMemo(() => exploreTalent(EMPTY_FILTERS), [s.professionals]); // eslint-disable-line
  const families = useMemo(() => { const m = new Map<string, number>(); all.forEach(h => m.set(h.talent.family, (m.get(h.talent.family) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7); }, [all]);
  const preview = useMemo(() => (fam ? exploreTalent({ ...EMPTY_FILTERS, families: [fam] }) : all).slice(0, 6), [fam, all]); // eslint-disable-line
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(q.trim() ? `/concierge?q=${encodeURIComponent(q.trim())}` : '/explorar'); };
  const save = (id: string) => { const r = toggleShortlist(id); toast(r.full ? 'Tu selección está completa (máx. 12).' : r.added ? 'Perfil seleccionado' : 'Perfil quitado de tu selección', r.full ? 'err' : 'ok'); };
  const maxPct = Math.max(50, ...plan.discounts.map(d => d.pct));
  return <>
    <div className="hero-wrap"><section className="container hero stack" style={{ '--gap': '22px' } as React.CSSProperties}>
      <div className="eyebrow">Kibernum · Talento tecnológico</div>
      <h1 className="display">El talento<br />sigue <span className="hl">avanzando.</span></h1>
      <p className="lead">Perfiles tecnológicos con experiencia real y validada, listos para tu próximo desafío. Explóralos, compáralos y arma tu equipo en minutos, sin crear una cuenta ni dejar tus datos.</p>
      <div className="btns cta"><Link to="/explorar" className="btn lg primary">Explorar perfiles disponibles <ArrowRight size={18} /></Link><button className="btn lg" onClick={() => setSched(true)}><CalendarCheck size={18} />Agendar entrevista</button></div>
      <form onSubmit={go} className="stack" style={{ '--gap': '8px', marginTop: 6 } as React.CSSProperties} role="search">
        <label htmlFor="hero-q" className="label">¿Qué quieres construir hoy?</label>
        <div className="searchbar"><Search size={20} aria-hidden style={{ alignSelf: 'center', marginLeft: 8, color: 'var(--ink-3)' }} /><input id="hero-q" value={q} onChange={e => setQ(e.target.value)} placeholder={PLACEHOLDERS[i]} autoComplete="off" /><button className="btn primary" type="submit">Descubrir <ArrowRight size={16} /></button></div>
      </form>
      <div className="row" style={{ gap: '10px 28px', marginTop: 8 }}>{[[ind.professionals, 'profesionales con perfil autorizado'], [ind.families, 'familias de especialización'], [ind.capabilities, 'capacidades tecnológicas']].map(([n, l]) => <div key={String(l)}><b style={{ fontSize: 26, letterSpacing: '-0.03em' }}>{n ?? '—'}</b> <span className="small muted">{l}</span></div>)}</div>
    </section></div>

    <section className="container section" aria-labelledby="pf" style={{ paddingTop: 0 }}>
      <div className="row between" style={{ marginBottom: 14 }}><div><div className="eyebrow">Disponibles para ti</div><h2 id="pf" className="h1" style={{ marginTop: 4 }}>Conoce a quienes pueden sumarse a tu equipo</h2></div><Link to="/explorar" className="btn">Ver todos los perfiles <ArrowRight size={16} /></Link></div>
      <div className="row" style={{ gap: 8, marginBottom: 16 }} role="group" aria-label="Filtrar vista previa por familia"><button className="chip" aria-pressed={!fam} onClick={() => setFam('')}>Todas</button>{families.map(([f, n]) => <button key={f} className="chip" aria-pressed={fam === f} onClick={() => setFam(fam === f ? '' : f)}>{f} <span style={{ opacity: .78 }}>{n}</span></button>)}</div>
      <div className="grid auto fade-in" key={fam} style={{ '--gap': '14px' } as React.CSSProperties}>{preview.map(h => <TalentCard key={h.talent.id} t={h.talent} saved={vis.shortlist.includes(h.talent.id)} onSave={() => save(h.talent.id)} />)}</div>
      <p className="tiny muted" style={{ marginTop: 10 }}>Perfiles ficticios de demostración. El orden rota entre coincidencias equivalentes: no hay rankings ni puntajes.</p>
    </section>

    <section className="container section" aria-labelledby="why" style={{ paddingTop: 0 }}>
      <div className="grid c3 one-m" style={{ '--gap': '14px' } as React.CSSProperties}>
        <div className="card soft stack" style={{ '--gap': '8px' } as React.CSSProperties}><ShieldCheck size={22} aria-hidden style={{ color: 'var(--ok)' }} /><h2 id="why" className="h3">Experiencia validada</h2><p className="muted">Distinguimos lo autodeclarado de lo validado por Talent Acquisition y respaldado por proyectos o certificaciones.</p></div>
        <div className="card soft stack" style={{ '--gap': '8px' } as React.CSSProperties}><Layers size={22} aria-hidden style={{ color: 'var(--ok)' }} /><h2 className="h3">Equipos, no solo personas</h2><p className="muted">Arma un squad con capacidades complementarias y detecta brechas antes de conversar.</p></div>
        <div className="card soft stack" style={{ '--gap': '8px' } as React.CSSProperties}><Handshake size={22} aria-hidden style={{ color: 'var(--ok)' }} /><h2 className="h3">Acompañamiento Kibernum</h2><p className="muted">Validamos la oportunidad, coordinamos entrevistas y te acompañamos en la incorporación.</p></div>
      </div></section>

    <section className="container section" aria-labelledby="plan" style={{ paddingTop: 0 }}>
      <div className="card" style={{ padding: 'clamp(18px,4vw,40px)', background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 32, alignItems: 'center' }}>
          <div className="stack" style={{ '--gap': '12px' } as React.CSSProperties}><div className="eyebrow" style={{ color: '#c6ecbb' }}>Condiciones de lanzamiento</div><h2 id="plan" className="h1" style={{ color: '#fff' }}>Empieza con {plan.discounts[0]?.pct ?? 0}% de descuento el primer mes</h2>
            <p style={{ color: '#c2c2c2' }}>Con una permanencia mínima de {plan.minMonths} meses, los primeros meses tienen descuento sobre la tarifa que acordemos contigo. {plan.note}</p>
            <div className="field"><label htmlFor="mo" style={{ color: '#c2c2c2' }}>Duración que estás considerando: <b style={{ color: '#fff' }}>{months} meses</b></label><input id="mo" type="range" min={3} max={12} value={months} onChange={e => setMonths(Number(e.target.value))} style={{ width: '100%', accentColor: '#b9d4b0', height: 32 }} /></div>
            {ps.meetsMin ? <div style={{ fontSize: 15 }}>Descuento promedio en {months} meses: <b style={{ color: '#c6ecbb', fontSize: 22 }}>{ps.avgPct}%</b> <span style={{ color: '#c2c2c2' }}>· equivale a {ps.freeEquivalent} mes(es) sin costo</span></div> : <div style={{ color: '#ece8f4' }}>Las condiciones aplican desde {plan.minMonths} meses de permanencia.</div>}
          </div>
          <div role="img" aria-label={`Descuento por mes: ${plan.discounts.map(d => `mes ${d.month} ${d.pct}%`).join(', ')}`} style={{ display: 'flex', gap: 10, alignItems: 'flex-end', height: 180 }}>
            {ps.schedule.slice(0, 8).map(m => <div key={m.month} style={{ flex: 1, textAlign: 'center', minWidth: 0 }}><div style={{ fontSize: 12, color: m.pct ? '#c6ecbb' : '#c2c2c2', marginBottom: 4 }}>{m.pct ? `${m.pct}%` : '—'}</div><div style={{ height: `${Math.max(4, (m.pct / maxPct) * 130)}px`, background: m.pct ? '#b9d4b0' : '#474747', borderRadius: 6, transition: 'height 400ms var(--ease)' }} /><div style={{ fontSize: 11, color: '#c2c2c2', marginTop: 6 }}>Mes {m.month}</div></div>)}
          </div>
        </div>
        <p className="tiny" style={{ color: '#c2c2c2', marginTop: 16 }}>Condiciones referenciales sobre la tarifa acordada; no se muestran tarifas por persona. La propuesta formal la emite el equipo Comercial.</p>
      </div></section>

    <section className="container section" aria-labelledby="how" style={{ paddingTop: 0 }}>
      <h2 id="how" className="h1" style={{ marginBottom: 16 }}>Tan simple como 1, 2, 3</h2>
      <div className="grid c3 one-m" style={{ '--gap': '14px' } as React.CSSProperties}>
        {[[GitCompareArrows, '1 · Explora y compara', 'Filtra por tecnología, seniority o industria y compara perfiles del mismo estilo lado a lado.'], [FileSpreadsheet, '2 · Selecciona y descarga', 'Elige los perfiles que te gusten y descarga la hoja resumen y sus CV. Compártelo por WhatsApp o correo.'], [CalendarCheck, '3 · Agenda tu cita', 'Elige a quién entrevistar y propón dos horarios. Kibernum consulta a los profesionales y te confirma uno.']].map(([Ic, t, d]) => { const I = Ic as typeof Search; return <div className="card flat stack" style={{ '--gap': '8px' } as React.CSSProperties} key={String(t)}><I size={22} aria-hidden style={{ color: 'var(--ok)' }} /><h3 className="h3">{String(t)}</h3><p className="muted">{String(d)}</p></div>; })}
      </div>
      <p style={{ textAlign: 'center', marginTop: 28 }}><Link className="btn lg primary" to="/explorar">Ver perfiles disponibles <ArrowRight size={18} /></Link></p>
    </section>
    {talk && <ContactModal onClose={() => setTalk(false)} />}
    {sched && <ScheduleModal onClose={() => setSched(false)} />}
  </>;
}
