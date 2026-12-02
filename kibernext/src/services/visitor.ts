// Estado del visitante (landing sin login): selección de perfiles e identificación mínima. Vive en el navegador del visitante.
import { useSyncExternalStore } from 'react';
export interface Lead { name: string; company: string; email: string }
interface V { shortlist: string[]; lead: Lead | null; months: number }
const KEY = 'kibernext.visitor.v1'; const MAX = 12;
let st: V = (() => { try { const r = localStorage.getItem(KEY); if (r) return { months: 6, ...JSON.parse(r) } as V; } catch { /* sin storage */ } return { shortlist: [], lead: null, months: 6 }; })();
const subs = new Set<() => void>();
const set = (n: V) => { st = n; try { if (!location.hash.includes('preview=1')) localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* noop */ } subs.forEach(s => s()); };
export const getVisitor = () => st;
export function useVisitor(): V { return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, getVisitor, getVisitor); }
export const inShortlist = (id: string) => st.shortlist.includes(id);
export function toggleShortlist(id: string): { added: boolean; full: boolean } {
  if (st.shortlist.includes(id)) { set({ ...st, shortlist: st.shortlist.filter(x => x !== id) }); return { added: false, full: false }; }
  if (st.shortlist.length >= MAX) return { added: false, full: true };
  set({ ...st, shortlist: [...st.shortlist, id] }); return { added: true, full: false };
}
export const addManyToShortlist = (ids: string[]) => { const next = [...new Set([...st.shortlist, ...ids])].slice(0, MAX); set({ ...st, shortlist: next }); return next.length - st.shortlist.length; };
export const removeFromShortlist = (id: string) => set({ ...st, shortlist: st.shortlist.filter(x => x !== id) });
export const clearShortlist = () => set({ ...st, shortlist: [] });
export const saveLead = (lead: Lead) => set({ ...st, lead });
export const setMonths = (months: number) => set({ ...st, months });
export const SHORTLIST_MAX = MAX;
export const validateLead = (l: Partial<Lead>): Record<string, string> => {
  const e: Record<string, string> = {};
  if (!l.name || l.name.trim().length < 3) e.leadName = 'Ingresa tu nombre.';
  if (!l.company || l.company.trim().length < 2) e.leadCompany = 'Ingresa el nombre de tu organización.';
  if (!l.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(l.email.trim())) e.leadEmail = 'Ingresa un correo válido.';
  return e;
};
