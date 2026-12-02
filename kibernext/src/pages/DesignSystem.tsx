import { useMemo, useState } from 'react';
import { Link } from '../components/nav';
import { Search, Plus, Check } from 'lucide-react';
import { getState } from '../services/store';
import { toClientView } from '../domain/clientView';
import { TalentCard } from '../components/TalentCard';
import { LevelBar } from '../components/ui';

const COLORS: [string, string, string][] = [
  ['--ink', '#0E0F0C', 'Texto principal, botón primario'], ['--ink-2', '#44473F', 'Texto secundario'], ['--ink-3', '#62665E', 'Texto de apoyo (≥4.5:1)'], ['--line', '#E6E7E2', 'Bordes delicados'], ['--bg-soft', '#F7F7F4', 'Superficies suaves'], ['--bg-sunk', '#F1F1ED', 'Pistas, fondos hundidos'],
  ['--accent', '#0E7A54', 'Verde: acción, validado, avance'], ['--accent-soft', '#E6F4ED', 'Verde suave'], ['--lilac', '#6A4BC4', 'Lila: IA, demostración, foco'], ['--lilac-soft', '#F0ECFB', 'Lila suave'], ['--warn', '#8F5600', 'Atención'], ['--danger', '#B3261E', 'Error / riesgo'],
];
type Frame = { name: string; path: string; as?: string; w: number; h: number; scale: number };
const FRAMES: { group: string; frames: Frame[] }[] = [
  { group: 'Experiencia cliente · escritorio (1280)', frames: [
    { name: 'Home', path: '/', w: 1280, h: 900, scale: 0.42 }, { name: 'Talent Explorer', path: '/explorar', as: 'cliente', w: 1280, h: 900, scale: 0.42 }, { name: 'Talent Passport', path: '/talento/p-01', as: 'cliente', w: 1280, h: 900, scale: 0.42 },
    { name: 'Talent DNA', path: '/capacidades', as: 'cliente', w: 1280, h: 900, scale: 0.42 }, { name: 'AI Concierge', path: '/concierge?q=Java%20y%20Oracle%20para%20banca', as: 'cliente', w: 1280, h: 900, scale: 0.42 }, { name: 'Build Your Squad', path: '/equipo', as: 'cliente', w: 1280, h: 900, scale: 0.42 } ] },
  { group: 'Experiencia cliente · móvil (390)', frames: [
    { name: 'Home', path: '/', w: 390, h: 844, scale: 0.55 }, { name: 'Explorer', path: '/explorar', as: 'cliente', w: 390, h: 844, scale: 0.55 }, { name: 'Passport', path: '/talento/p-01', as: 'cliente', w: 390, h: 844, scale: 0.55 }, { name: 'Selecciones', path: '/selecciones', as: 'cliente', w: 390, h: 844, scale: 0.55 }, { name: 'Squad', path: '/equipo', as: 'cliente', w: 390, h: 844, scale: 0.55 } ] },
  { group: 'Tablet (820)', frames: [ { name: 'Explorer', path: '/explorar', as: 'cliente', w: 820, h: 1000, scale: 0.5 }, { name: 'Dashboard', path: '/control', as: 'sm', w: 820, h: 1000, scale: 0.5 } ] },
  { group: 'Control Center · escritorio', frames: [
    { name: 'Dashboard', path: '/control', as: 'sm', w: 1280, h: 900, scale: 0.42 }, { name: 'Pipeline', path: '/control/pipeline', as: 'ta', w: 1280, h: 900, scale: 0.42 }, { name: 'Profesionales', path: '/control/profesionales', as: 'ta', w: 1280, h: 900, scale: 0.42 },
    { name: 'Importación', path: '/control/importar', as: 'sm', w: 1280, h: 900, scale: 0.42 }, { name: 'Costos (solo Service Manager)', path: '/control/costos', as: 'sm', w: 1280, h: 900, scale: 0.42 }, { name: 'Talent Radar', path: '/control/radar', as: 'ta', w: 1280, h: 900, scale: 0.42 } ] },
  { group: 'Portal del profesional', frames: [ { name: 'My Next Challenge (escritorio)', path: '/profesional', as: 'profesional', w: 1280, h: 900, scale: 0.42 }, { name: 'Privacidad (móvil)', path: '/profesional/privacidad', as: 'profesional', w: 390, h: 844, scale: 0.55 } ] },
];

