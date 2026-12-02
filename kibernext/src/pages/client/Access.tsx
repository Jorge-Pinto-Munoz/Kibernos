import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAppState } from '../../services/store';
import { demoPersonas, login } from '../../services/api';
import { resetDemo } from '../../services/store';
import { attempt, Confirm, toast } from '../../components/ui';
import { ROLE_LABEL, type Role } from '../../domain/types';

const STAFF_DESC: Record<string, string> = {
  service_manager: 'Vista ejecutiva, indicadores y seguimiento integral.', delivery: 'Acompañamiento, disponibilidad y coordinación de reubicación.', talent_acquisition: 'Caracterización, validación, matching y gestión de oportunidades.',
  delivery_support: 'Calidad de datos, importaciones y reportería.', comercial: 'Clientes, solicitudes y levantamiento de oportunidades.', admin: 'Seguridad, usuarios, permisos y auditoría.',
};

export default function Access() {
  const s = useAppState(); const nav = useNavigate(); const loc = useLocation(); const from = (loc.state as { from?: string } | null)?.from;
  const p = demoPersonas(); const [pro, setPro] = useState(p.professionals[0]?.id ?? ''); const [reset, setReset] = useState(false);
  const enter = (role: Role, ref?: string, dest?: string) => { const r = attempt(() => login(role, ref)); if (r.ok) nav(from && role === 'cliente' ? from : dest ?? '/'); };
  return <div className="container section stack" style={{ '--gap': '32px' } as React.CSSProperties}>
    <div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}><div className="eyebrow">Acceso privado</div><h1 className="h1">Elige cómo quieres recorrer KiberNext</h1>
      <div className="alert warn" role="note"><ShieldAlert size={18} aria-hidden style={{ flex: 'none', marginTop: 2 }} /><div><b>Autenticación simulada.</b> Este prototipo permite entrar con cualquier perfil para demostrar la experiencia. En producción el acceso será por invitación con autenticación segura (Supabase Auth / SSO corporativo), permisos por rol aplicados en backend y Row Level Security.</div></div>
      {s.session && <div className="alert info">Sesión activa: <b>{s.session.name}</b> ({ROLE_LABEL[s.session.role]}).</div>}
    </div>

    <section aria-labelledby="a-cl" className="stack"><h2 id="a-cl" className="h2">Experiencia cliente</h2><p className="muted small">Cada cliente solo ve sus propias selecciones y solicitudes (aislamiento por organización).</p>
      <div className="grid auto">{p.clients.map(({ company, contact }) => <button key={company.id} className="card hover" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => enter('cliente', company.id, '/explorar')}><div className="row between"><b>{company.name}</b><span className="tag">{company.sector}</span></div><div className="small muted" style={{ marginTop: 6 }}>{contact.name} · {contact.title}</div></button>)}</div></section>

    <section aria-labelledby="a-pro" className="stack"><h2 id="a-pro" className="h2">Experiencia profesional · My Next Challenge</h2>
      <div className="card row"><div className="field grow" style={{ minWidth: 220 }}><label htmlFor="pro-sel">Profesional (ficticio)</label><select id="pro-sel" className="select" value={pro} onChange={e => setPro(e.target.value)}>{p.professionals.map(x => <option key={x.id} value={x.id}>{x.code} · {x.name} · {x.status}</option>)}</select></div><button className="btn accent" onClick={() => enter('profesional', pro, '/profesional')}>Entrar al portal</button></div></section>

    <section aria-labelledby="a-st" className="stack"><h2 id="a-st" className="h2">Centro de operaciones · KiberNext Control Center</h2>
      <div className="grid auto">{p.staff.map(u => <button key={u.id} className="card hover" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => enter(u.role, u.id, '/control')}><div className="row between"><b>{ROLE_LABEL[u.role]}</b><span className="tag lilac">{u.name.replace(' (demo)', '')}</span></div><div className="small muted" style={{ marginTop: 6 }}>{STAFF_DESC[u.role]}</div></button>)}</div></section>

    <section className="card soft row between"><div><b>Datos de demostración</b><div className="small muted">Los cambios se guardan en este navegador (localStorage). Puedes volver al estado inicial cuando quieras.</div></div><button className="btn danger" onClick={() => setReset(true)}>Restablecer demo</button></section>
    {reset && <Confirm title="Restablecer datos de demostración" confirmLabel="Restablecer" onCancel={() => setReset(false)} onConfirm={() => { resetDemo(); setReset(false); toast('Datos de demostración restablecidos'); }}><p>Se perderán selecciones, solicitudes y cambios realizados en el prototipo en este navegador.</p></Confirm>}
  </div>;
}
