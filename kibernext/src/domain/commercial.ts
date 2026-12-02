// Condiciones de lanzamiento: SOLO porcentajes de descuento por mes sobre la tarifa que acuerde Comercial.
// No hay tarifas por persona ni se ordena a nadie por precio. El descuento sube con la cantidad de talentos que lleva el cliente.
import type { CommercialPlan } from './types';
export interface PlanSummary { months: number; talents: number; schedule: { month: number; pct: number }[]; freeEquivalent: number; avgPct: number; meetsMin: boolean; firstMonthPct: number }

/** Descuento del primer mes para N talentos: tramo exacto o el último tramo definido (p. ej. 3+), nunca sobre el tope. */
export function firstMonthPct(plan: CommercialPlan, talents: number): number {
  const base = plan.discounts[0]?.pct ?? 0; const tiers = [...(plan.tiers ?? [])].sort((a, b) => a.talents - b.talents);
  const t = Math.max(1, Math.floor(talents)); const tier = [...tiers].reverse().find(x => x.talents <= t);
  return Math.min(plan.maxPct ?? 100, tier ? tier.firstMonthPct : base);
}
/** Los meses 2+ escalan en proporción al aumento del primer mes respecto del tramo base (1 talento), con el mismo tope. */
export function summarizePlan(plan: CommercialPlan, months: number, talents = 1): PlanSummary {
  const m = Math.max(1, Math.floor(months)); const base = plan.discounts[0]?.pct ?? 0; const first = firstMonthPct(plan, talents); const factor = base > 0 ? first / base : 1;
  const schedule = Array.from({ length: m }, (_, i) => { const raw = plan.discounts.find(d => d.month === i + 1)?.pct ?? 0; return { month: i + 1, pct: i === 0 ? first : Math.min(plan.maxPct ?? 100, Math.round(raw * factor * 10) / 10) }; });
  const sum = schedule.reduce((s, x) => s + x.pct, 0);
  return { months: m, talents: Math.max(1, Math.floor(talents)), schedule, freeEquivalent: Math.round((sum / 100) * 100) / 100, avgPct: Math.round((sum / m) * 10) / 10, meetsMin: m >= plan.minMonths, firstMonthPct: first };
}
export function validatePlan(p: CommercialPlan): string | null {
  if (!Number.isInteger(p.minMonths) || p.minMonths < 1 || p.minMonths > 36) return 'El mínimo de meses debe estar entre 1 y 36.';
  if (!Number.isFinite(p.maxPct) || p.maxPct < 1 || p.maxPct > 100) return 'El descuento máximo debe estar entre 1 y 100.';
  if (p.discounts.length > 12) return 'Máximo 12 meses con descuento.';
  for (let i = 0; i < p.discounts.length; i++) { const d = p.discounts[i]; if (d.month !== i + 1) return 'Los meses deben ser consecutivos desde el 1.'; if (!Number.isFinite(d.pct) || d.pct < 0 || d.pct > p.maxPct) return `El descuento del mes ${d.month} debe estar entre 0 y ${p.maxPct}.`; }
  if (p.discounts.length > p.minMonths && p.minMonths > 0) return 'Hay más meses con descuento que el mínimo de permanencia.';
  if (!p.tiers?.length || p.tiers[0].talents !== 1) return 'El primer tramo debe ser para 1 talento.';
  for (let i = 0; i < p.tiers.length; i++) { const t = p.tiers[i]; if (!Number.isInteger(t.talents) || t.talents < 1) return 'La cantidad de talentos debe ser un entero desde 1.'; if (i > 0 && t.talents <= p.tiers[i - 1].talents) return 'Los tramos deben ir en orden creciente de talentos.'; if (!Number.isFinite(t.firstMonthPct) || t.firstMonthPct < 0 || t.firstMonthPct > p.maxPct) return `El descuento del tramo de ${t.talents} talento(s) debe estar entre 0 y ${p.maxPct}.`; if (i > 0 && t.firstMonthPct < p.tiers[i - 1].firstMonthPct) return 'El descuento no puede bajar al sumar más talentos.'; }
  if (p.tiers[0].firstMonthPct !== p.discounts[0]?.pct) return 'El tramo de 1 talento debe coincidir con el descuento del mes 1.';
  return null;
}
