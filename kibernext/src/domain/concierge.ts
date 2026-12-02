// AI Talent Concierge — implementación de DEMOSTRACIÓN por reglas y palabras clave (no usa IA).
// Arquitectura lista para un proveedor de IA autorizado: implementar ConciergeProvider en un backend (nunca claves en el cliente)
// y mantener la salida explicable + validación obligatoria de Talent Acquisition.
import type { ClientTalent } from './clientView';
import { parseQuery, type ParsedQuery } from './search';
import { matchMany, type MatchResult, type MatchSubject } from './matching';
import type { Requirements } from './types';

export interface CapabilityGroup { id: string; title: string; techs: string[] }
export const CAPABILITY_GROUPS: CapabilityGroup[] = [
  { id: 'backend', title: 'Desarrollo Backend y servicios', techs: ['Java', 'Spring Boot', 'Microservicios', 'APIs REST', 'Kafka', '.NET', 'C#', 'Node.js', 'Python', 'FastAPI', 'GraphQL', 'Event-driven'] },
  { id: 'datos', title: 'Ingeniería de datos e integración', techs: ['Oracle', 'PL/SQL', 'SQL', 'SQL Server', 'PostgreSQL', 'Spark', 'Airflow', 'Azure Data Factory', 'Ingeniería de datos', 'Pandas', 'DB2'] },
  { id: 'qa', title: 'QA Automation', techs: ['Automatización de pruebas', 'Selenium', 'Cypress', 'Playwright', 'Postman', 'Karate', 'JMeter', 'k6'] },
  { id: 'frontend', title: 'Desarrollo Frontend', techs: ['React', 'Next.js', 'Angular', 'TypeScript', 'RxJS', 'Jest'] },
  { id: 'cloud', title: 'Cloud y DevOps', techs: ['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes', 'CI/CD', 'Jenkins', 'GitLab CI', 'Lambda', 'Azure DevOps'] },
  { id: 'ia', title: 'Inteligencia artificial aplicada', techs: ['LLM', 'RAG', 'LangChain', 'PyTorch'] },
  { id: 'seg', title: 'Ciberseguridad', techs: ['SIEM', 'OWASP', 'Pentesting', 'ISO 27001', 'Seguridad perimetral'] },
  { id: 'bi', title: 'Analítica y BI', techs: ['Power BI', 'DAX'] },
  { id: 'arq', title: 'Arquitectura de soluciones', techs: ['Arquitectura de soluciones'] },
  { id: 'neg', title: 'Análisis, producto y gestión', techs: ['BPMN', 'Levantamiento de requisitos', 'Jira', 'Scrum', 'Gestión de riesgos', 'PMP', 'Product Discovery', 'Roadmapping', 'OKRs'] },
  { id: 'ux', title: 'Experiencia de usuario', techs: ['Figma', 'Design Systems', 'Investigación de usuarios'] },
  { id: 'otros', title: 'Software móvil y sistemas heredados', techs: ['Flutter', 'Kotlin', 'COBOL', 'Mainframe'] },
  { id: 'infra', title: 'Infraestructura', techs: ['Linux', 'VMware', 'Windows Server', 'Redes'] },
];

export interface ConciergeGroupResult { group: CapabilityGroup; requirements: Requirements; matches: { talent: ClientTalent; match: MatchResult }[]; uncovered: string[] }
export interface ConciergeResult {
  provider: 'rules-demo'; parsed: ParsedQuery; groups: ConciergeGroupResult[]; questions: string[]; gaps: string[]; summary: string;
}
export interface ConciergeProvider { interpret(text: string, pool: ClientTalent[], seed: string): Promise<ConciergeResult> }

export const toSubject = (t: ClientTalent): MatchSubject => ({
  id: t.id, skills: t.skills.map(s => ({ tech: s.tech, level: s.level, validated: s.validated, evidence: s.evidence })), seniority: t.seniority,
  industries: t.industries, certifications: t.certifications.map(c => c.name), availability: t.availability, modalities: t.modalities,
});

export function interpret(text: string, pool: ClientTalent[], seed: string): ConciergeResult {
  const parsed = parseQuery(text);
  const groups: ConciergeGroupResult[] = [];
  const byId = new Map(pool.map(t => [t.id, t]));
  for (const g of CAPABILITY_GROUPS) {
    const mand = parsed.techs.filter(t => g.techs.includes(t));
    if (!mand.length) continue;
    const requirements: Requirements = { mandatory: mand, desirable: [], seniority: parsed.seniority[0], industry: parsed.industries[0], modality: parsed.modality };
    const ms = matchMany(pool.map(toSubject), { ...requirements, industry: undefined }, seed).slice(0, 6);
    const covered = new Set(ms.flatMap(m => m.results.filter(r => r.status === 'met' && r.kind === 'obligatoria').map(r => r.label)));
    groups.push({ group: g, requirements, matches: ms.map(m => ({ talent: byId.get(m.id)!, match: m })), uncovered: mand.filter(t => !covered.has(t)) });
  }
  const gaps = groups.flatMap(g => g.uncovered.map(t => `${t}: no encontramos perfiles autorizados con esta tecnología registrada; puede explorarse con Talent Acquisition.`));
  if (!groups.length) gaps.push('No pudimos identificar capacidades específicas en tu descripción.');
  const summary = groups.length
    ? `Para este desafío identificamos ${groups.length} capacidad${groups.length > 1 ? 'es complementarias' : ''}: ${groups.map(g => g.group.title).join(' · ')}.`
    : 'Cuéntanos un poco más para orientar la búsqueda.';
  return { provider: 'rules-demo', parsed, groups, questions: parsed.ambiguities, gaps, summary };
}
export const rulesProvider: ConciergeProvider = { interpret: async (text, pool, seed) => interpret(text, pool, seed) };
