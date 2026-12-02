// Estado del visitante (landing sin login): selección de perfiles e identificación mínima. Vive en el navegador del visitante.
import { useSyncExternalStore } from 'react';
export interface VisitorContact { name: string; organization: string; email: string; phone: string }
interface V { shortlist: string[]; months: number; code: { code: string; key: string } | null; contact?: VisitorContact | null; hintDismissed?: boolean } // el contacto es del propio visitante (solo para agendar)
const KEY = 'kibernext.visitor.v1'; const MAX = 12;
let st: V = (() => { try { const r = localStorage.getItem(KEY); if (r) return { months: 6, ...JSON.parse(r) } as V; } catch { /* sin storage */ } return { shortlist: [], months: 6, code: null }; })();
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
export const dismissHint = () => set({ ...st, hintDismissed: true });
export const saveContact = (contact: VisitorContact) => set({ ...st, contact });
export const selectionKey = (ids: string[], months: number) => [...ids].sort().join(',') + '|' + months;
export const rememberCode = (code: string, ids: string[], months: number) => set({ ...st, code: { code, key: selectionKey(ids, months) } });
export const setMonths = (months: number) => set({ ...st, months });
export const SHORTLIST_MAX = MAX;
