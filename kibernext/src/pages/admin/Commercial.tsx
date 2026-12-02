import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAppState } from '../../services/store';
import { updatePlan, updateContact, updateNotifyEmail } from '../../services/api';
import { can } from '../../domain/permissions';
import { summarizePlan, validatePlan } from '../../domain/commercial';
import { PageHead, attempt, NotImplemented, Field } from '../../components/ui';

export default function Commercial() {
  const s = useAppState(); const edit = can(s.session!.role, 'clients.write'); const [p, setP] = useState(s.settings.plan); const [nm, setNm] = useState(s.settings.notifyEmail); const [nme, setNme] = useState(''); const [ch, setCh] = useState(s.settings.contact); const [che, setChe] = useState<Record<string, string>>({}); const err = validatePlan(p); const ps = summarizePlan(p, Math.max(p.minMonths, 6));
  const setD = (i: number, pct: number) => setP({ ...p, discounts: p.discounts.map((d, k) => (k === i ? { ...d, pct } : d)) });
  return <div className="stack" style={{ '--gap': '18px' } as React.CSSProperties}>
    <PageHead eyebrow="Gestión comercial" title="Condiciones de lanzamiento">Lo que ve el cliente en la landing y en su Excel. Son solo porcentajes de descuento por mes sobre la tarifa que acuerde Comercial: no se publican tarifas ni se muestran precios por persona.</PageHead>
    <form className="card stack" noValidate onSubmit={e => { e.preventDefault(); attempt(() => updatePlan(p), 'Condiciones publicadas en la landing'); }}>
      <Field id="mm" label="Permanencia mínima (meses)"><input id="mm" className="input" type="number" min={1} max={36} disabled={!edit} value={p.minMonths} onChange={e => setP({ ...p, minMonths: Number(e.target.value) })} style={{ maxWidth: 160 }} /></Field>
      <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><b className="small">Descuento por mes</b>
        {p.discounts.map((d, i) => <div className="row" key={i}><label className="small" htmlFor={`d${i}`} style={{ width: 60 }}>Mes {d.month}</label><input id={`d${i}`} className="input" type="number" min={0} max={100} disabled={!edit} value={d.pct} onChange={e => setD(i, Number(e.target.value))} style={{ maxWidth: 120 }} /><span className="muted">%</span>{edit && <button type="button" className="btn sm ghost" aria-label={`Quitar mes ${d.month}`} onClick={() => setP({ ...p, discounts: p.discounts.filter((_, k) => k !== i).map((x, k) => ({ ...x, month: k + 1 })) })}><Trash2 size={14} /></button>}</div>)}
        {edit && p.discounts.length < 12 && <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setP({ ...p, discounts: [...p.discounts, { month: p.discounts.length + 1, pct: 0 }] })}><Plus size={14} />Agregar mes</button>}</div>
      <Field id="nt" label="Nota visible al cliente"><textarea id="nt" className="textarea" style={{ minHeight: 70 }} disabled={!edit} value={p.note} onChange={e => setP({ ...p, note: e.target.value })} /></Field>
      <div className="card soft flat small">Vista previa a {Math.max(p.minMonths, 6)} meses: descuento promedio <b>{ps.avgPct}%</b> · equivale a <b>{ps.freeEquivalent}</b> mes(es) sin costo.</div>
      {err && <div className="err" role="alert">{err}</div>}
      {edit ? <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary" disabled={!!err}>Publicar condiciones</button></div> : <p className="small muted">Tu rol puede ver las condiciones pero no editarlas.</p>}
    </form>
    <form className="card stack" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => updateContact(ch), 'Canal de contacto publicado'); setChe(r.ok ? {} : r.errors); }}><h2 className="h3">Canal de contacto de Kibernum</h2><p className="small muted">Es lo que ve el cliente al pulsar «Contactar a Kibernum». Es un canal de Kibernum: nunca se muestran datos de contacto de los profesionales.</p>
      <Field id="cl" label="Nombre del canal" error={che.label}><input id="cl" className="input" disabled={!edit} value={ch.label} onChange={e => setCh({ ...ch, label: e.target.value })} aria-invalid={!!che.label} /></Field>
      <Field id="cd" label="Indicaciones al cliente"><textarea id="cd" className="textarea" style={{ minHeight: 70 }} disabled={!edit} value={ch.detail} onChange={e => setCh({ ...ch, detail: e.target.value })} /></Field>
      <Field id="ch" label="Enlace (opcional)" hint="https://…, mailto: o tel:" error={che.href}><input id="ch" className="input" disabled={!edit} value={ch.href} onChange={e => setCh({ ...ch, href: e.target.value })} aria-invalid={!!che.href} /></Field>
      {edit && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary">Publicar canal</button></div>}</form>
    <form className="card stack" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => updateNotifyEmail(nm), 'Buzón de solicitudes actualizado'); setNme(r.ok ? '' : (r.errors.email ?? '')); }}><h2 className="h3">Buzón que recibe las solicitudes de entrevista</h2><p className="small muted">Cada solicitud de «Agenda tu cita» genera un correo a esta dirección con los perfiles (por código), las dos opciones de horario y el contacto del cliente. En el prototipo el envío es simulado.</p>
      <Field id="nm" label="Correo de Kibernum" error={nme} hint="Hoy es un correo de relleno (.invalid): reemplázalo por el real cuando lo tengas."><input id="nm" type="email" className="input" disabled={!edit} value={nm} onChange={e => setNm(e.target.value)} aria-invalid={!!nme} /></Field>{edit && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary">Guardar buzón</button></div>}</form>
    <NotImplemented><b>Pendiente de confirmar con Comercial:</b> los porcentajes por defecto (50 % / 25 % / 10 %) son un ejemplo. Aún no hay cálculo de tarifas ni propuesta comercial automática.</NotImplemented>
  </div>;
}
