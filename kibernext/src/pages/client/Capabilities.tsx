import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '../../components/nav';
import { Network, ListTree } from 'lucide-react';
import { listTalent } from '../../services/api';
import { useAppState } from '../../services/store';
import { FAMILIES, TECH_BY_NAME } from '../../domain/taxonomy';
import { PageHead } from '../../components/ui';

interface N { id: string; label: string; kind: 'fam' | 'tech'; family: string; count: number; x: number; y: number }
export default function Capabilities() {
  const s = useAppState(); const nav = useNavigate(); const [sel, setSel] = useState<string | null>(null); const [fam, setFam] = useState<string | null>(null); const [mode, setMode] = useState<'mapa' | 'lista'>('mapa');
  const pool = useMemo(() => listTalent(), [s.professionals]);
  const data = useMemo(() => {
    const cnt = new Map<string, number>(); pool.forEach(t => new Set(t.skills.map(x => x.tech)).forEach(k => cnt.set(k, (cnt.get(k) ?? 0) + 1)));
    const famCnt = new Map<string, number>(); pool.forEach(t => famCnt.set(t.family, (famCnt.get(t.family) ?? 0) + 1));
    const fams = FAMILIES.filter(f => famCnt.has(f) || [...cnt.keys()].some(k => TECH_BY_NAME[k]?.family === f));
    const W = 1100, H = 800, cx = W / 2, cy = H / 2; const nodes: N[] = []; const edges: [string, string, 'fam' | 'rel'][] = [];
    fams.forEach((f, i) => {
      const a = (i / fams.length) * Math.PI * 2 - Math.PI / 2; const fx = cx + Math.cos(a) * 170, fy = cy + Math.sin(a) * 170;
      nodes.push({ id: `F:${f}`, label: f, kind: 'fam', family: f, count: famCnt.get(f) ?? 0, x: fx, y: fy });
      const techs = [...cnt.keys()].filter(k => TECH_BY_NAME[k]?.family === f).sort();
      techs.forEach((k, j) => { const b = a + (j - (techs.length - 1) / 2) * 0.22; nodes.push({ id: k, label: k, kind: 'tech', family: f, count: cnt.get(k)!, x: cx + Math.cos(b) * (300 + (j % 3) * 40), y: cy + Math.sin(b) * (260 + (j % 3) * 34) }); edges.push([`F:${f}`, k, 'fam']); });
    });
    // Relajación de fuerzas determinista: separa nodos y etiquetas, mantiene cercanía a la familia
    const idx0 = new Map(nodes.map((n, i) => [n.id, i])); const relEdges: [number, number][] = []; const seen0 = new Set<string>();
    nodes.filter(n => n.kind === 'tech').forEach(n => (TECH_BY_NAME[n.id]?.related ?? []).forEach(r => { const key = [n.id, r].sort().join('|'); if (idx0.has(r) && !seen0.has(key)) { seen0.add(key); relEdges.push([idx0.get(n.id)!, idx0.get(r)!]); } }));
    const famAnchor = new Map(nodes.filter(n => n.kind === 'fam').map(n => [n.family, { x: n.x, y: n.y }]));
    for (let it = 0; it < 320; it++) {
      const cool = 1 - it / 320;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const A = nodes[i], B = nodes[j]; let dx = A.x - B.x, dy = A.y - B.y; const d = Math.hypot(dx, dy) || 0.01; const min = (A.kind === 'fam' || B.kind === 'fam' ? 62 : 58) + (Math.max(A.label.length, B.label.length) > 12 ? 16 : 0);
        if (d < min) { const f = ((min - d) / d) * 0.5 * cool; dx *= f; dy *= f; if (A.kind !== 'fam') { A.x += dx; A.y += dy; } if (B.kind !== 'fam') { B.x -= dx; B.y -= dy; } }
      }
      edges.forEach(([a, b, k]) => { if (k !== 'fam') return; const A = nodes[idx0.get(a)!], B = nodes[idx0.get(b)!]; const dx = A.x - B.x, dy = A.y - B.y; const d = Math.hypot(dx, dy) || 0.01; const pull = (d - 110) * 0.02 * cool; B.x += (dx / d) * pull; B.y += (dy / d) * pull; });
      relEdges.forEach(([a, b]) => { const A = nodes[a], B = nodes[b]; const dx = A.x - B.x, dy = A.y - B.y; const d = Math.hypot(dx, dy) || 0.01; if (d > 140) { const pull = (d - 140) * 0.004 * cool; A.x -= dx * pull / d * 4; A.y -= dy * pull / d * 4; B.x += dx * pull / d * 4; B.y += dy * pull / d * 4; } });
      nodes.forEach(n => { if (n.kind === 'tech') { const an = famAnchor.get(n.family)!; n.x += (an.x - n.x) * 0.002; n.y += (an.y - n.y) * 0.002; n.x = Math.max(50, Math.min(W - 50, n.x)); n.y = Math.max(40, Math.min(H - 30, n.y)); } });
    }
    const have = new Set(nodes.map(n => n.id)); const seen = new Set<string>();
    nodes.filter(n => n.kind === 'tech').forEach(n => (TECH_BY_NAME[n.id]?.related ?? []).forEach(r => { const key = [n.id, r].sort().join('|'); if (have.has(r) && !seen.has(key)) { seen.add(key); edges.push([n.id, r, 'rel']); } }));
    return { nodes, edges, W, H, cnt, famCnt, fams };
  }, [pool]);
  const byId = new Map(data.nodes.map(n => [n.id, n]));
  const focus = sel ? new Set([sel, ...data.edges.filter(e => e[0] === sel || e[1] === sel).flatMap(e => [e[0], e[1]])]) : null;
  const selTech = sel && !sel.startsWith('F:') ? sel : null; const selFam = sel?.startsWith('F:') ? sel.slice(2) : null;
  const people = selTech ? pool.filter(t => t.skills.some(x => x.tech === selTech)) : selFam ? pool.filter(t => t.family === selFam) : [];
  const related = selTech ? (TECH_BY_NAME[selTech]?.related ?? []).filter(r => data.cnt.has(r)) : [];
  const maxC = Math.max(1, ...data.nodes.map(n => n.count));
  const rad = (n: N) => n.kind === 'fam' ? 26 : 8 + (n.count / maxC) * 12;
  const squad = selTech ? [selTech, ...related.slice(0, 3)] : [];

  const Detail = <aside className="card stack" style={{ '--gap': '12px' } as React.CSSProperties} aria-live="polite">
    {!sel ? <><h2 className="h3">Selecciona una familia o tecnología</h2><p className="small muted">El mapa representa <b>capacidades</b> y su concentración, no personas. El tamaño de un nodo indica cuántos perfiles autorizados registran esa capacidad. No hay rankings.</p></> : <>
      <div><div className="eyebrow">{selFam ? 'Familia' : 'Tecnología'}</div><h2 className="h2">{selFam ?? selTech}</h2><p className="small muted">{people.length} perfil(es) autorizado(s) con esta capacidad.</p></div>
      {related.length > 0 && <div><b className="small">Tecnologías relacionadas</b><div className="row" style={{ gap: 6, marginTop: 6 }}>{related.map(r => <button key={r} className="chip" onClick={() => setSel(r)}>{r}</button>)}</div></div>}
      {squad.length > 1 && <div className="alert lilac small">Posible configuración complementaria: <b>{squad.join(' + ')}</b>. Es una exploración, no un equipo conformado.</div>}
      <div className="row"><button className="btn primary" onClick={() => nav(selTech ? `/explorar?tech=${encodeURIComponent(selTech)}` : `/explorar?family=${encodeURIComponent(selFam!)}`)}>Ver profesionales ({people.length})</button><button className="btn ghost" onClick={() => setSel(null)}>Quitar selección</button></div>
      <div className="tiny muted">Orden alfabético de capacidades; los perfiles se muestran en el explorador con rotación equitativa.</div>
    </>}
  </aside>;

  return <div className="container section">
    <PageHead eyebrow="Talent DNA" title="Mapa interactivo de capacidades" actions={<div className="row" role="group" aria-label="Modo de visualización"><button className="btn sm" aria-pressed={mode === 'mapa'} onClick={() => setMode('mapa')} style={mode === 'mapa' ? { background: 'var(--ink)', color: '#fff' } : {}}><Network size={14} />Mapa</button><button className="btn sm" aria-pressed={mode === 'lista'} onClick={() => setMode('lista')} style={mode === 'lista' ? { background: 'var(--ink)', color: '#fff' } : {}}><ListTree size={14} />Lista accesible</button></div>}>Navega familias y tecnologías relacionadas, descubre dónde se concentran las capacidades y explora configuraciones complementarias. Ejemplo: Desarrollo de Software → Backend → Java → Spring Boot → Microservicios → Oracle → APIs REST.</PageHead>
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr)', '--gap': '20px' } as React.CSSProperties}>
      <div className="row desk-only" style={{ gap: 6 }}><span className="small muted">Resaltar familia:</span>{data.fams.map(f => <button key={f} className="chip" aria-pressed={fam === f} onClick={() => setFam(fam === f ? null : f)}>{f}</button>)}</div>
      <div className={mode === 'mapa' ? 'split' : ''}>
        {mode === 'mapa' ? <div className="graph-box desk-only"><svg viewBox={`0 0 ${data.W} ${data.H}`} role="group" aria-label="Mapa de capacidades. Usa la vista de lista para una alternativa accesible.">
          {data.edges.map(([a, b, k], i) => { const A = byId.get(a)!, B = byId.get(b)!; const dim = (focus && !(focus.has(a) && focus.has(b))) || (fam && !(A.family === fam || B.family === fam)); return <line key={i} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={k === 'fam' ? '#cfd1ca' : '#b8a9ec'} strokeWidth={k === 'fam' ? 1 : 1.3} strokeDasharray={k === 'rel' ? '4 4' : undefined} className={dim ? 'dim' : ''} />; })}
          {data.nodes.map(n => { const dim = (focus && !focus.has(n.id)) || (fam && n.family !== fam); const on = sel === n.id; return <g key={n.id} className={`node${dim ? ' dim' : ''}`} tabIndex={0} role="button" aria-pressed={on} aria-label={`${n.label}, ${n.count} perfiles`} onClick={() => setSel(on ? null : n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(on ? null : n.id); } }}>
            <circle cx={n.x} cy={n.y} r={rad(n)} fill={n.kind === 'fam' ? '#0e0f0c' : on ? '#6a4bc4' : '#e6f4ed'} stroke={on ? '#6a4bc4' : n.kind === 'fam' ? '#0e0f0c' : '#0e7a54'} strokeWidth={on ? 3 : 1.5} />
            <text x={n.x} y={n.y + (n.kind === 'fam' ? 4 : -rad(n) - 5)} textAnchor="middle" fontSize={n.kind === 'fam' ? 10 : 11} fontWeight={n.kind === 'fam' ? 700 : 500} fill={n.kind === 'fam' ? '#fff' : '#0e0f0c'} stroke={n.kind === 'fam' ? 'none' : '#f7f7f4'} strokeWidth={n.kind === 'fam' ? 0 : 3} paintOrder="stroke" style={{ pointerEvents: 'none' }}>{n.kind === 'fam' ? n.label.split(' ')[0].slice(0, 9) : n.label}</text>
          </g>; })}
        </svg></div> : null}
        {mode === 'mapa' && <div className="mob-only stack"><p className="small muted">En pantallas pequeñas usamos la lista navegable, equivalente al mapa.</p></div>}
        {mode === 'mapa' ? <div className="desk-only">{Detail}</div> : null}
      </div>
      {(mode === 'lista' || true) && <div className={mode === 'mapa' ? 'mob-only stack' : 'stack'} style={{ '--gap': '14px' } as React.CSSProperties}>
        {data.fams.map(f => { const techs = [...data.cnt.keys()].filter(k => TECH_BY_NAME[k]?.family === f).sort(); return <details key={f} className="proj" open={sel === `F:${f}` || techs.includes(sel ?? '')}><summary><span>{f}</span><span className="tag">{data.famCnt.get(f) ?? 0} perfiles</span></summary><div className="pb"><div className="row" style={{ gap: 6 }}>{techs.map(k => <button key={k} className="chip" aria-pressed={sel === k} onClick={() => setSel(sel === k ? null : k)}>{k}<span style={{ opacity: .78 }}>{data.cnt.get(k)}</span></button>)}</div></div></details>; })}
        <div>{Detail}</div>
      </div>}
    </div>
    <p className="tiny muted" style={{ marginTop: 16 }}>Las familias se calculan dinámicamente desde los perfiles autorizados. <Link to="/explorar">Ir al explorador</Link></p>
  </div>;
}
