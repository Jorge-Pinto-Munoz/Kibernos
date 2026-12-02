import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, SlidersHorizontal, X, Search, RotateCcw } from 'lucide-react';
import { exploreTalent, listTalent } from '../../services/api';
import { useVisitor, toggleShortlist, addManyToShortlist } from '../../services/visitor';
import { useAppState } from '../../services/store';
import { EMPTY_FILTERS, activeFilterCount, searchTalent, type Filters } from '../../domain/search';
import { FAMILIES, INDUSTRIES } from '../../domain/taxonomy';
import { SENIORITIES } from '../../domain/types';
import { TalentCard, CardSkeletons } from '../../components/TalentCard';
import { RequestModal } from '../../components/RequestModal';
import { PageHead, Empty, useDelayed, attempt, toast } from '../../components/ui';

const PREFS: [string, string[]][] = [['Arquitectura y modernización', ['arquitectura', 'modernización', 'modernizacion']], ['Liderazgo técnico', ['liderar', 'liderazgo', 'dirigir']], ['Producto digital', ['producto']], ['Datos e IA', ['datos', 'ia ', 'inteligencia']], ['Calidad y automatización', ['calidad', 'automatiz']], ['Cloud y plataformas', ['cloud', 'plataforma']]];
const AVAIL = ['Inmediata', 'En 2 semanas', 'En 30 días'];

function Group({ title, children }: { title: string; children: React.ReactNode }) { return <fieldset className="fgroup" style={{ border: 0, borderBottom: '1px solid var(--line)', margin: 0, minInlineSize: 0 }}><legend style={{ fontSize: 13, fontWeight: 650, padding: 0, marginBottom: 10 }}>{title}</legend>{children}</fieldset>; }
const Toggle = ({ label, on, onClick, count }: { label: string; on: boolean; onClick: () => void; count?: number }) => <button type="button" className="chip" aria-pressed={on} onClick={onClick}>{label}{count !== undefined && <span style={{ opacity: .78 }}>{count}</span>}</button>;
const flip = (arr: string[], v: string) => (arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);

