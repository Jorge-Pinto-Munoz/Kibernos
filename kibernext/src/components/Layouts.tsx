import { useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { Link, NavLink } from './nav';
import { Compass, Network, Users2, Bookmark, Sparkles, Heart, UserRound, Lock, GraduationCap, Menu, LogOut, LayoutDashboard, Users, Radar, Building2, KanbanSquare, Inbox, Upload, CalendarDays, ShieldCheck, Bell, X, ArrowLeftRight } from 'lucide-react';
import { useAppState } from '../services/store';
import { can, type Perm } from '../domain/permissions';
import { ROLE_LABEL } from '../domain/types';
import { logout, markNotificationsRead } from '../services/api';
import { Toaster, NotImplemented } from './ui';
import { useVisitor } from '../services/visitor';
import { PackageOpen, CalendarCheck } from 'lucide-react';
import { ContactModal } from './ContactModal';
import { ScheduleModal } from './ScheduleModal';

export function Guard({ perm, children }: { perm: Perm; children: ReactNode }) {
  const s = useAppState(); const loc = useLocation();
  if (!s.session) return <Navigate to="/acceso" state={{ from: loc.pathname + loc.search }} replace />;
  if (!can(s.session.role, perm)) return <div className="container section"><div className="empty"><h2 className="h2" style={{ marginBottom: 8 }}>Acceso restringido</h2><p className="muted">Tu rol («{ROLE_LABEL[s.session.role]}») no tiene permiso para ver esta sección.</p><p style={{ marginTop: 16 }}><Link className="btn" to="/acceso">Cambiar de acceso</Link></p></div></div>;
  return <>{children}</>;
}

const DemoBanner = () => <div className="demo-banner" role="note">Prototipo con <b>datos sintéticos</b><span className="long-only"> · Autenticación simulada: no apto para datos reales hasta contar con backend, RLS y revisión jurídica y de seguridad.</span><span className="short-only"> · acceso simulado</span></div>;
function SelectionBar({ onSchedule }: { onSchedule: () => void }) {
  const vis = useVisitor(); const loc = useLocation(); const n = vis.shortlist.length;
  if (!n || ['/mi-seleccion', '/comparar'].includes(loc.pathname)) return null;
  return <div className="selbar no-print" role="region" aria-label="Selección de talento"><span><b>{n}</b> perfil{n > 1 ? 'es' : ''} seleccionado{n > 1 ? 's' : ''}</span><div className="row" style={{ gap: 8, marginLeft: 'auto' }}>{n > 1 && <Link className="btn sm" to="/comparar">Comparar</Link>}<Link className="btn sm" to="/mi-seleccion"><PackageOpen />Descargar</Link><button className="btn sm primary" onClick={onSchedule}><CalendarCheck />Agendar entrevista</button></div></div>;
}
function BottomNav({ items, label }: { items: { to: string; label: string; icon: ReactNode; end?: boolean; badge?: number }[]; label: string }) {
  return <nav className="bnav" aria-label={label}>{items.map(i => <NavLink key={i.to} to={i.to} end={i.end}>{i.icon}<span>{i.label}</span>{!!i.badge && <span className="badge-count">{i.badge}</span>}</NavLink>)}</nav>;
}

function SessionMenu() {
  const s = useAppState(); const nav = useNavigate();
  if (!s.session) return <Link className="btn sm primary" to="/acceso">Acceso privado</Link>;
  const home = s.session.role === 'cliente' ? '/explorar' : s.session.role === 'profesional' ? '/profesional' : '/control';
  return <div className="row" style={{ gap: 8 }}>
    <Link className="btn sm" to={home}>{s.session.role === 'cliente' ? s.session.name.replace(' (demo)', '') : ROLE_LABEL[s.session.role]}</Link>
    <Link className="btn sm ghost" to="/acceso" aria-label="Cambiar de acceso"><ArrowLeftRight size={15} /></Link>
    <button className="btn sm ghost" onClick={() => { logout(); nav('/'); }} aria-label="Cerrar sesión"><LogOut size={15} /></button>
  </div>;
}

export function ClientLayout() {
  const [open, setOpen] = useState(false); const [talk, setTalk] = useState(false); const [sched, setSched] = useState(false); const viewing = useMatch('/talento/:id')?.params.id;
  const s = useAppState(); const vis = useVisitor(); const nSel = vis.shortlist.length;
  const links: [string, string][] = [['/explorar', 'Perfiles'], ['/capacidades', 'Mapa de capacidades'], ['/equipo', 'Armar un equipo'], ['/mi-seleccion', 'Mi selección']];
  return <>
    <a className="skip" href="#main">Saltar al contenido</a>
    <header className="hdr"><div className="container hdr-in">
      <Link to="/" className="brand" aria-label="Kibernum, inicio"><span>Kibernum</span></Link>
      <nav className={`nav${open ? ' open' : ''}`} aria-label="Principal" onClick={() => setOpen(false)}>
        {links.map(([to, l]) => <NavLink key={to} to={to}>{l}{to === '/mi-seleccion' && nSel > 0 && <span className="badge-count">{nSel}</span>}</NavLink>)}
        <NavLink to="/concierge">Cuéntanos tu desafío</NavLink>
        <button className="navbtn" onClick={() => setSched(true)}>Agendar entrevista</button><button className="navbtn" onClick={() => setTalk(true)}>Contactar a Kibernum</button>
      </nav>
      <div className="hdr-actions row" style={{ marginLeft: 'auto', gap: 8 }}>{s.session && <SessionMenu />}<button className="btn sm primary" onClick={() => setSched(true)}>Agendar entrevista</button></div>
      <button className="btn ghost icon-btn burger" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
    </div></header>
    <main id="main" tabIndex={-1} className="client-main"><Outlet /></main>
    <SelectionBar onSchedule={() => setSched(true)} />
    <BottomNav label="Navegación principal" items={[{ to: '/explorar', label: 'Perfiles', icon: <Compass size={22} aria-hidden /> }, { to: '/concierge', label: 'Mi desafío', icon: <Sparkles size={22} aria-hidden /> }, { to: '/equipo', label: 'Equipo', icon: <Users2 size={22} aria-hidden /> }, { to: '/mi-seleccion', label: 'Selección', icon: <Bookmark size={22} aria-hidden />, badge: nSel }]} />
    <footer className="footer"><div className="container row between"><div>Kibernum · <i>El talento sigue avanzando.</i><br />Prototipo de demostración · perfiles, empresas y cifras ficticios.</div><div className="small row" style={{ gap: 14 }}><Link to="/acceso" className="tlink">Acceso equipo Kibernum</Link><Link to="/diseno" className="tlink">Sistema de diseño</Link></div></div></footer>
    {talk && <ContactModal onClose={() => setTalk(false)} />}
    {sched && <ScheduleModal preselect={viewing ? [viewing] : undefined} onClose={() => setSched(false)} />}
    <Toaster />
  </>;
}

export function ProLayout() {
  const s = useAppState(); const nav = useNavigate();
  const unread = s.notifications.filter(n => n.to === s.session?.userId && !n.read).length;
  const links: [string, string][] = [['/profesional', 'Mi próximo desafío'], ['/profesional/perfil', 'Mi perfil'], ['/profesional/privacidad', 'Privacidad y consentimiento'], ['/profesional/aprendizaje', 'Mi evolución']];
  return <>
    <a className="skip" href="#main">Saltar al contenido</a><DemoBanner />
    <header className="hdr"><div className="container hdr-in">
      <Link to="/profesional" className="brand"><span>Kibernum</span><small>My Next Challenge</small></Link>
      <nav className="nav" aria-label="Portal del profesional">{links.map(([to, l]) => <NavLink end={to === '/profesional'} key={to} to={to}>{l}</NavLink>)}</nav>
      <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
        {unread > 0 && <button className="btn sm ghost" onClick={() => markNotificationsRead(s.session!.userId)} aria-label={`${unread} notificaciones sin leer. Marcar como leídas`}><Bell size={15} /><span className="badge-count">{unread}</span></button>}
        <button className="btn sm ghost" onClick={() => { logout(); nav('/'); }} aria-label="Cerrar sesión"><LogOut size={15} /></button>
      </div>
    </div></header>
    <main id="main" tabIndex={-1}><Outlet /></main>
    <BottomNav label="Portal del profesional" items={[{ to: '/profesional', label: 'Mi desafío', icon: <Heart size={22} aria-hidden />, end: true, badge: unread }, { to: '/profesional/perfil', label: 'Perfil', icon: <UserRound size={22} aria-hidden /> }, { to: '/profesional/privacidad', label: 'Privacidad', icon: <Lock size={22} aria-hidden /> }, { to: '/profesional/aprendizaje', label: 'Evolución', icon: <GraduationCap size={22} aria-hidden /> }]} /><Toaster />
  </>;
}

export function AdminLayout() {
  const s = useAppState(); const nav = useNavigate(); const [open, setOpen] = useState(false); const role = s.session!.role;
  const items: { to: string; label: string; icon: ReactNode; perm: Perm; grp: string }[] = [
    { to: '/control', label: 'Dashboard', icon: <LayoutDashboard size={16} />, perm: 'dashboard.view', grp: 'Operación' },
    { to: '/control/pipeline', label: 'Pipeline de reubicación', icon: <KanbanSquare size={16} />, perm: 'pipeline.read', grp: 'Operación' },
    { to: '/control/solicitudes', label: 'Solicitudes', icon: <Inbox size={16} />, perm: 'requests.triage', grp: 'Operación' },
    { to: '/control/radar', label: 'Talent Radar', icon: <Radar size={16} />, perm: 'radar.use', grp: 'Operación' },
    { to: '/control/profesionales', label: 'Profesionales', icon: <Users size={16} />, perm: 'professionals.read', grp: 'Gestión' },
    { to: '/control/importar', label: 'Importar Excel / CSV', icon: <Upload size={16} />, perm: 'import.run', grp: 'Gestión' },
    { to: '/control/clientes', label: 'Clientes', icon: <Building2 size={16} />, perm: 'clients.read', grp: 'Gestión' },
    { to: '/control/comercial', label: 'Condiciones comerciales', icon: <Building2 size={16} />, perm: 'clients.read', grp: 'Gestión' },
    { to: '/control/opportunity-day', label: 'Talent Opportunity Day', icon: <CalendarDays size={16} />, perm: 'clients.read', grp: 'Gestión' },
    { to: '/control/costos', label: 'Costos y rentabilidad', icon: <ShieldCheck size={16} />, perm: 'costs.view', grp: 'Administración' },
    { to: '/control/auditoria', label: 'Auditoría y seguridad', icon: <ShieldCheck size={16} />, perm: 'audit.view', grp: 'Administración' },
  ];
  const visible = items.filter(i => can(role, i.perm)); const groups = [...new Set(visible.map(i => i.grp))];
  const unread = s.notifications.filter(n => n.to === s.session!.userId && !n.read).length;
  const quick = visible.filter(i => ['/control', '/control/pipeline', '/control/solicitudes', '/control/profesionales'].includes(i.to)).slice(0, 4);
  return <>
    <a className="skip" href="#main">Saltar al contenido</a>
    <div className="shell">
      <aside className={`side${open ? ' open' : ''}`} aria-label="Navegación del Control Center" onClick={() => setOpen(false)}>
        <Link to="/control" className="brand" style={{ padding: '4px 12px 8px' }}><span>Kibernum</span><small>Control Center</small></Link>
        <div className="row" style={{ padding: '0 12px 6px' }}><span className="tag lilac">{ROLE_LABEL[role]}</span></div>
        {groups.map(g => <div key={g}><div className="grp">{g}</div>{visible.filter(i => i.grp === g).map(i => <NavLink end={i.to === '/control'} key={i.to} to={i.to}>{i.icon}{i.label}</NavLink>)}</div>)}
        <div className="grp">Sesión</div>
        <Link to="/acceso"><ArrowLeftRight size={16} />Cambiar de acceso</Link>
        <Link to="/explorar">Vista de cliente (previsualizar)</Link>
        <button className="sidebtn" onClick={() => { logout(); nav('/'); }}><LogOut size={16} />Cerrar sesión</button>
      </aside>
      <div>
        <div className="topbar-mob"><button className="btn ghost icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menú"><Menu size={20} /></button><b>Kibernum · Control Center</b></div>
        <div className="demo-banner" role="note">Prototipo con datos sintéticos · {s.session!.name} · <span className="long-only"> · Los permisos del prototipo se aplican en la capa de servicios del navegador; en producción, en backend y base de datos (RLS).</span>{unread > 0 && <> · <button className="btn sm ghost" onClick={() => markNotificationsRead(s.session!.userId)} aria-label={`${unread} notificaciones sin leer. Marcar como leídas`}>🔔 {unread} · marcar leídas</button></>}</div>
        <main id="main" tabIndex={-1} className="main"><Outlet /></main>
      </div>
    </div>
    <nav className="bnav" aria-label="Control Center">{quick.map(i => <NavLink key={i.to} to={i.to} end={i.to === '/control'}>{i.icon}<span>{i.label.split(' ')[0]}</span></NavLink>)}<button onClick={() => setOpen(true)} aria-label="Abrir menú completo"><Menu size={22} aria-hidden /><span>Más</span></button></nav><Toaster />
  </>;
}
export { NotImplemented };
