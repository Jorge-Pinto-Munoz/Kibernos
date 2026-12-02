import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import App from './App';
import './styles/app.css';
import { login } from './services/api';
import type { Role } from './domain/types';

// Algunos visores (webviews, vistas previas de archivos) no tienen una URL base válida y el router por hash falla.
// En ese caso se usa un router en memoria: la app funciona igual, sin enlaces profundos.
function urlOk() { try { new URL('/', window.location.href); return /^(https?|file):$/.test(window.location.protocol); } catch { return false; } }
// Vistas previas incrustadas (#/ruta?as=cliente&preview=1): inician sesión de demostración solo en memoria.
if (typeof location !== 'undefined' && location.hash.includes('preview=1')) {
  const as = new URLSearchParams(location.hash.split('?')[1]).get('as');
  const map: Record<string, [Role, string]> = { cliente: ['cliente', 'c-01'], profesional: ['profesional', 'p-01'], ta: ['talent_acquisition', 'u-ta1'], sm: ['service_manager', 'u-sm'] };
  try { if (as && map[as]) login(map[as][0], map[as][1]); } catch { /* sin sesión */ }
}
const Router = urlOk() ? HashRouter : MemoryRouter;
createRoot(document.getElementById('root')!).render(<React.StrictMode><Router><App /></Router></React.StrictMode>);