export default function Explorer() {
  const s = useAppState(); const [sp] = useSearchParams(); const vis = useVisitor(); const nav = useNavigate(); const isSaved = (id: string) => vis.shortlist.includes(id);
  const [f, setF] = useState<Filters>(() => ({ ...EMPTY_FILTERS, techs: sp.get('tech') ? [sp.get('tech')!] : [], families: sp.get('family') ? [sp.get('family')!] : [], text: sp.get('q') ?? '' }));
  const [view, setView] = useState<'cards' | 'list'>('cards'); const [open, setOpen] = useState(false); const [techQ, setTechQ] = useState('');
  const [sel, setSel] = useState<string[]>([]); const [req, setReq] = useState<'conversacion' | 'interes' | null>(null); const [limit, setLimit] = useState(24);
  void s.collections;
  const pool = useMemo(() => listTalent(), [s.professionals]);
  const hits = useMemo(() => exploreTalent(f), [f, s.professionals]); // eslint-disable-line
  const { value: shown, loading } = useDelayed(hits, [JSON.stringify(f), s.professionals], 200);
  const facet = useMemo(() => {
    const c = (xs: string[]) => { const m = new Map<string, number>(); xs.forEach(x => m.set(x, (m.get(x) ?? 0) + 1)); return m; };
    return { fam: c(pool.map(t => t.family)), tech: c(pool.flatMap(t => t.skills.map(x => x.tech))), cert: c(pool.flatMap(t => t.certifications.map(x => x.name))), ind: c(pool.flatMap(t => t.industries)) };
  }, [pool]);
  const families = FAMILIES.filter(x => facet.fam.has(x)); const allTech = [...facet.tech.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); const matchQ = allTech.filter(([t]) => t.toLowerCase().includes(techQ.toLowerCase())); const techOpts = techQ ? matchQ.slice(0, 30) : [...allTech.filter(([t]) => f.techs.includes(t)), ...allTech.filter(([t]) => !f.techs.includes(t)).slice(0, 22 - f.techs.length)];
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => { setF(p => ({ ...p, [k]: v })); setLimit(24); };
  const n = activeFilterCount(f); const selTalents = pool.filter(t => sel.includes(t.id));
  const save = (id: string) => { const r = toggleShortlist(id); toast(r.full ? 'Tu selección está completa (máx. 12).' : r.added ? 'Agregado a tu selección' : 'Quitado de tu selección', r.full ? 'err' : 'ok'); };
  const saveSel = () => { const k = addManyToShortlist(sel); toast(`${k} perfil(es) agregados a tu selección`); };

  // Estado vacío inteligente: qué filtro quitar para recuperar resultados
  const relax = useMemo(() => {
    if (shown.length || loading) return [];
    const opts: { label: string; apply: () => void; gain: number }[] = [];
    const tryWith = (label: string, patch: Partial<Filters>) => { const g = searchTalent(pool, { ...f, ...patch }, 'x').length; if (g > 0) opts.push({ label, gain: g, apply: () => setF(p => ({ ...p, ...patch })) }); };
    f.techs.forEach(t => tryWith(`Quitar «${t}»`, { techs: f.techs.filter(x => x !== t) }));
    if (f.techs.length > 1 && f.techMode === 'todas') tryWith('Buscar cualquiera de las tecnologías', { techMode: 'cualquiera' });
    if (f.seniority.length) tryWith('Quitar seniority', { seniority: [] }); if (f.industries.length) tryWith('Quitar industria', { industries: [] }); if (f.modality.length) tryWith('Quitar modalidad', { modality: [] });
    if (f.availability.length) tryWith('Quitar disponibilidad', { availability: [] }); if (f.minYears) tryWith('Quitar experiencia mínima', { minYears: 0 }); if (f.text.trim()) tryWith('Quitar búsqueda de texto', { text: '' });
    if (f.certs.length) tryWith('Quitar certificaciones', { certs: [] }); if (f.prefs.length) tryWith('Quitar preferencias', { prefs: [] }); if (f.families.length) tryWith('Quitar familia', { families: [] });
    return opts.slice(0, 5);
  }, [shown, loading, f, pool]);

  const Filters = <div className="stack" style={{ '--gap': '0px' } as React.CSSProperties}>
    <Group title="Familia tecnológica"><div className="checks">{families.map(x => <Toggle key={x} label={x} count={facet.fam.get(x)} on={f.families.includes(x)} onClick={() => set('families', flip(f.families, x))} />)}</div></Group>
    <Group title="Tecnologías">
      <input className="input" placeholder="Buscar tecnología…" aria-label="Buscar tecnología" value={techQ} onChange={e => setTechQ(e.target.value)} style={{ marginBottom: 10 }} />
      <div className="checks">{techOpts.map(([t, c]) => <Toggle key={t} label={t} count={c} on={f.techs.includes(t)} onClick={() => set('techs', flip(f.techs, t))} />)}</div>
      {f.techs.length > 1 && <div className="row" style={{ marginTop: 10 }} role="group" aria-label="Combinar tecnologías"><span className="small muted">Coincidir con:</span><Toggle label="todas" on={f.techMode === 'todas'} onClick={() => set('techMode', 'todas')} /><Toggle label="cualquiera" on={f.techMode === 'cualquiera'} onClick={() => set('techMode', 'cualquiera')} /></div>}
    </Group>
    <Group title="Seniority validado"><div className="checks">{SENIORITIES.map(x => <Toggle key={x} label={x} on={f.seniority.includes(x)} onClick={() => set('seniority', flip(f.seniority, x))} />)}</div></Group>
    <Group title="Experiencia profesional"><select className="select" aria-label="Años mínimos de experiencia" value={f.minYears} onChange={e => set('minYears', Number(e.target.value))}><option value={0}>Cualquiera</option><option value={3}>3 años o más</option><option value={5}>5 años o más</option><option value={8}>8 años o más</option><option value={12}>12 años o más</option></select></Group>
    <Group title="Industria"><div className="checks">{INDUSTRIES.filter(x => facet.ind.has(x)).map(x => <Toggle key={x} label={x} on={f.industries.includes(x)} onClick={() => set('industries', flip(f.industries, x))} />)}</div></Group>
    <Group title="Experiencia en proyectos de…"><div className="checks">{INDUSTRIES.filter(x => facet.ind.has(x)).map(x => <Toggle key={x} label={x} on={f.projectIndustry.includes(x)} onClick={() => set('projectIndustry', flip(f.projectIndustry, x))} />)}</div></Group>
    <Group title="Certificaciones"><div className="checks">{[...facet.cert.keys()].slice(0, 10).map(x => <Toggle key={x} label={x.length > 30 ? x.slice(0, 28) + '…' : x} on={f.certs.includes(x)} onClick={() => set('certs', flip(f.certs, x))} />)}</div></Group>
    <Group title="Modalidad de trabajo"><div className="checks">{['Remoto', 'Híbrido', 'Presencial'].map(x => <Toggle key={x} label={x} on={f.modality.includes(x)} onClick={() => set('modality', flip(f.modality, x))} />)}</div></Group>
    <Group title="Disponibilidad autorizada"><div className="checks">{AVAIL.map(x => <Toggle key={x} label={x} on={f.availability.includes(x)} onClick={() => set('availability', flip(f.availability, x))} />)}</div></Group>
    <Group title="Preferencias profesionales"><div className="checks">{PREFS.map(([l, kw]) => <Toggle key={l} label={l} on={kw.every(k => f.prefs.includes(k))} onClick={() => set('prefs', kw.every(k => f.prefs.includes(k)) ? f.prefs.filter(p => !kw.includes(p)) : [...new Set([...f.prefs, ...kw])])} />)}</div></Group>
  </div>;

  return <div className="container section">
    <PageHead eyebrow="Talent Explorer" title="Perfiles disponibles para ti" actions={<span className="demo-tag">Perfiles sintéticos</span>}>Marca varios para compararlos, o agrégalos a tu selección y descárgala en Excel. Todas las personas participan voluntariamente; el orden rota entre coincidencias equivalentes.</PageHead>
    <div className="explorer">
      <aside className={`filters${open ? ' open' : ''}`} aria-label="Filtros">
        <div className="row between mob-only" style={{ marginBottom: 12 }}><h2 className="h3">Filtros</h2><button className="btn ghost icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar filtros"><X size={18} /></button></div>
        <div className="row between" style={{ marginBottom: 6 }}><b className="small">Filtros {n > 0 && <span className="badge-count">{n}</span>}</b><button className="btn sm ghost" onClick={() => { setF(EMPTY_FILTERS); setTechQ(''); }} disabled={!n}><RotateCcw size={14} />Limpiar filtros</button></div>
        {Filters}
        <div className="mob-only" style={{ position: 'sticky', bottom: 0, background: 'var(--bg)', padding: '12px 0' }}><button className="btn primary" style={{ width: '100%' }} onClick={() => setOpen(false)}>Ver {shown.length} perfiles</button></div>
      </aside>
      <section aria-live="polite">
        <div className="row" style={{ marginBottom: 14 }}>
          <div className="searchbar grow" style={{ boxShadow: 'none', maxWidth: 'none', borderRadius: 12, padding: 4 }}><Search size={18} aria-hidden style={{ alignSelf: 'center', marginLeft: 8, color: 'var(--ink-3)' }} /><input aria-label="Buscar por palabras clave o describe lo que necesitas" style={{ fontSize: 15 }} placeholder="Busca: Java, pruebas de API, banca…" value={f.text} onChange={e => set('text', e.target.value)} /></div>
          <button className="btn mob-only" onClick={() => setOpen(true)}><SlidersHorizontal size={16} />Filtros{n > 0 && <span className="badge-count">{n}</span>}</button>
          <div className="row desk-only" role="group" aria-label="Vista"><button className="btn icon-btn" aria-pressed={view === 'cards'} onClick={() => setView('cards')} aria-label="Vista de tarjetas" style={view === 'cards' ? { background: 'var(--ink)', color: '#fff' } : {}}><LayoutGrid size={16} /></button><button className="btn icon-btn" aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="Vista de lista" style={view === 'list' ? { background: 'var(--ink)', color: '#fff' } : {}}><List size={16} /></button></div>
        </div>
        {n > 0 && <div className="row" style={{ gap: 6, marginBottom: 12 }}>{[...f.families, ...f.techs, ...f.seniority, ...f.industries, ...f.modality, ...f.availability].map(x => <span className="tag green" key={x}>{x}</span>)}</div>}
        <div className="row between" style={{ marginBottom: 14 }}><div className="small muted"><b style={{ color: 'var(--ink)' }}>{loading ? '…' : shown.length}</b> profesionales · orden por relevancia con rotación equitativa (no por popularidad)</div>
          {sel.length > 0 && <div className="row"><span className="small"><b>{sel.length}</b> seleccionados</span><button className="btn sm" onClick={saveSel}>Agregar a selección</button>{sel.length > 1 && <button className="btn sm accent" onClick={() => nav(`/comparar?ids=${sel.slice(0, 4).join(',')}`)}>Comparar ({Math.min(sel.length, 4)})</button>}<button className="btn sm" onClick={() => setReq('conversacion')}>Hablemos</button><button className="btn sm ghost" onClick={() => setSel([])}>Limpiar</button></div>}</div>
        {loading ? <CardSkeletons /> : shown.length === 0 ? (
          <Empty title="No encontramos coincidencias con estos criterios" action={<div className="row" style={{ justifyContent: 'center' }}>{relax.map(r => <button key={r.label} className="btn sm" onClick={r.apply}>{r.label} <span className="tag green">+{r.gain}</span></button>)}<button className="btn sm primary" onClick={() => setF(EMPTY_FILTERS)}>Limpiar filtros</button></div>}>La ausencia de resultados no significa que no exista el talento: solo que ningún perfil autorizado cumple todos los criterios a la vez. Prueba relajando un filtro o cuéntale tu desafío al Concierge.</Empty>
        ) : <div className={view === 'cards' ? 'grid auto fade-in' : 'stack fade-in'} style={{ '--gap': '14px' } as React.CSSProperties}>
          {shown.slice(0, limit).map(h => <TalentCard key={h.talent.id} t={h.talent} layout={view === 'list' ? 'list' : 'card'} why={h.why} saved={isSaved(h.talent.id)} selected={sel.includes(h.talent.id)} onSelect={() => setSel(flip(sel, h.talent.id))} onSave={() => save(h.talent.id)} onInterest={() => { setSel([h.talent.id]); setReq('interes'); }} />)}
        </div>}
        {!loading && shown.length > limit && <p style={{ textAlign: 'center', marginTop: 24 }}><button className="btn" onClick={() => setLimit(limit + 24)}>Ver más perfiles ({shown.length - limit})</button></p>}
      </section>
    </div>
    {req && <RequestModal kind={req} talents={selTalents} techs={f.techs} challenge={f.text} onClose={() => setReq(null)} />}
  </div>;
}
