import { useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Link } from '../../components/nav';
import { Plus, X, ArrowLeft } from 'lucide-react';
import { listTalent } from '../../services/api';
import { useAppState } from '../../services/store';
import { useVisitor, toggleShortlist } from '../../services/visitor';
import { Avatar, roleTitle } from '../../components/TalentCard';
import { LevelBar, PageHead, Empty, toast } from '../../components/ui';
import { rotation } from '../../domain/matching';

const MAX = 4;
export default function Compare() {
  const s = useAppState(); const vis = useVisitor(); const nav = useNavigate(); const [sp, setSp] = useSearchParams();
  const pool = useMemo(() => listTalent(), [s.professionals]); const byId = useMemo(() => new Map(pool.map(t => [t.id, t])), [pool]);
  const ids = (sp.get('ids')?.split(',').filter(Boolean) ?? vis.shortlist).filter(id => byId.has(id)).slice(0, MAX); const list = ids.map(id => byId.get(id)!);
  const setIds = (n: string[]) => setSp(n.length ? { ids: n.join(',') } : {}, { replace: true });
  const techs = useMemo(() => { const m = new Map<string, number>(); list.forEach(t => t.skills.filter(x => x.kind === 'principal').forEach(x => m.set(x.tech, (m.get(x.tech) ?? 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }, [list]); // eslint-disable-line
  const mainFam = list[0]?.family; const mixed = list.some(t => t.family !== mainFam);
  const similar = useMemo(() => { if (!list.length || list.length >= MAX) return []; const mine = new Set(list.flatMap(t => t.skills.map(x => x.tech))); const fams = new Set(list.map(t => t.family)); const seed = `cmp|${Math.floor(Date.now() / 86400000)}`;
    return pool.filter(t => !ids.includes(t.id) && fams.has(t.family)).map(t => ({ t, shared: t.skills.filter(x => mine.has(x.tech)).length })).sort((a, b) => b.shared - a.shared || rotation(a.t.id, seed) - rotation(b.t.id, seed)).slice(0, 4); }, [list, pool]); // eslint-disable-line
  const remove = (id: string) => setIds(ids.filter(x => x !== id));
  const add = (id: string) => { if (ids.length >= MAX) { toast(`Puedes comparar hasta ${MAX} perfiles.`, 'err'); return; } setIds([...ids, id]); };
  if (list.length < 1) return <div className="container section"><Empty title="Elige perfiles para comparar" action={<Link className="btn primary" to="/explorar">Explorar perfiles</Link>}>Agrega perfiles a tu selección o marca varios en el explorador y pulsa «Comparar».</Empty></div>;
  const Row = ({ label, cell }: { label: string; cell: (t: typeof list[number]) => React.ReactNode }) => <tr><th scope="row" style={{ fontWeight: 600, background: 'var(--bg)' }}>{label}</th>{list.map(t => <td key={t.id} style={{ minWidth: 190 }}>{cell(t)}</td>)}</tr>;
  return <div className="container section stack" style={{ '--gap': '20px' } as React.CSSProperties}>
    <PageHead eyebrow="Comparar perfiles" title={`Comparando ${list.length} perfil${list.length > 1 ? 'es' : ''}`} actions={<Link className="btn" to="/mi-seleccion"><ArrowLeft size={15} />Mi selección</Link>}>Compara experiencia y capacidades lado a lado. No hay puntajes ni rankings: solo información autorizada y su nivel de validación.</PageHead>
    {mixed && <div className="alert info small">Comparas perfiles de distintas familias. Para una comparación más útil, prueba con perfiles del mismo estilo (abajo te sugerimos similares).</div>}
    <div className="table-wrap"><table className="t" style={{ minWidth: 150 + list.length * 200 }}>
      <thead><tr><th scope="col">Perfil</th>{list.map(t => <th scope="col" key={t.id} style={{ textTransform: 'none', letterSpacing: 0, fontSize: 14, color: 'var(--ink)' }}><div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><Avatar t={t} /><div style={{ minWidth: 0 }}><b>{roleTitle(t)}</b><div className="tiny muted">{t.displayName}</div></div></div><div className="row" style={{ marginTop: 8, gap: 6 }}><Link className="btn sm" to={`/talento/${t.id}`}>Trayectoria</Link><button className="btn sm ghost" onClick={() => remove(t.id)} aria-label={`Quitar ${t.displayName} de la comparación`}><X size={14} /></button></div></th>)}</tr></thead>
      <tbody>
        <Row label="Años de experiencia" cell={t => <b>{t.years}</b>} /><Row label="Seniority validado" cell={t => t.seniority} /><Row label="Industrias" cell={t => t.industries.join(', ')} />
        <Row label="Modalidad" cell={t => t.modalities.join(', ')} /><Row label="Disponibilidad" cell={t => t.availability ?? <span className="muted">Consultar</span>} />
        <tr><th scope="row" style={{ background: 'var(--bg)' }}>Tecnologías principales</th>{list.map(t => <td key={t.id} />)}</tr>
        {techs.map(([tech, n]) => <tr key={tech}><th scope="row" style={{ fontWeight: 500, background: 'var(--bg)' }}>{tech} {n === list.length && list.length > 1 && <span className="tag green">En común</span>}</th>{list.map(t => { const sk = t.skills.find(x => x.tech === tech); return <td key={t.id}>{sk ? <><LevelBar level={sk.level} /><div className="tiny muted" style={{ marginTop: 3 }}>{sk.level} · {sk.validated ? 'validado' : 'autodeclarado'}</div></> : <span className="muted">—</span>}</td>; })}</tr>)}
        <Row label="Lo que puedo aportar" cell={t => <span className="small">{t.summary || '—'}</span>} /><Row label="Mi próximo desafío" cell={t => <span className="small">{t.nextChallenge || '—'}</span>} />
        <Row label="Certificaciones" cell={t => <span className="small">{t.certifications.map(c => c.name).join('; ') || '—'}</span>} /><Row label="En formación" cell={t => <span className="small">{t.inDevelopment.map(x => x.title).join('; ') || '—'}</span>} />
        <Row label="Acción" cell={t => <button className="btn sm" onClick={() => { const r = toggleShortlist(t.id); toast(r.added ? 'Agregado a tu selección' : 'Quitado de tu selección'); }}>{vis.shortlist.includes(t.id) ? 'En mi selección ✓' : 'Agregar a mi selección'}</button>} />
      </tbody></table></div>
    {similar.length > 0 && <section aria-labelledby="sim" className="stack"><h2 id="sim" className="h2">Perfiles similares para comparar</h2><p className="small muted">Misma familia y tecnologías en común. El orden rota entre coincidencias equivalentes.</p>
      <div className="grid auto">{similar.map(({ t, shared }) => <div className="card flat row between" key={t.id}><div className="row" style={{ flexWrap: 'nowrap' }}><Avatar t={t} /><div><b>{roleTitle(t)}</b><div className="small muted">{t.displayName} · {shared} tecnologías en común</div></div></div><button className="btn sm" onClick={() => add(t.id)}><Plus size={14} />Comparar</button></div>)}</div></section>}
    <div className="row" style={{ justifyContent: 'center' }}><button className="btn lg accent" onClick={() => nav('/mi-seleccion')}>Ir a mi selección y exportar</button></div>
  </div>;
}
