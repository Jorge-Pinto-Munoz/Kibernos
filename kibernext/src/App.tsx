import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AdminLayout, ClientLayout, Guard, ProLayout } from './components/Layouts';
import Home from './pages/client/Home';
import Access from './pages/client/Access';
import Explorer from './pages/client/Explorer';
import Passport from './pages/client/Passport';
import Capabilities from './pages/client/Capabilities';
import Concierge from './pages/client/Concierge';
import Squad from './pages/client/Squad';
import Shortlist from './pages/client/Shortlist';
import Compare from './pages/client/Compare';
import Commercial from './pages/admin/Commercial';
import ProHome from './pages/pro/ProHome';
import { ProProfile, ProPrivacy, ProLearning } from './pages/pro/ProPages';
import Dashboard from './pages/admin/Dashboard';
import Pipeline from './pages/admin/Pipeline';
import Requests from './pages/admin/Requests';
import Radar from './pages/admin/Radar';
import Professionals from './pages/admin/Professionals';
import Import from './pages/admin/Import';
import Clients from './pages/admin/Clients';
import OppDay from './pages/admin/OppDay';
import Audit from './pages/admin/Audit';
import DesignSystem from './pages/DesignSystem';
import Costs from './pages/admin/Costs';

function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

export default function App() {
  return <>
    <ScrollTop />
    <Routes>
      <Route element={<ClientLayout />}>
        <Route index element={<Home />} />
        <Route path="acceso" element={<Access />} />
        <Route path="explorar" element={<Explorer />} />
        <Route path="talento/:id" element={<Passport />} />
        <Route path="capacidades" element={<Capabilities />} />
        <Route path="concierge" element={<Concierge />} />
        <Route path="equipo" element={<Squad />} />
        <Route path="mi-seleccion" element={<Shortlist />} />
        <Route path="comparar" element={<Compare />} />
        <Route path="selecciones" element={<Navigate to="/mi-seleccion" replace />} />
      </Route>
      <Route path="diseno" element={<DesignSystem />} />
      <Route path="profesional" element={<Guard perm="own.profile"><ProLayout /></Guard>}>
        <Route index element={<ProHome />} /><Route path="perfil" element={<ProProfile />} /><Route path="privacidad" element={<ProPrivacy />} /><Route path="aprendizaje" element={<ProLearning />} />
      </Route>
      <Route path="control" element={<Guard perm="dashboard.view"><AdminLayout /></Guard>}>
        <Route index element={<Dashboard />} />
        <Route path="pipeline" element={<Guard perm="pipeline.read"><Pipeline /></Guard>} />
        <Route path="solicitudes" element={<Guard perm="requests.triage"><Requests /></Guard>} />
        <Route path="radar" element={<Guard perm="radar.use"><Radar /></Guard>} />
        <Route path="profesionales" element={<Guard perm="professionals.read"><Professionals /></Guard>} />
        <Route path="importar" element={<Guard perm="import.run"><Import /></Guard>} />
        <Route path="clientes" element={<Guard perm="clients.read"><Clients /></Guard>} />
        <Route path="opportunity-day" element={<Guard perm="clients.read"><OppDay /></Guard>} />
        <Route path="comercial" element={<Guard perm="clients.read"><Commercial /></Guard>} />
        <Route path="costos" element={<Guard perm="costs.view"><Costs /></Guard>} />
        <Route path="auditoria" element={<Guard perm="audit.view"><Audit /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </>;
}
