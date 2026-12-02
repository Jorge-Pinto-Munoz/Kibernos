import { PageHead, NotImplemented } from '../../components/ui';
const THEMES = ['Modernización de aplicaciones', 'Automatización y calidad', 'Data & AI', 'Cloud e infraestructura', 'Arquitectura tecnológica'];
export default function OppDay() {
  return <div className="stack" style={{ '--gap': '18px' } as React.CSSProperties}>
    <PageHead eyebrow="Talent Opportunity Day · Fase 3" title="Encuentros privados entre clientes y especialistas">Sección preparada para una segunda etapa.</PageHead>
    <NotImplemented><b>No implementado en este prototipo.</b> Aquí se podrán configurar sesiones temáticas, invitar participantes, gestionar agendas y registrar las oportunidades derivadas. Lo que sigue es solo la estructura prevista, sin funcionalidad.</NotImplemented>
    <div className="grid auto">{THEMES.map(t => <div className="card flat stack" style={{ '--gap': '8px' } as React.CSSProperties} key={t}><b>{t}</b><div className="small muted">Sesión temática · invitados · agenda · oportunidades derivadas</div><button className="btn sm" disabled aria-disabled>Próximamente</button></div>)}</div>
  </div>;
}
