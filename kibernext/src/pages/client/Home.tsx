import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '../../components/nav';
import { Bookmark, ArrowRight, Search, ShieldCheck, Handshake, Layers, GitCompareArrows, PackageOpen, CalendarCheck } from 'lucide-react';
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

function SecHead({ eyebrow, title, lead, id, dark }: { eyebrow: string; title: string; lead?: string; id: string; dark?: boolean }) {
  return <header className="sec-head"><div className="eyebrow" style={dark ? { color: '#c6ecbb' } : undefined}>{eyebrow}</div><h2 id={id} className="h1" style={dark ? { color: '#fff' } : undefined}>{title}</h2>{lead && <p className="lead" style={dark ? { color: '#c2c2c2' } : undefined}>{lead}</p>}</header>;
}

export default function Home() {
  const s = useAppState(); const vis = useVisitor(); const nav = useNavigate(); const [q, setQ] = useState(''); const [i, setI] = useState(0); const [fam, setFam] = useState<string>(''); const [months, setMonths] = useState(vis.months); const [talents, setTalents] = useState(1);
  const [talk, setTalk] = useState(false); const [sched, setSched] = useState(false);
  useEffect(() => { const t = setInterval(() => setI(x => (x + 1) % PLACEHOLDERS.length), 3200); return () => clearInterval(t); }, []);
  const ind = publicIndicators(s); const plan = s.settings.plan; const ps = summarizePlan(plan, months, talents); const tierList = [...plan.tiers].sort((a, b) => a.talents - b.talents);
  const all = useMemo(() => exploreTalent(EMPTY_FILTERS), [s.professionals]); // eslint-disable-line
  const families = useMemo(() => { const m = new Map<string, number>(); all.forEach(h => m.set(h.talent.family, (m.get(h.talent.family) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7); }, [all]);
  const preview = useMemo(() => (fam ? exploreTalent({ ...EMPTY_FILTERS, families: [fam] }) : all).slice(0, 6), [fam, all]); // eslint-disable-line
  const go = (e: React.FormEvent) => { e.preventDefault(); nav(q.trim() ? `/concierge?q=${encodeURIComponent(q.trim())}` : '/explorar'); };
  const save = (id: string) => { const r = toggleShortlist(id); if (r.full) toast('Tu selección está completa (máx. 12).', 'err'); };
  const maxPct = Math.max(50, ...plan.discounts.map(d => d.pct));
  const stats: [number | null, string][] = [[ind.professionals, 'Profesionales con perfil autorizado'], [ind.families, 'Familias de especialización'], [ind.capabilities, 'Capacidades tecnológicas']];
  const why: [typeof ShieldCheck, string, string][] = [[ShieldCheck, 'Experiencia validada', 'Distinguimos lo autodeclarado de lo validado por Talent Acquisition y respaldado por proyectos o certificaciones.'], [Layers, 'Perfiles sueltos o un squad', 'Elige a las personas que necesitas por separado, o arma un squad con capacidades complementarias y detecta brechas antes de conversar.'], [Handshake, 'Acompañamiento Kibernum', 'Somos el puente: validamos la oportunidad, coordinamos entrevistas y te acompañamos en la incorporación.']];
  const how: [typeof GitCompareArrows, string, string][] = [[GitCompareArrows, 'Explora y selecciona', 'Filtra por tecnología, seniority o industria. Toca la etiqueta de los perfiles que te gusten y compáralos lado a lado.'], [PackageOpen, 'Descarga y comparte', 'Desde tu selección descarga la hoja resumen y los CV, y compártelos por WhatsApp o correo.'], [CalendarCheck, 'Agenda tu cita', 'Elige a quién entrevistar y propón dos bloques de 30 minutos. Kibernum consulta a los profesionales y te confirma uno.']];
  return <>
    <section className="band hero-band" aria-label="Presentación"><div className="container hero-in">
      <div className="eyebrow">Kibernum · Talento tecnológico</div>
      <h1 className="display">El talento<br />sigue <span className="hl">avanzando.</span></h1>
      <p className="lead">Perfiles tecnológicos con experiencia real y validada, listos para tu próximo desafío. Explóralos, compáralos y arma tu equipo en minutos, sin crear una cuenta ni dejar tus datos.</p>
      <div className="selector-hint"><span className="tagbtn on" aria-hidden><Bookmark fill="currentColor" /></span><p><b>Selecciona talento con la etiqueta.</b> Toca <Bookmark size={14} aria-hidden style={{ verticalAlign: '-2px' }} /> en cualquier perfil para guardarlo en tu selección de talento. Luego compáralos, descarga su información o agenda entrevistas. Puedes elegir perfiles por separado o armar un squad.</p></div>
      <div className="btns cta"><Link to="/explorar" className="btn lg primary">Explorar perfiles disponibles <ArrowRight /></Link><button className="btn lg" onClick={() => setSched(true)}><CalendarCheck />Agendar entrevista</button></div>
      <form onSubmit={go} className="hero-search" role="search"><label htmlFor="hero-q" className="label">¿Qué quieres construir hoy?</label>
        <div className="searchbar"><Search size={20} aria-hidden style={{ alignSelf: 'center', marginLeft: 8, color: 'var(--ink-3)' }} /><input id="hero-q" value={q} onChange={e => setQ(e.target.value)} placeholder={PLACEHOLDERS[i]} autoComplete="off" /><button className="btn primary" type="submit">Descubrir <ArrowRight /></button></div></form>
    </div></section>

    <section className="band soft band-tight" aria-label="Cifras del ecosistema"><div className="container"><div className="statgrid">{stats.map(([n, l]) => <div className="statbox" key={l}><div className="n">{n ?? '—'}</div><div className="l">{l}</div></div>)}</div></div></section>

    <section className="band" aria-labelledby="pf"><div className="container">
      <SecHead id="pf" eyebrow="Disponibles para ti" title="Conoce a quienes pueden sumarse a tu equipo" lead="Perfiles anónimos con lo que cada persona autorizó. El orden rota entre coincidencias equivalentes: no hay rankings ni puntajes." />
      <div className="chipbar" role="group" aria-label="Filtrar vista previa por familia"><button className="chip" aria-pressed={!fam} onClick={() => setFam('')}>Todas</button>{families.map(([f, n]) => <button key={f} className="chip" aria-pressed={fam === f} onClick={() => setFam(fam === f ? '' : f)}>{f} <span style={{ opacity: .78 }}>{n}</span></button>)}</div>
      <div className="grid auto rail fade-in" key={fam} style={{ '--gap': '20px' } as React.CSSProperties}>{preview.map(h => <TalentCard key={h.talent.id} t={h.talent} saved={vis.shortlist.includes(h.talent.id)} onSave={() => save(h.talent.id)} />)}</div>
      <div className="sec-foot"><Link to="/explorar" className="btn lg">Ver todos los perfiles <ArrowRight /></Link><p className="tiny muted">Perfiles ficticios de demostración.</p></div>
    </div></section>

    <section className="band soft" aria-labelledby="why"><div className="container">
      <SecHead id="why" eyebrow="Por qué Kibernum" title="Talento con respaldo, en las manos de un equipo que te acompaña" />
      <div className="grid c3 tiles" style={{ '--gap': '20px' } as React.CSSProperties}>{why.map(([Ic, t, d]) => <article className="tile" key={t}><span className="tile-ic"><Ic size={22} aria-hidden /></span><h3 className="h3">{t}</h3><p className="muted">{d}</p></article>)}</div>
    </div></section>

    <section className="band dark" aria-labelledby="plan"><div className="container">
      <SecHead dark id="plan" eyebrow="Condiciones de lanzamiento" title={`Hasta ${plan.maxPct}% de descuento el primer mes`} lead={`Mientras más talentos sumas, mayor es el descuento inicial. Con una permanencia mínima de ${plan.minMonths} meses, los primeros meses tienen descuento sobre la tarifa que acordemos contigo.`} />
      <div className="plan-grid">
        <div className="stack" style={{ '--gap': '24px' } as React.CSSProperties}>
          <div className="field"><span className="label" style={{ color: '#c2c2c2' }}>Talentos que llevas</span><div className="seg" role="group" aria-label="Cantidad de talentos">{tierList.map((t, k) => <button key={t.talents} type="button" aria-pressed={talents === t.talents || (k === tierList.length - 1 && talents > t.talents)} onClick={() => setTalents(t.talents)}><b>{t.talents}{k === tierList.length - 1 ? '+' : ''}</b><span>{t.talents === 1 ? 'talento' : 'talentos'}</span><i>{t.firstMonthPct}%</i></button>)}</div></div>
          <div className="field"><label htmlFor="mo" style={{ color: '#c2c2c2' }}>Duración que estás considerando: <b style={{ color: '#fff' }}>{months} meses</b></label><input id="mo" type="range" min={3} max={12} value={months} onChange={e => setMonths(Number(e.target.value))} style={{ width: '100%', accentColor: '#b9d4b0', height: 32 }} /></div>
          {ps.meetsMin ? <div className="plan-result"><span style={{ color: '#c2c2c2' }}>Descuento promedio en {months} meses con {talents >= tierList[tierList.length - 1].talents ? `${tierList[tierList.length - 1].talents}+` : talents} talento{talents > 1 ? 's' : ''}</span><b>{ps.avgPct}%</b><span style={{ color: '#c2c2c2' }}>equivale a {ps.freeEquivalent} mes(es) sin costo</span></div> : <div style={{ color: '#ece8f4' }}>Las condiciones aplican desde {plan.minMonths} meses de permanencia.</div>}
        </div>
        <div role="img" aria-label={`Descuento por mes: ${plan.discounts.map(d => `mes ${d.month} ${d.pct}%`).join(', ')}`} className="plan-bars">
          {ps.schedule.slice(0, 8).map(m => <div key={m.month} style={{ flex: 1, textAlign: 'center', minWidth: 0 }}><div style={{ fontSize: 12, color: m.pct ? '#c6ecbb' : '#c2c2c2', marginBottom: 6 }}>{m.pct ? `${m.pct}%` : '—'}</div><div style={{ height: `${Math.max(4, (m.pct / maxPct) * 120)}px`, background: m.pct ? '#b9d4b0' : '#474747', borderRadius: 3, transition: 'height 400ms var(--ease)' }} /><div style={{ fontSize: 11, color: '#c2c2c2', marginTop: 8 }}>Mes {m.month}</div></div>)}
        </div>
      </div>
      <p className="tiny" style={{ color: '#c2c2c2', marginTop: 32 }}>Condiciones referenciales sobre la tarifa acordada; no se muestran tarifas por persona. La propuesta formal la emite el equipo Comercial.</p>
    </div></section>

    <section className="band" aria-labelledby="how"><div className="container">
      <SecHead id="how" eyebrow="Cómo funciona" title="Tan simple como uno, dos, tres" />
      <ol className="steps" style={{ listStyle: 'none', margin: 0, padding: 0 }}>{how.map(([Ic, t, d], k) => <li className="step" key={t}><span className="step-n" aria-hidden>{k + 1}</span><Ic size={22} aria-hidden style={{ color: 'var(--ink)' }} /><h3 className="h3">{t}</h3><p className="muted">{d}</p></li>)}</ol>
    </div></section>

    <section className="band wash band-cta" aria-labelledby="cta"><div className="container cta-in">
      <h2 id="cta" className="h1">¿Listo para conocer a tu próximo equipo?</h2>
      <p className="lead" style={{ marginInline: 'auto' }}>Explora los perfiles, selecciona los que te gusten y agenda una entrevista en minutos.</p>
      <div className="btns cta" style={{ justifyContent: 'center' }}><Link className="btn lg primary" to="/explorar">Explorar perfiles <ArrowRight /></Link><button className="btn lg" onClick={() => setTalk(true)}>Contactar a Kibernum</button></div>
    </div></section>
    {talk && <ContactModal onClose={() => setTalk(false)} />}
    {sched && <ScheduleModal onClose={() => setSched(false)} />}
  </>;
}
