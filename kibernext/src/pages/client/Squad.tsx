import { useMemo, useState } from 'react';
import { Link } from '../../components/nav';
import { Plus, RefreshCw, Trash2, Users2 } from 'lucide-react';
import { listTalent } from '../../services/api';
import { useAppState } from '../../services/store';
import { matchMany } from '../../domain/matching';
import { toSubject } from '../../domain/concierge';
import type { SquadRoleDef } from '../../domain/types';
import { Avatar, MatchBadge, roleTitle } from '../../components/TalentCard';
import { RequestModal } from '../../components/RequestModal';
import { PageHead, Modal, Empty, toast } from '../../components/ui';
import { addManyToShortlist } from '../../services/visitor';

export default function Squad() {
  const s = useAppState(); const pool = useMemo(() => listTalent(), [s.professionals]);
  const [sqId, setSqId] = useState(s.squads[0].id); const sq = s.squads.find(x => x.id === sqId)!;
  const [roles, setRoles] = useState<SquadRoleDef[]>(sq.roles); const [pick, setPick] = useState<Record<string, string | null>>({}); const [swap, setSwap] = useState<string | null>(null); const [addOpen, setAddOpen] = useState(false); const [req, setReq] = useState(false);
  const choose = (id: string) => { setSqId(id); setRoles(s.squads.find(x => x.id === id)!.roles); setPick({}); };
  const seed = `squad|${Math.floor(Date.now() / 86400000)}`;
  const cands = useMemo(() => Object.fromEntries(roles.map(r => [r.id, matchMany(pool.map(toSubject), { mandatory: r.mandatory, desirable: r.desirable, seniority: r.seniority }, seed + r.id)])), [roles, pool]); // eslint-disable-line
  const assigned = useMemo(() => { const used = new Set<string>(); const out: Record<string, string | null> = {}; roles.forEach(r => { const manual = pick[r.id]; if (manual) { out[r.id] = manual; used.add(manual); } }); roles.forEach(r => { if (out[r.id] !== undefined) return; if (pick[r.id] === null) { out[r.id] = null; return; } const c = cands[r.id].find(m => !used.has(m.id)); out[r.id] = c ? c.id : null; if (c) used.add(c.id); }); return out; }, [roles, pick, cands]);
  const byId = new Map(pool.map(t => [t.id, t]));
  const team = roles.map(r => assigned[r.id]).filter((x): x is string => !!x).map(id => byId.get(id)!);
  const covered = new Set(team.flatMap(t => t.skills.map(x => x.tech))); const target = sq.techs;
  const gaps = roles.filter(r => !assigned[r.id]);
  const catalog = [...new Map(s.squads.flatMap(x => x.roles).map(r => [r.title, r])).values()].filter(r => !roles.some(x => x.title === r.title));
  const swapRole = roles.find(r => r.id === swap);

  return <div className="container section stack" style={{ '--gap': '24px' } as React.CSSProperties}>
    <PageHead eyebrow="Build Your Squad" title="Configura un equipo para tu desafío">Elige el desafío y explora una configuración sugerida de capacidades. Es un punto de partida para conversar: ningún equipo está conformado, disponible ni validado hasta que Talent Acquisition lo confirme.</PageHead>
    <div className="grid auto" role="radiogroup" aria-label="Plantillas de squad">{s.squads.map(x => <button key={x.id} role="radio" aria-checked={x.id === sqId} className={`card hover${x.id === sqId ? ' selected' : ''}`} style={{ textAlign: 'left', cursor: 'pointer', borderColor: x.id === sqId ? 'var(--accent)' : undefined, boxShadow: x.id === sqId ? '0 0 0 2px var(--accent-soft)' : undefined }} onClick={() => choose(x.id)}><b>{x.name}</b><div className="small muted" style={{ marginTop: 4 }}>{x.challenge}</div></button>)}</div>

    <section className="split">
      <div className="stack fade-in" key={sqId} style={{ '--gap': '14px' } as React.CSSProperties}>
        <div className="card soft"><h2 className="h2">{sq.name}</h2><p style={{ marginTop: 6 }}><b>Propósito:</b> {sq.purpose}</p><p className="small muted" style={{ marginTop: 4 }}><b>Desafío que aborda:</b> {sq.challenge}</p><div className="row" style={{ gap: 6, marginTop: 10 }}>{sq.techs.map(t => <span key={t} className={`tag ${covered.has(t) ? 'green' : 'warn'}`}>{t}{covered.has(t) ? '' : ' · sin cobertura'}</span>)}</div></div>
        {roles.map(r => { const p = assigned[r.id] ? byId.get(assigned[r.id]!) : null; const m = p ? cands[r.id].find(x => x.id === p.id) : null; return <article className="card stack" style={{ '--gap': '10px' } as React.CSSProperties} key={r.id}>
          <div className="row between"><div><b>{r.title}</b> <span className="tag">{r.seniority}</span><div className="small muted">{r.why}</div></div><button className="btn sm ghost" aria-label={`Quitar rol ${r.title}`} onClick={() => setRoles(roles.filter(x => x.id !== r.id))}><Trash2 size={14} /></button></div>
          <div className="row" style={{ gap: 6 }}>{r.mandatory.map(t => <span className="tag green" key={t}>{t}</span>)}{r.desirable.map(t => <span className="tag" key={t}>{t}</span>)}</div>
          {p && m ? <div className="row between card soft flat"><div className="row"><Avatar t={p} /><div><b>{roleTitle(p)}</b> <MatchBadge m={m} /><div className="small muted">{p.displayName} · potencialmente compatible; pendiente de validar</div></div></div><div className="row"><Link className="btn sm" to={`/talento/${p.id}`}>Conocer trayectoria</Link><button className="btn sm" onClick={() => setSwap(r.id)}><RefreshCw size={14} />Sustituir / explorar</button></div></div>
            : <div className="alert warn small">Brecha pendiente: no hay perfiles autorizados compatibles disponibles para este rol. <button className="btn sm" onClick={() => setSwap(r.id)}>Explorar candidatos</button></div>}
        </article>; })}
        <div><button className="btn" onClick={() => setAddOpen(true)}><Plus size={15} />Agregar rol</button></div>
        {roles.length === 0 && <Empty title="Sin roles en la configuración">Agrega roles para construir tu equipo.</Empty>}
      </div>
      <aside className="card stack sticky-cta" style={{ '--gap': '12px' } as React.CSSProperties} aria-label="Resumen del equipo">
        <h3 className="h3"><Users2 size={16} aria-hidden /> Resumen</h3>
        <div className="small"><b>{team.length}</b> de {roles.length} roles con perfil potencialmente compatible.</div>
        <div className="progress" role="img" aria-label={`${team.length} de ${roles.length} roles cubiertos`}><i style={{ width: `${roles.length ? (team.length / roles.length) * 100 : 0}%` }} /></div>
        <div><b className="small">Complementariedad</b><div className="small muted">{[...new Set(team.map(t => t.family))].join(' · ') || '—'}</div></div>
        <div><b className="small">Brechas pendientes</b>{gaps.length || target.some(t => !covered.has(t)) ? <ul className="small" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{gaps.map(g => <li key={g.id}>Rol sin cobertura: {g.title}</li>)}{target.filter(t => !covered.has(t)).map(t => <li key={t}>Capacidad sin cobertura: {t}</li>)}</ul> : <div className="small muted">Ninguna identificada.</div>}</div>
        <button className="btn" disabled={!team.length} onClick={() => { const k = addManyToShortlist(team.map(t => t.id)); toast(`${k} perfil(es) agregados a tu selección`); }}>Agregar este equipo a mi selección</button>
        <button className="btn accent" disabled={!team.length} onClick={() => setReq(true)}>Hablemos de este equipo</button>
        <p className="tiny muted">Configuración sugerida, sujeta a validación y disponibilidad. Los perfiles rotan entre coincidencias equivalentes.</p>
      </aside>
    </section>

    {swapRole && <Modal title={`Candidatos para ${swapRole.title}`} onClose={() => setSwap(null)} wide><div className="stack">
      {cands[swapRole.id].length === 0 && <Empty title="Sin candidatos compatibles">Prueba con otro rol o conversa con Talent Acquisition.</Empty>}
      {cands[swapRole.id].map(m => { const t = byId.get(m.id)!; const taken = roles.some(r => r.id !== swapRole.id && assigned[r.id] === t.id); return <div className="row between card flat" key={t.id}><div className="row"><Avatar t={t} /><div><b>{roleTitle(t)}</b> <MatchBadge m={m} /><div className="small muted">{t.displayName} · {m.explanation}</div></div></div><button className="btn sm primary" disabled={taken || assigned[swapRole.id] === t.id} onClick={() => { setPick({ ...pick, [swapRole.id]: t.id }); setSwap(null); }}>{assigned[swapRole.id] === t.id ? 'Seleccionado' : taken ? 'En otro rol' : 'Elegir'}</button></div>; })}
      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => { setPick({ ...pick, [swapRole.id]: null }); setSwap(null); }}>Dejar sin asignar</button></div></div></Modal>}
    {addOpen && <Modal title="Agregar un rol" onClose={() => setAddOpen(false)}><div className="stack">{catalog.length === 0 ? <p className="muted">Ya agregaste todos los roles disponibles.</p> : catalog.map(r => <button key={r.id} className="btn" style={{ justifyContent: 'space-between' }} onClick={() => { setRoles([...roles, { ...r, id: `${r.id}-x${Date.now()}` }]); setAddOpen(false); }}><span>{r.title}</span><span className="muted small">{r.mandatory.join(', ')}</span></button>)}</div></Modal>}
    {req && <RequestModal kind="squad" talents={team} techs={sq.techs} title={sq.name} challenge={`${sq.challenge} Configuración sugerida: ${roles.map(r => r.title).join(', ')}.`} onClose={() => setReq(false)} />}
  </div>;
}
