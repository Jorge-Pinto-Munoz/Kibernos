import { useMemo, useState } from 'react';
import { Link } from '../../components/nav';
import { Plus, Trash2, Share2, Check, HelpCircle, Users } from 'lucide-react';
import { listCollections, listTalent, createCollection, deleteCollection, removeFromCollection, setCollectionNote, shareCollection, unshareCollection, renameCollection, listMyRequests } from '../../services/api';
import { useAppState } from '../../services/store';
import { parseQuery } from '../../domain/search';
import { evaluate } from '../../domain/matching';
import { toSubject } from '../../domain/concierge';
import { Avatar, roleTitle } from '../../components/TalentCard';
import { RequestModal } from '../../components/RequestModal';
import { PageHead, Empty, Field, Modal, Confirm, attempt, fmtDate } from '../../components/ui';

export default function Selections() {
  const s = useAppState(); const cols = listCollections(); const pool = useMemo(() => listTalent(), [s.professionals]); const byId = new Map(pool.map(t => [t.id, t]));
  const [cid, setCid] = useState<string | null>(null); const col = cols.find(c => c.id === cid) ?? cols[0];
  const [newOpen, setNewOpen] = useState(false); const [nm, setNm] = useState({ name: '', project: '' }); const [errs, setErrs] = useState<Record<string, string>>({});
  const [email, setEmail] = useState(''); const [emailErr, setEmailErr] = useState(''); const [del, setDel] = useState(false); const [req, setReq] = useState<'conversacion' | 'interes' | null>(null);
  const [challenge, setChallenge] = useState(''); const [chk, setChk] = useState<string[]>([]);
  const members = col ? col.professionalIds.map(id => byId.get(id)).filter((x): x is NonNullable<typeof x> => !!x) : [];
  const gone = col ? col.professionalIds.length - members.length : 0;
  const parsed = challenge.trim() ? parseQuery(challenge) : null; const reqTechs = parsed?.techs ?? [];
  const reqTalents = members.filter(t => chk.includes(t.id));
  const mine = listMyRequests();
  void gone;
  return <div className="container section stack" style={{ '--gap': '24px' } as React.CSSProperties}>
    <PageHead eyebrow="Mis selecciones" title="Perfiles y capacidades que te interesan" actions={<button className="btn primary" onClick={() => { setNewOpen(true); setErrs({}); }}><Plus size={15} />Nueva selección</button>}>Tus selecciones son privadas para tu organización. Compáralas frente a un desafío concreto, sin puntuaciones ni rankings de personas.</PageHead>
    {cols.length === 0 ? <Empty title="Aún no tienes selecciones" action={<Link className="btn primary" to="/explorar">Explorar talento</Link>}>Guarda perfiles desde el explorador o el Concierge y organízalos por proyecto.</Empty> :
    <div className="split-l">
      <nav aria-label="Selecciones" className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>{cols.map(c => <button key={c.id} onClick={() => { setCid(c.id); setChk([]); }} className="card hover" style={{ textAlign: 'left', cursor: 'pointer', padding: 14, borderColor: col?.id === c.id ? 'var(--accent)' : undefined }} aria-current={col?.id === c.id}><b>{c.name}</b><div className="small muted">{c.professionalIds.length} perfiles · {fmtDate(c.createdAt)}</div></button>)}</nav>
      {col && <div className="stack fade-in" key={col.id} style={{ '--gap': '18px' } as React.CSSProperties}>
        <div className="row between"><div><h2 className="h2">{col.name}</h2><div className="small muted">{col.project || 'Sin proyecto asociado'}</div></div><div className="row"><button className="btn sm" onClick={() => { const n = window.prompt('Nuevo nombre de la selección', col.name); if (n) attempt(() => renameCollection(col.id, n, col.project), 'Selección renombrada'); }}>Renombrar</button><button className="btn sm danger" onClick={() => setDel(true)}><Trash2 size={14} />Eliminar</button></div></div>
        {members.length === 0 ? <Empty title="Esta selección está vacía" action={<Link className="btn" to="/explorar">Agregar perfiles</Link>}>Agrega perfiles desde el explorador.</Empty> : <>
          <div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}>{members.map(t => <div className="card flat stack" style={{ '--gap': '8px' } as React.CSSProperties} key={t.id}>
            <div className="row between"><div className="row"><input type="checkbox" checked={chk.includes(t.id)} onChange={() => setChk(chk.includes(t.id) ? chk.filter(x => x !== t.id) : [...chk, t.id])} aria-label={`Seleccionar ${t.displayName} para solicitar contacto`} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} /><Avatar t={t} /><div><Link className="tlink" to={`/talento/${t.id}`}><b>{roleTitle(t)}</b></Link><div className="small muted">{t.displayName} · {t.years} años · {t.skills.filter(x => x.kind === 'principal').slice(0, 4).map(x => x.tech).join(', ')}</div></div></div>
              <button className="btn sm ghost" aria-label={`Quitar ${t.displayName}`} onClick={() => attempt(() => removeFromCollection(col.id, t.id), 'Perfil quitado')}><Trash2 size={14} /></button></div>
            <div className="field"><label className="tiny" htmlFor={`n-${t.id}`}>Nota privada</label><input id={`n-${t.id}`} className="input" defaultValue={col.notes[t.id] ?? ''} placeholder="Solo visible para tu organización" onBlur={e => { if ((col.notes[t.id] ?? '') !== e.target.value) attempt(() => setCollectionNote(col.id, t.id, e.target.value), 'Nota guardada'); }} /></div>
          </div>)}</div>

          <section className="card soft stack" style={{ '--gap': '12px' } as React.CSSProperties}><h3 className="h3">Comparar experiencia y capacidades frente a un desafío</h3>
            <textarea className="textarea" aria-label="Describe el desafío para comparar" style={{ minHeight: 64 }} value={challenge} onChange={e => setChallenge(e.target.value)} placeholder="Ej.: Necesito Java, Spring Boot y Oracle con experiencia en banca" />
            {parsed && reqTechs.length === 0 && <p className="small muted">No identificamos tecnologías en el texto. Menciona tecnologías concretas.</p>}
            {reqTechs.length > 0 && <div className="table-wrap" style={{ background: 'var(--bg)' }}><table className="t"><thead><tr><th scope="col">Requisito</th>{members.map(t => <th scope="col" key={t.id}>{t.displayName}</th>)}</tr></thead><tbody>
              {reqTechs.map(rt => <tr key={rt}><th scope="row" style={{ fontWeight: 600 }}>{rt}</th>{members.map(t => { const r = evaluate(toSubject(t), { mandatory: [rt], desirable: [] })?.results[0]; const sk = t.skills.find(x => x.tech === rt); return <td key={t.id}>{sk ? <span><Check size={14} className="ok-i" aria-label="Cumple" /> {sk.level}{!sk.validated && <span className="tag warn" style={{ marginLeft: 6 }}>por validar</span>}</span> : <span className="muted"><HelpCircle size={14} aria-label="Sin información" /> sin información{r?.detail.includes('relacionada') ? ' (relacionada)' : ''}</span>}</td>; })}</tr>)}
              {parsed!.industries.map(ind => <tr key={ind}><th scope="row" style={{ fontWeight: 600 }}>Industria: {ind}</th>{members.map(t => <td key={t.id}>{t.industries.includes(ind) ? <span><Check size={14} className="ok-i" /> experiencia registrada</span> : <span className="muted">sin información</span>}</td>)}</tr>)}
            </tbody></table></div>}
            <p className="tiny muted">La falta de información no equivale a falta de capacidad. No usamos puntajes ni rankings.</p></section>

          <section className="card stack" style={{ '--gap': '10px' } as React.CSSProperties}><h3 className="h3">Compartir con colegas de tu organización</h3>
            <div className="row">{col.sharedWith.map(e => <span className="tag lilac" key={e}>{e} <button className="btn sm ghost" style={{ minHeight: 28, minWidth: 28, padding: 0 }} onClick={() => attempt(() => unshareCollection(col.id, e), 'Acceso revocado')} aria-label={`Revocar a ${e}`}>×</button></span>)}{col.sharedWith.length === 0 && <span className="small muted">Aún no compartida.</span>}</div>
            <form className="row" onSubmit={e => { e.preventDefault(); const r = attempt(() => shareCollection(col.id, email), 'Selección compartida'); if (r.ok) { setEmail(''); setEmailErr(''); } else setEmailErr(r.errors.email ?? ''); }}><div className="field grow"><label className="sr-only" htmlFor="shr">Correo del colega</label><input id="shr" className="input" value={email} onChange={e => setEmail(e.target.value)} placeholder="colega@tuempresa.cl" aria-invalid={!!emailErr} />{emailErr && <span className="err" role="alert">{emailErr}</span>}</div><button className="btn"><Share2 size={14} />Compartir</button></form></section>

          <div className="row"><button className="btn accent" onClick={() => { setChk(members.map(m => m.id)); setReq('conversacion'); }}><Users size={15} />Solicitar contacto con Kibernum</button><button className="btn" disabled={!reqTalents.length} onClick={() => setReq('interes')}>Solicitar entrevistas de interés ({reqTalents.length})</button></div>
        </>}
      </div>}
    </div>}
    {mine.length > 0 && <section className="stack" aria-labelledby="mr"><h2 id="mr" className="h2">Mis solicitudes</h2><div className="table-wrap"><table className="t"><thead><tr><th scope="col">Solicitud</th><th scope="col">Tipo</th><th scope="col">Fecha</th><th scope="col">Estado</th></tr></thead><tbody>{mine.map(r => <tr key={r.id}><td><b>{r.title}</b></td><td>{r.type}</td><td>{fmtDate(r.createdAt)}</td><td><span className={`tag ${r.status === 'Convertida en oportunidad' ? 'green' : r.status === 'Nueva' ? 'info' : ''}`}>{r.status}</span></td></tr>)}</tbody></table></div></section>}
    {newOpen && <Modal title="Nueva selección" onClose={() => setNewOpen(false)}><form className="stack" onSubmit={e => { e.preventDefault(); const r = attempt(() => createCollection(nm.name, nm.project), 'Selección creada'); if (r.ok) { setCid(r.value.id); setNewOpen(false); setNm({ name: '', project: '' }); } else setErrs(r.errors); }} noValidate>
      <Field id="nm" label="Nombre" error={errs.name}><input id="nm" className="input" value={nm.name} onChange={e => setNm({ ...nm, name: e.target.value })} aria-invalid={!!errs.name} /></Field>
      <Field id="np" label="Proyecto (opcional)"><input id="np" className="input" value={nm.project} onChange={e => setNm({ ...nm, project: e.target.value })} /></Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => setNewOpen(false)}>Cancelar</button><button className="btn primary">Crear</button></div></form></Modal>}
    {del && col && <Confirm title="Eliminar selección" confirmLabel="Eliminar" onCancel={() => setDel(false)} onConfirm={() => { attempt(() => deleteCollection(col.id), 'Selección eliminada'); setDel(false); setCid(null); }}><p>Se eliminará «{col.name}» y sus notas privadas.</p></Confirm>}
    {req && col && <RequestModal kind={req} talents={req === 'interes' ? reqTalents : members} techs={reqTechs} title={col.project || col.name} challenge={challenge} onClose={() => setReq(null)} />}
  </div>;
}