export default function DesignSystem() {
  const t = useMemo(() => toClientView(getState().professionals[0]), []);
  const base = typeof location !== 'undefined' ? location.href.split('#')[0] : ''; const canFrame = /^(https?|file):/.test(base);
  const [live, setLive] = useState<string[]>([]);
  return <div style={{ background: '#e9e9e4', minHeight: '100vh' }}>
    <div className="container" style={{ padding: '32px var(--gutter) 64px' }}>
      <div className="row between"><div><div className="eyebrow">Kibernum · Sistema de diseño v0.1</div><h1 className="h1">Fundamentos, componentes y pantallas</h1><p className="muted" style={{ maxWidth: 70 + 'ch', marginTop: 8 }}>Referencia para construir toda la herramienta. Los tokens están en <code>src/styles/app.css</code> y se pueden ajustar al sistema de marca oficial de Kibernum sin tocar los componentes.</p></div><Link className="btn" to="/">Volver a la app</Link></div>

      <Board title="1 · Principios visuales"><div className="grid c4">{[['Personas primero', 'Lenguaje afirmativo; sin rankings, estrellas ni puntajes.'], ['Editorial y sereno', 'Mucho espacio en blanco, jerarquía clara, bordes finos.'], ['Explicable', 'Siempre mostramos por qué: evidencia, validado vs. autodeclarado.'], ['Accesible', 'WCAG 2.2 AA: contraste, foco visible, objetivos ≥ 32–40 px, reduce movimiento.']].map(([a, b]) => <div className="card flat" key={a}><b>{a}</b><p className="small muted" style={{ marginTop: 6 }}>{b}</p></div>)}</div></Board>

      <Board title="2 · Color"><div className="grid c4">{COLORS.map(([v, hex, use]) => <div key={v} className="card flat" style={{ padding: 0, overflow: 'hidden' }}><div style={{ height: 64, background: `var(${v})`, borderBottom: '1px solid var(--line)' }} /><div style={{ padding: 12 }}><b className="small">{v}</b><div className="tiny muted">{hex} · {use}</div></div></div>)}</div></Board>

      <Board title="3 · Tipografía (Inter / Geist)"><div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}>
        <div className="display" style={{ fontSize: 56 }}>Display 56 / 700</div><div className="h1">Título H1 40 / 650</div><div className="h2">Título H2 28 / 650</div><div className="h3">Título H3 18 / 650</div><p className="lead">Lead 20: texto introductorio claro y breve.</p><p>Cuerpo 15 / 400: lenguaje afirmativo, constructivo, humano y profesional.</p><p className="small muted">Apoyo 13 / 400 · <span className="eyebrow">Eyebrow 12 · mayúsculas · +8%</span></p></div></Board>

      <Board title="4 · Espaciado, radios y sombras"><div className="row" style={{ gap: 18, alignItems: 'flex-end' }}>
        {[4, 8, 12, 16, 24, 32, 48].map(n => <div key={n} className="center" style={{ textAlign: 'center' }}><div style={{ width: n, height: n, background: 'var(--accent)', borderRadius: 3, margin: '0 auto' }} /><div className="tiny muted" style={{ marginTop: 4 }}>{n}</div></div>)}
        <div className="card" style={{ borderRadius: 9 }}>radio 9</div><div className="card" style={{ borderRadius: 14 }}>radio 14</div><div className="card" style={{ borderRadius: 999, padding: '10px 22px' }}>pill</div><div className="card" style={{ boxShadow: 'var(--shadow-2)' }}>sombra elevada</div></div></Board>

      <Board title="5 · Componentes (reales)"><div className="stack" style={{ '--gap': '22px' } as React.CSSProperties}>
        <Row label="Botones"><button className="btn primary">Primario</button><button className="btn accent">Acento</button><button className="btn">Secundario</button><button className="btn ghost">Fantasma</button><button className="btn danger">Peligro</button><button className="btn" disabled>Deshabilitado</button><button className="btn sm">Pequeño</button><button className="btn lg primary">Grande</button></Row>
        <Row label="Chips y etiquetas"><button className="chip" aria-pressed="false">Java</button><button className="chip" aria-pressed="true">Spring Boot</button><span className="tag">Neutra</span><span className="tag green">Validado</span><span className="tag lilac">En formación</span><span className="tag info">Coincidencia parcial</span><span className="tag warn">Por validar</span><span className="tag danger">Prioridad alta</span><span className="demo-tag">Demostración</span></Row>
        <Row label="Campos"><div style={{ width: 240 }} className="field"><label htmlFor="d1">Nombre</label><input id="d1" className="input" defaultValue="Texto" /></div><div style={{ width: 240 }} className="field"><label htmlFor="d2">Con error</label><input id="d2" className="input" aria-invalid="true" defaultValue="" /><span className="err">Indica el rol que buscas.</span></div><div className="searchbar" style={{ width: 320, boxShadow: 'none' }}><Search size={18} style={{ alignSelf: 'center', marginLeft: 8 }} aria-hidden /><input placeholder="¿Qué quieres construir hoy?" aria-label="Buscador" /></div></Row>
        <Row label="Alertas"><div className="alert info" style={{ width: 300 }}>Información</div><div className="alert ok" style={{ width: 300 }}><Check size={16} />Éxito</div><div className="alert warn" style={{ width: 300 }}>Atención</div><div className="alert danger" style={{ width: 300 }}>Error</div><div className="alert lilac" style={{ width: 300 }}>Demostración / IA</div></Row>
        <Row label="Niveles de dominio"><div style={{ width: 200 }}><LevelBar level="Experiencia práctica" /><div className="tiny muted">Experiencia práctica</div></div><div style={{ width: 200 }}><LevelBar level="Dominio avanzado" /><div className="tiny muted">Dominio avanzado</div></div><div style={{ width: 200 }}><LevelBar level="Experiencia experta" secondary /><div className="tiny muted">Secundaria · experta</div></div></Row>
        <Row label="Talent Card"><div style={{ width: 380 }}><TalentCard t={t} onSave={() => undefined} onInterest={() => undefined} /></div>
          <div className="stack" style={{ width: 300, '--gap': '12px' } as React.CSSProperties}><div className="card kpi"><div className="l">KPI</div><div className="n">42</div><div className="note">Nota de contexto</div></div><div className="card kpi north"><div className="l">North Star</div><div className="n">3</div><div className="note">Asignación iniciada</div></div><div className="kcard" style={{ cursor: 'default' }}><div className="t1">KN-101 · Nombre</div><div className="muted">Oportunidad</div><div className="tiny muted">Cliente · Responsable</div></div><button className="btn"><Plus size={14} />Agregar</button></div></Row>
        <Row label="Estado vacío"><div style={{ width: 460 }}><div className="empty"><h3>No encontramos coincidencias</h3><div className="muted">Prueba relajando un filtro o cuéntale tu desafío al Concierge.</div></div></div></Row>
      </div></Board>

      <Board title="6 · Navegación y patrones"><div className="grid c3">
        <div className="card flat"><b>Cliente</b><p className="small muted">Cabecera superior simple: Explorar talento · Capacidades · Construir un equipo · Mis selecciones · Acceso privado. En móvil, menú hamburguesa.</p></div>
        <div className="card flat"><b>Profesional</b><p className="small muted">Cabecera con 4 secciones (Mi próximo desafío, Mi perfil, Privacidad, Mi evolución). Nada de comparaciones con otras personas.</p></div>
        <div className="card flat"><b>Control Center</b><p className="small muted">Barra lateral por grupos (Operación, Gestión, Administración) filtrada por permisos; en móvil, cajón lateral.</p></div></div></Board>

      <Board title="7 · Pantallas (vivas, tres tamaños)" >
        {!canFrame ? <div className="alert warn">Las pantallas incrustadas no están disponibles en este visor. Ábrelo en un navegador (Chrome/Safari).</div> : FRAMES.map(g => <div key={g.group} style={{ marginTop: 18 }}><div className="row between" style={{ marginBottom: 10 }}><h3 className="h3">{g.group}</h3><button className="btn sm" onClick={() => setLive(live.includes(g.group) ? live.filter(x => x !== g.group) : [...live, g.group])}>{live.includes(g.group) ? 'Ocultar' : 'Cargar pantallas'}</button></div>{live.includes(g.group) &&
          <div style={{ display: 'flex', gap: 22, overflowX: 'auto', padding: '4px 4px 16px', alignItems: 'flex-start' }}>{g.frames.map(f => <figure key={f.name} style={{ margin: 0, flex: 'none' }}>
            <figcaption className="small" style={{ marginBottom: 6, fontWeight: 600 }}>{f.name} <span className="muted" style={{ fontWeight: 400 }}>· {f.w}×{f.h}</span></figcaption>
            <div style={{ width: f.w * f.scale, height: f.h * f.scale, borderRadius: 10, overflow: 'hidden', boxShadow: '0 6px 24px rgba(0,0,0,.15)', background: '#fff', border: '1px solid #cfd1ca' }}>
              <iframe title={`${g.group} · ${f.name}`} loading="lazy" src={`${base}#${f.path}${f.path.includes('?') ? '&' : '?'}${f.as ? `as=${f.as}&` : ''}preview=1`} style={{ width: f.w, height: f.h, border: 0, transform: `scale(${f.scale})`, transformOrigin: '0 0' }} /></div></figure>)}</div>}</div>)}
      </Board>
    </div></div>;
}
function Board({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) { return <section style={{ background: '#fff', borderRadius: 16, padding: 'clamp(16px,3vw,28px)', marginTop: 20, boxShadow: '0 1px 2px rgba(0,0,0,.05)' }}><div className="row between" style={{ marginBottom: 16 }}><h2 className="h2">{title}</h2>{action}</div>{children}</section>; }
function Row({ label, children }: { label: string; children: React.ReactNode }) { return <div><div className="eyebrow" style={{ marginBottom: 8 }}>{label}</div><div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>{children}</div></div>; }
