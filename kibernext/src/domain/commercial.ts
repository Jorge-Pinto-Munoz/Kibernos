// Condiciones de lanzamiento: SOLO porcentajes de descuento por mes sobre la tarifa que acuerde Comercial.
// No hay tarifas por persona ni se ordena a nadie por precio.
import type { CommercialPlan } from './types';
export interface PlanSummary { months: number; schedule: { month: number; pct: number }[]; freeEquivalent: number; avgPct: number; meetsMin: boolean }
export function summarizePlan(plan: CommercialPlan, months: number): PlanSummary {
  const m = Math.max(1, Math.floor(months)); const schedule = Array.from({ length: m }, (_, i) => ({ month: i + 1, pct: plan.discounts.find(d => d.month === i + 1)?.pct ?? 0 }));
  const sum = schedule.reduce((s, x) => s + x.pct, 0);
  return { months: m, schedule, freeEquivalent: Math.round((sum / 100) * 100) / 100, avgPct: Math.round((sum / m) * 10) / 10, meetsMin: m >= plan.minMonths };
}
export function validatePlan(p: CommercialPlan): string | null {
  if (!Number.isInteger(p.minMonths) || p.minMonths < 1 || p.minMonths > 36) return 'El mínimo de meses debe estar entre 1 y 36.';
  if (p.discounts.length > 12) return 'Máximo 12 meses con descuento.';
  for (let i = 0; i < p.discounts.length; i++) { const d = p.discounts[i]; if (d.month !== i + 1) return 'Los meses deben ser consecutivos desde el 1.'; if (!Number.isFinite(d.pct) || d.pct < 0 || d.pct > 100) return `El descuento del mes ${d.month} debe estar entre 0 y 100.`; }
  if (p.discounts.length > p.minMonths && p.minMonths > 0) return 'Hay más meses con descuento que el mínimo de permanencia.';
  return null;
}
