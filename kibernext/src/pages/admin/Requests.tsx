import { useState } from 'react';
import { Link } from '../../components/nav';
import { useAppState } from '../../services/store';
import { convertRequest, setRequestStatus } from '../../services/api';
import { USERS } from '../../data/seed';
import { PageHead, Modal, Field, attempt, fmtDate, Empty, MultiChips } from '../../components/ui';
import { ALL_TECH_NAMES } from '../../domain/taxonomy';
import { SENIORITIES, type ClientRequest, type Seniority } from '../../domain/types';
import { can } from '../../domain/permissions';

const TYPE: Record<ClientRequest['type'], string> = { conversacion: 'Conversación', interes: 'Interés en perfiles', squad: 'Evaluación de squad', concierge: 'Desde Concierge' };
export default function Requests() {
  const s = useAppState(); const [f, setF] = useState<string[]>([]); const [conv, setConv] = useState<ClientRequest | null>(null);
  const [form, setForm] = useState({ mandatory: '', desirable: '', seniority: '' as '' | Seniority, role: '', owner: 'u-ta1' }); const [errs, setErrs] = useState<Record<string, string>>({});
  const canConvert = can(s.session!.role, 'opportunities.write'); const statuses = ['Nueva', 'En revisión', 'Convertida en oportunidad', 'Descartada'];
  const list = s.requests.filter(r => !f.length || f.includes(r.status));
  const open = (r: ClientRequest) => { setConv(r); setErrs({}); setForm({ mandatory: r.techs.join(', '), desirable: '', seniority: '', role: r.details?.role ?? '', owner: r.assignedTo ?? 'u-ta1' }); };
  const submit = () => { if (!conv) return; const r = attempt(() => convertRequest(conv.id, { mandatory: form.mandatory.split(',').map(x => x.trim()).filter(Boolean), desirable: form.desirable.split(',').map(x => x.trim()).filter(Boolean), seniority: form.seniority || undefined, role: form.role || undefined, owner: form.owner }), 'Oportunidad creada y profesionales vinculados al pipeline'); if (r.ok) setConv(null); else setErrs(r.errors); };
  return <div className="stack" style={{ '--gap': '18px' } as React.CSSProperties}>
    <PageHead eyebrow="Solicitudes de clientes" title="Bandeja de Talent Acquisition">Las solicitudes llegan con interés del cliente. Talent Acquisition las valida, crea la oportunidad y vincula a los profesionales; recién entonces la persona conoce la oportunidad y decide.</PageHead>
    <MultiChips label="Filtrar por estado" options={statuses} value={f} onChange={setF} />
    {list.length === 0 ? <Empty title="No hay solicitudes con este filtro" /> : <div className="stack" style={{ '--gap': '12px' } as React.CSSProperties}>{list.map(r => { const co = s.companies.find(c => c.id === r.companyId)!; const o = s.opportunities.find(x => x.id === r.opportunityId); return <article className="card stack" style={{ '--gap': '8px' } as React.CSSProperties} key={r.id}>
      <div className="row between"><div><b>{r.title}</b> <span className="tag">{TYPE[r.type]}</span></div><span className={`tag ${r.status === 'Nueva' ? 'info' : r.status === 'Convertida en oportunidad' ? 'green' : r.status === 'Descartada' ? '' : 'warn'}`}>{r.status}</span></div>
      <div className="small muted">{co.name} · {r.contactName} · {fmtDate(r.createdAt)}{r.assignedTo && ` · asignada a ${USERS.find(u => u.id === r.assignedTo)?.name}`}</div>
      <p>{r.challenge}</p>
      <div className="row" style={{ gap: 6 }}>{r.techs.map(t => <span className="tag green" key={t}>{t}</span>)}{r.professionalIds.map(id => { const p = s.professionals.find(x => x.id === id)!; return <span className="tag lilac" key={id}>{p.code}</span>; })}</div>
      {r.details && <div className="small muted">Rol: {r.details.role} · {r.details.modality} · {r.details.location} · inicio {r.details.startDate}</div>}
      <div className="row">{o ? <Link className="btn sm" to="/control/pipeline">Ver en pipeline: {o.title}</Link> : canConvert && r.status !== 'Descartada' && <button className="btn sm accent" onClick={() => open(r)}>Validar y crear oportunidad</button>}
        {r.status === 'Nueva' && <button className="btn sm" onClick={() => attempt(() => setRequestStatus(r.id, 'En revisión', s.session!.userId.startsWith('u-') ? s.session!.userId : undefined), 'Solicitud en revisión')}>Tomar</button>}
        {!o && r.status !== 'Descartada' && <button className="btn sm danger" onClick={() => attempt(() => setRequestStatus(r.id, 'Descartada'), 'Solicitud descartada')}>Descartar</button>}</div>
    </article>; })}</div>}
    {conv && <Modal title="Validar solicitud y crear oportunidad" onClose={() => setConv(null)} wide><form className="stack" noValidate onSubmit={e => { e.preventDefault(); submit(); }}>
      <p className="small muted">Se creará la oportunidad para {s.companies.find(c => c.id === conv.companyId)?.name} y los {conv.professionalIds.length} perfiles de interés quedarán en «Pendiente de validación».</p>
      <Field id="cm" label="Capacidades obligatorias (coma)" error={errs.mandatory}><input id="cm" className="input" list="tl2" value={form.mandatory} onChange={e => setForm({ ...form, mandatory: e.target.value })} aria-invalid={!!errs.mandatory} /><datalist id="tl2">{ALL_TECH_NAMES.map(t => <option key={t} value={t} />)}</datalist></Field>
      <div className="grid c2"><Field id="cd" label="Deseables (coma)"><input id="cd" className="input" list="tl2" value={form.desirable} onChange={e => setForm({ ...form, desirable: e.target.value })} /></Field><Field id="cr" label="Rol" error={errs.role}><input id="cr" className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} aria-invalid={!!errs.role} /></Field>
        <Field id="cs" label="Seniority requerido"><select id="cs" className="select" value={form.seniority} onChange={e => setForm({ ...form, seniority: e.target.value as Seniority })}><option value="">Sin requisito</option>{SENIORITIES.map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field id="co" label="Responsable"><select id="co" className="select" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })}>{USERS.filter(u => u.role === 'talent_acquisition').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field></div>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={() => setConv(null)}>Cancelar</button><button className="btn accent">Crear oportunidad</button></div></form></Modal>}
  </div>;
}
