import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import App from './App';
import './styles/app.css';

// Algunos visores (webviews, vistas previas de archivos) no tienen una URL base válida y el router por hash falla.
// En ese caso se usa un router en memoria: la app funciona igual, sin enlaces profundos.
function urlOk() { try { new URL('/', window.location.href); return /^(https?|file):$/.test(window.location.protocol); } catch { return false; } }
const Router = urlOk() ? HashRouter : MemoryRouter;
createRoot(document.getElementById('root')!).render(<React.StrictMode><Router><App /></Router></React.StrictMode>);
