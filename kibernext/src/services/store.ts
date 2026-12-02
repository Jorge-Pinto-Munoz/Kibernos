import { useSyncExternalStore } from 'react';
import type { AppState } from '../domain/types';
import { buildSeed, SEED_VERSION } from '../data/seed';

// Persistencia del PROTOTIPO en localStorage del navegador. NO es almacenamiento seguro ni multiusuario:
// en producción esta capa se reemplaza por Supabase/PostgreSQL con RLS (ver supabase/migrations).
const KEY = `kibernext.demo.v${SEED_VERSION}`;
let state: AppState = load();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function load(): AppState {
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw) as AppState; if (s.version === SEED_VERSION) return s; } } catch { /* almacenamiento no disponible */ }
  return buildSeed();
}
function persist() {
  if (typeof location !== 'undefined' && location.hash.includes('preview=1')) return; // vistas incrustadas del sistema de diseño: no pisan la sesión real
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* sin persistencia */ } }, 150);
}
export const getState = () => state;
export function setState(next: AppState) { state = next; persist(); listeners.forEach(l => l()); }
export function mutate(fn: (draft: AppState) => void) { const draft = structuredClone(state); fn(draft); setState(draft); }
export function resetDemo() { try { localStorage.removeItem(KEY); } catch { /* noop */ } setState({ ...buildSeed(), session: null }); }
export function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useAppState(): AppState { return useSyncExternalStore(subscribe, getState, getState); }
