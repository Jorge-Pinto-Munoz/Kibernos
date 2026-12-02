// Indicadores calculados desde los datos. Se distinguen PERSONAS ÚNICAS de OPORTUNIDADES (aplicaciones) para evitar dobles conteos.
import type { AppState, Application, Stage } from './types';
import { STAGES } from './types';

const DAY = 86400000;
const reached = (a: Application, s: Stage) => a.history.some(h => h.stage === s) || STAGES.indexOf(a.stage) > STAGES.indexOf(s) && a.stage !== 'Cerrada sin reubicación';
const uniq = (xs: string[]) => [...new Set(xs)];
const idx = (s: Stage) => STAGES.indexOf(s);

export interface FunnelStep { key: string; label: string; ids: string[] }
export interface Metrics {
  program: number; characterized: number; validated: number; authorized: number; pendingUpdate: number;
  invitedClients: number; activeClients: number; challenges: number; opportunities: number; activeOpportunities: number;
  prosWithOpp: number; presented: number; interviewed: number; withOffer: number; confirmed: number; relocated: number;
  relocationRate: number; avgRelocationDays: number | null; avgFirstOppDays: number | null; avoidedDays: number | null;
  noRecentActivity: string[]; funnel: FunnelStep[];
  conv: { presentToInterview: number | null; interviewToOffer: number | null; offerToStart: number | null };
  oppsByStage: Record<string, number>; oppsByCompany: { name: string; count: number }[]; oppsByFamily: { family: string; count: number }[];
  retention: { d30: string; d60: string; d90: string };
}

