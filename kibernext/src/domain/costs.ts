// Costo empresa y permanencia sin asignación. CONFIDENCIAL. Parámetros referenciales a validar por Finanzas/RR.HH.
import type { AppState, Professional, ProfessionalCost } from './types';
const DAY = 86400000;

export const grossMonthly = (c: ProfessionalCost) => c.baseSalary + c.gratification + c.bonuses + c.otherMonthly;
/** Costo empresa mensual = renta bruta mensual × (1 + aportes empleador % + provisiones %). */
export const employerCostMonthly = (c: ProfessionalCost, s: AppState['settings']) => Math.round(grossMonthly(c) * (1 + s.employerPct / 100 + s.provisionsPct / 100));
export const employerCostDaily = (c: ProfessionalCost, s: AppState['settings']) => employerCostMonthly(c, s) / 30;

export type Priority = 'asignado' | 'baja' | 'media' | 'alta';
export interface InactivityRow { id: string; days: number; priority: Priority; assigned: boolean }

/** Días sin asignación: desde el ingreso al programa hasta hoy, o hasta el inicio de la nueva asignación (se congela al reubicar). */
export function inactivity(st: AppState, p: Professional, now = Date.now()): InactivityRow {
  const started = st.applications.find(a => a.professionalId === p.id && a.stage === 'Asignación iniciada' && a.startDate);
  const from = new Date(p.programEntry).getTime(); const to = started ? new Date(started.startDate!).getTime() : now;
  const days = Math.max(0, Math.round((to - from) / DAY));
  const priority: Priority = started ? 'asignado' : days >= st.settings.redDays ? 'alta' : days >= st.settings.amberDays ? 'media' : 'baja';
  return { id: p.id, days, priority, assigned: !!started };
}
export const inactivityAll = (st: AppState, now = Date.now()) => st.professionals.filter(p => p.status !== 'Archivado').map(p => inactivity(st, p, now));

export interface CostRow extends InactivityRow { monthly: number; accumulated: number; avoided: number; overThreshold: boolean }
export function costRows(st: AppState, now = Date.now()): CostRow[] {
  return inactivityAll(st, now).filter(r => st.costs[r.id]).map(r => {
    const c = st.costs[r.id]; const daily = employerCostDaily(c, st.settings);
    return { ...r, monthly: employerCostMonthly(c, st.settings), accumulated: Math.round(daily * r.days), avoided: r.assigned ? Math.round(daily * Math.max(0, st.settings.baselineGapDays - r.days)) : 0, overThreshold: !r.assigned && daily * r.days >= st.settings.costThresholdClp };
  });
}
export interface CostTotals { unassignedMonthly: number; accumulatedOpen: number; accumulatedClosed: number; avoided: number; high: number; medium: number; overThreshold: number; unassignedCount: number }
export function costTotals(rows: CostRow[]): CostTotals {
  const open = rows.filter(r => !r.assigned);
  return { unassignedMonthly: open.reduce((s, r) => s + r.monthly, 0), accumulatedOpen: open.reduce((s, r) => s + r.accumulated, 0), accumulatedClosed: rows.filter(r => r.assigned).reduce((s, r) => s + r.accumulated, 0), avoided: rows.reduce((s, r) => s + r.avoided, 0), high: open.filter(r => r.priority === 'alta').length, medium: open.filter(r => r.priority === 'media').length, overThreshold: open.filter(r => r.overThreshold).length, unassignedCount: open.length };
}
export const clp = (n: number) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(n);