export function computeMetrics(st: AppState, now = Date.now()): Metrics {
  const pros = st.professionals; const apps = st.applications;
  const active = pros.filter(p => p.status !== 'Archivado');
  const characterized = pros.filter(p => !['Pendiente de caracterización', 'Archivado'].includes(p.status));
  const validated = pros.filter(p => ['Pendiente de autorización', 'Publicado', 'Pausado'].includes(p.status));
  const authorizedEver = pros.filter(p => ['Publicado', 'Pausado'].includes(p.status));
  const authorizedNow = pros.filter(p => p.status === 'Publicado' && p.consent.publish);
  const pendingUpdate = pros.filter(p => p.status !== 'Archivado' && (!p.summary || !p.nextChallenge || p.skills.some(s => s.years === undefined)));

  const withOpp = uniq(apps.map(a => a.professionalId));
  const presented = uniq(apps.filter(a => reached(a, 'Presentado al cliente')).map(a => a.professionalId));
  const interviewed = uniq(apps.filter(a => reached(a, 'Entrevista realizada')).map(a => a.professionalId));
  const withOffer = uniq(apps.filter(a => reached(a, 'Oferta')).map(a => a.professionalId));
  const confirmed = uniq(apps.filter(a => reached(a, 'Reubicación confirmada')).map(a => a.professionalId));
  const startedApps = apps.filter(a => a.stage === 'Asignación iniciada');
  const relocated = uniq(startedApps.map(a => a.professionalId));

  const daysFromEntry = (a: Application) => { const p = pros.find(x => x.id === a.professionalId)!; return a.startDate ? Math.round((new Date(a.startDate).getTime() - new Date(p.programEntry).getTime()) / DAY) : null; };
  const rel = startedApps.map(daysFromEntry).filter((x): x is number => x !== null && x >= 0);
  const firstOpp = withOpp.map(id => {
    const p = pros.find(x => x.id === id)!; const first = apps.filter(a => a.professionalId === id).map(a => new Date(a.createdAt).getTime()).sort()[0];
    return Math.max(0, Math.round((first - new Date(p.programEntry).getTime()) / DAY));
  });
  const avg = (xs: number[]) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;

  const staleMs = st.settings.staleDays * DAY;
  const noRecent = st.professionals.filter(p => ['Publicado', 'Caracterizado', 'En validación', 'Pendiente de autorización', 'Pendiente de caracterización'].includes(p.status))
    .filter(p => now - new Date(st.internals[p.id]?.lastActionAt ?? 0).getTime() > staleMs).map(p => p.id);

  const funnel: FunnelStep[] = [
    { key: 'car', label: 'Caracterización', ids: characterized.map(p => p.id) },
    { key: 'val', label: 'Validación', ids: validated.map(p => p.id) },
    { key: 'aut', label: 'Autorización', ids: authorizedEver.map(p => p.id) },
    { key: 'opp', label: 'Oportunidad', ids: withOpp },
    { key: 'pre', label: 'Presentación', ids: presented },
    { key: 'ent', label: 'Entrevista', ids: interviewed },
    { key: 'ofe', label: 'Oferta', ids: withOffer },
    { key: 'rel', label: 'Reubicación', ids: relocated },
  ];
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : null);
  const oppsByStage: Record<string, number> = {}; STAGES.forEach(s => (oppsByStage[s] = apps.filter(a => a.stage === s).length));
  const byCompany = new Map<string, number>(); const byFamily = new Map<string, number>();
  st.opportunities.forEach(o => { const c = st.companies.find(x => x.id === o.companyId)?.name ?? o.companyId; byCompany.set(c, (byCompany.get(c) ?? 0) + 1); });
  apps.forEach(a => { const f = pros.find(p => p.id === a.professionalId)?.family ?? '—'; byFamily.set(f, (byFamily.get(f) ?? 0) + 1); });
  const avoided = rel.length ? rel.reduce((s, d) => s + Math.max(0, st.settings.baselineGapDays - d), 0) : null;
  const matured = (n: number) => startedApps.filter(a => a.startDate && (now - new Date(a.startDate).getTime()) / DAY >= n).length;
  const retentionTxt = (n: number) => matured(n) ? `${matured(n)} asignación(es) con ≥${n} días; seguimiento de permanencia pendiente de registro` : `Aún sin asignaciones con ${n} días de antigüedad`;

  return {
    program: active.length, characterized: characterized.length, validated: validated.length, authorized: authorizedNow.length, pendingUpdate: pendingUpdate.length,
    invitedClients: st.companies.filter(c => c.invited).length, activeClients: st.companies.filter(c => c.active).length,
    challenges: st.opportunities.length + st.requests.filter(r => !['Convertida en oportunidad', 'Descartada'].includes(r.status)).length,
    opportunities: st.opportunities.length, activeOpportunities: st.opportunities.filter(o => o.status !== 'Cerrada').length,
    prosWithOpp: withOpp.length, presented: presented.length, interviewed: interviewed.length, withOffer: withOffer.length, confirmed: confirmed.length, relocated: relocated.length,
    relocationRate: active.length ? Math.round((relocated.length / active.length) * 1000) / 10 : 0,
    avgRelocationDays: avg(rel), avgFirstOppDays: avg(firstOpp), avoidedDays: avoided, noRecentActivity: noRecent, funnel,
    conv: { presentToInterview: pct(interviewed.length, presented.length), interviewToOffer: pct(withOffer.length, interviewed.length), offerToStart: pct(relocated.length, withOffer.length) },
    oppsByStage, oppsByCompany: [...byCompany].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    oppsByFamily: [...byFamily].map(([family, count]) => ({ family, count })).sort((a, b) => b.count - a.count),
    retention: { d30: retentionTxt(30), d60: retentionTxt(60), d90: retentionTxt(90) },
  };
}

/** Indicadores agregados del Home, con supresión de celdas pequeñas para evitar identificación indirecta. */
export function publicIndicators(st: AppState) {
  const pub = st.professionals.filter(p => p.status === 'Publicado' && p.consent.publish);
  const min = st.settings.minCellSize;
  const techs = new Set(pub.flatMap(p => p.skills.map(s => s.tech)));
  const families = new Set(pub.map(p => p.family));
  const industries = new Set<string>(); const counts = new Map<string, number>();
  pub.forEach(p => p.industries.forEach(i => counts.set(i, (counts.get(i) ?? 0) + 1)));
  counts.forEach((n, i) => { if (n >= min) industries.add(i); });
  const suppressed = pub.length < min;
  return {
    professionals: suppressed ? null : pub.length, capabilities: suppressed ? null : techs.size, families: suppressed ? null : families.size,
    industries: suppressed ? null : industries.size, opportunities: st.opportunities.filter(o => o.status !== 'Cerrada').length,
  };
}
export const stageIndex = idx;
