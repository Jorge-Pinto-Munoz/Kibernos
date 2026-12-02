// Generador determinista de datos SINTÉTICOS de demostración. Nada de esto corresponde a personas reales.
import type {
  AppState, ProfessionalCost, Application, Availability, Certification, Company, ClientRequest, Collection, Experience, LearningItem, Modality,
  Opportunity, ProSkill, Professional, ProfessionalInternal, ProfileStatus, Project, Seniority, SkillLevel, SquadTemplate, Stage, Activity, Notification,
} from '../domain/types';
import { SKILL_LEVELS, STAGES } from '../domain/types';
import { ARCHS, type Arch } from './archetypes';

export const SEED_VERSION = 8;
const DAY = 86400000;
function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const USERS = [
  { id: 'u-sm', name: 'Marta Valdés (demo)', role: 'service_manager' as const },
  { id: 'u-del', name: 'Diego Fuentes (demo)', role: 'delivery' as const },
  { id: 'u-ta1', name: 'Camila Rojas (demo)', role: 'talent_acquisition' as const },
  { id: 'u-ta2', name: 'Andrés Soto (demo)', role: 'talent_acquisition' as const },
  { id: 'u-ds', name: 'Paula Ibarra (demo)', role: 'delivery_support' as const },
  { id: 'u-com1', name: 'Rodrigo Mena (demo)', role: 'comercial' as const },
  { id: 'u-com2', name: 'Lucía Paredes (demo)', role: 'comercial' as const },
  { id: 'u-adm', name: 'Administrador (demo)', role: 'admin' as const },
];

const NAMES: [string, string][] = [
  ['Matías', 'Orellana'], ['Javiera', 'Contreras'], ['Sebastián', 'Maldonado'], ['Antonia', 'Figueroa'], ['Cristóbal', 'Lagos'],
  ['Fernanda', 'Bustos'], ['Ignacio', 'Pizarro'], ['Daniela', 'Herrera'], ['Tomás', 'Aravena'], ['Valeria', 'Sandoval'],
  ['Joaquín', 'Escobar'], ['Camilo', 'Reyes'], ['Francisca', 'Tapia'], ['Benjamín', 'Carvajal'], ['Constanza', 'Molina'],
  ['Nicolás', 'Vera'], ['Catalina', 'Núñez'], ['Rodolfo', 'Gálvez'], ['Isidora', 'Cárcamo'], ['Gonzalo', 'Parra'],
  ['Macarena', 'Olivares'], ['Felipe', 'Zúñiga'], ['Paloma', 'Riquelme'], ['Esteban', 'Salinas'], ['Renata', 'Ibáñez'],
  ['Mauricio', 'Cifuentes'], ['Trinidad', 'Araya'], ['Álvaro', 'Quiroga'], ['Sofía', 'Méndez'], ['Hugo', 'Bravo'],
  ['Carolina', 'Valenzuela'], ['Patricio', 'Rojas'], ['Elisa', 'Montecinos'], ['Samuel', 'Vidal'], ['Josefa', 'Cornejo'],
  ['Emilio', 'Poblete'], ['Alejandra', 'Fuentealba'], ['Martín', 'Opazo'], ['Natalia', 'Garrido'], ['Rafael', 'Toro'],
  ['Monserrat', 'Leiva'], ['Vicente', 'Ahumada'], ['Pilar', 'Navarrete'], ['Lorenzo', 'Campos'], ['Amanda', 'Ferrada'],
];

type Row = { arch: string; sen: Seniority; years: number; ind: string[]; status: ProfileStatus; av: Availability; mod: Modality[]; loc: string; techs?: string[] };
const FIN = 'Servicios financieros', SEG = 'Seguros', RET = 'Retail', MIN = 'Minería', TEL = 'Telecomunicaciones', SAL = 'Salud', LOG = 'Logística', ENE = 'Energía', PUB = 'Sector público';
const R = (arch: string, sen: Seniority, years: number, ind: string[], status: ProfileStatus, av: Availability, mod: Modality[], loc: string, techs?: string[]): Row => ({ arch, sen, years, ind, status, av, mod, loc, techs });
const P: ProfileStatus = 'Publicado';
const ROWS: Row[] = [
  R('be-java', 'Senior', 8, [FIN, SEG], P, 'Inmediata', ['Híbrido', 'Remoto'], 'Región Metropolitana', ['Java', 'Spring Boot', 'Oracle', 'Microservicios']),
  R('be-java', 'Senior', 10, [FIN, RET], P, 'En 2 semanas', ['Remoto'], 'Valparaíso', ['Java', 'Spring Boot', 'Oracle', 'APIs REST']),
  R('be-java', 'Lead', 14, [FIN, TEL], P, 'Inmediata', ['Híbrido'], 'Región Metropolitana', ['Java', 'Spring Boot', 'Microservicios', 'Kafka']),
  R('be-java', 'Semi Senior', 4, [SEG], P, 'Inmediata', ['Remoto', 'Híbrido'], 'Biobío', ['Java', 'Spring Boot', 'PostgreSQL']),
  R('be-java', 'Senior', 9, [SAL, FIN], 'En validación', 'A convenir', ['Remoto'], 'Región Metropolitana', ['Java', 'Spring Boot', 'Oracle', 'PL/SQL']),
  R('fs-java', 'Semi Senior', 5, [RET], P, 'En 2 semanas', ['Híbrido'], 'Región Metropolitana'),
  R('fs-java', 'Senior', 7, [FIN], 'Pendiente de autorización', 'Inmediata', ['Remoto'], 'Coquimbo'),
  R('be-dotnet', 'Senior', 9, [SEG, PUB], P, 'En 30 días', ['Híbrido'], 'Región Metropolitana'),
  R('be-dotnet', 'Semi Senior', 4, [LOG], 'Caracterizado', 'A convenir', ['Remoto'], 'Ñuble'),
  R('be-node', 'Senior', 7, [FIN, TEL], P, 'Inmediata', ['Remoto'], 'Región Metropolitana'),
  R('be-node', 'Semi Senior', 3, [TEL], 'Pausado', 'A convenir', ['Remoto'], 'Valparaíso'),
  R('be-python', 'Semi Senior', 5, [MIN], P, 'En 2 semanas', ['Remoto', 'Híbrido'], 'Antofagasta'),
  R('fe-react', 'Senior', 8, [RET, FIN], P, 'En 2 semanas', ['Remoto'], 'Región Metropolitana'),
  R('fe-react', 'Semi Senior', 4, [RET], P, 'Inmediata', ['Híbrido', 'Remoto'], 'Los Lagos'),
  R('fe-angular', 'Senior', 9, [PUB, SEG], 'En validación', 'A convenir', ['Híbrido'], 'Región Metropolitana'),
  R('qa-auto', 'Senior', 8, [FIN, SEG], P, 'Inmediata', ['Remoto', 'Híbrido'], 'Región Metropolitana'),
  R('qa-auto', 'Semi Senior', 5, [RET, TEL], P, 'Inmediata', ['Remoto'], 'Maule'),
  R('qa-auto', 'Senior', 10, [FIN], P, 'En 2 semanas', ['Híbrido'], 'Región Metropolitana'),
  R('qa-perf', 'Semi Senior', 6, [FIN], 'Pendiente de autorización', 'En 30 días', ['Remoto'], 'Valparaíso'),
  R('data-eng', 'Senior', 9, [SEG, FIN], P, 'Inmediata', ['Híbrido', 'Remoto'], 'Región Metropolitana'),
  R('data-eng', 'Lead', 13, [FIN, MIN], P, 'En 2 semanas', ['Remoto'], 'Región Metropolitana'),
  R('data-eng', 'Semi Senior', 4, [RET], P, 'Inmediata', ['Remoto'], 'Araucanía'),
  R('data-bi', 'Senior', 7, [SAL, PUB], P, 'En 30 días', ['Híbrido'], 'Región Metropolitana'),
  R('ai-ml', 'Senior', 6, [FIN, RET], P, 'En 2 semanas', ['Remoto'], 'Región Metropolitana'),
  R('ai-ml', 'Semi Senior', 3, [SAL], 'Pendiente de caracterización', 'A convenir', ['Remoto'], 'Biobío'),
  R('cloud-aws', 'Senior', 9, [MIN, FIN], P, 'Inmediata', ['Remoto', 'Híbrido'], 'Región Metropolitana'),
  R('cloud-aws', 'Semi Senior', 5, [LOG], P, 'En 2 semanas', ['Remoto'], 'Valparaíso'),
  R('cloud-azure', 'Senior', 8, [SEG], 'En validación', 'A convenir', ['Híbrido'], 'Región Metropolitana'),
  R('devops', 'Senior', 9, [LOG, RET], P, 'Inmediata', ['Remoto'], 'Región Metropolitana'),
  R('devops', 'Semi Senior', 5, [ENE], 'Pausado', 'A convenir', ['Remoto'], 'Atacama'),
  R('sec', 'Senior', 10, [ENE, FIN], P, 'En 2 semanas', ['Híbrido'], 'Región Metropolitana'),
  R('sec', 'Semi Senior', 4, [PUB], 'Pendiente de caracterización', 'A convenir', ['Presencial'], 'Región Metropolitana'),
  R('infra', 'Senior', 12, [TEL, ENE], P, 'En 30 días', ['Presencial', 'Híbrido'], 'Región Metropolitana'),
  R('infra', 'Semi Senior', 6, [MIN], 'Archivado', 'A convenir', ['Presencial'], 'Antofagasta'),
  R('arch', 'Lead', 16, [FIN, SEG], P, 'Inmediata', ['Híbrido'], 'Región Metropolitana'),
  R('arch', 'Senior', 12, [RET, TEL], 'Pendiente de autorización', 'En 2 semanas', ['Remoto'], 'Región Metropolitana'),
  R('ba', 'Senior', 9, [FIN, PUB], P, 'En 2 semanas', ['Híbrido', 'Remoto'], 'Región Metropolitana'),
  R('ba', 'Semi Senior', 5, [SEG, SAL], P, 'Inmediata', ['Remoto'], 'Maule'),
  R('pm', 'Senior', 11, [TEL, FIN], P, 'En 30 días', ['Híbrido'], 'Región Metropolitana'),
  R('pm', 'Senior', 8, [TEL], 'Pausado', 'A convenir', ['Híbrido'], 'Región Metropolitana'),
  R('product', 'Senior', 8, [FIN, RET], P, 'En 2 semanas', ['Híbrido', 'Remoto'], 'Región Metropolitana'),
  R('ux', 'Senior', 7, [RET, SEG], P, 'Inmediata', ['Remoto'], 'Valparaíso'),
  R('ux', 'Semi Senior', 4, [SAL], 'Caracterizado', 'A convenir', ['Remoto'], 'Región Metropolitana'),
  R('mobile', 'Semi Senior', 5, [FIN], P, 'En 2 semanas', ['Remoto', 'Híbrido'], 'Región Metropolitana'),
  R('legacy', 'Lead', 18, [FIN, SEG], P, 'En 30 días', ['Presencial', 'Híbrido'], 'Región Metropolitana'),
];

const iso = (now: number, daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();
const initials = (n: string, l: string) => (n[0] + l[0]).toUpperCase();

function levelFor(sen: Seniority, rank: number): SkillLevel {
  const base = { 'Junior': 0, 'Semi Senior': 1, 'Senior': 2, 'Lead': 3 }[sen];
  return SKILL_LEVELS[Math.max(0, Math.min(3, base - (rank > 2 ? 1 : 0)))];
}

function buildPro(i: number, now: number): Professional {
  const row = ROWS[i]; const arch = ARCHS.find(a => a.key === row.arch) as Arch; const r = rng(1000 + i * 31);
  const [fn, ln] = NAMES[i];
  const primaries = row.techs ?? Array.from(new Set([...arch.core, ...arch.pool.slice(0, 1 + Math.floor(r() * 2) + (arch.core.length < 3 ? 1 : 0))])).slice(0, 5);
  const secondaries = arch.sec.filter(s => !primaries.includes(s)).slice(0, 3);
  const incomplete = row.status === 'Pendiente de caracterización';
  const validatedProfile = ['Publicado', 'Pendiente de autorización', 'Pausado', 'Archivado'].includes(row.status);
  const skills: ProSkill[] = [...primaries.map((tech, k) => ({ tech, kind: 'principal' as const, k })), ...secondaries.map((tech, k) => ({ tech, kind: 'secundaria' as const, k: k + 3 }))].map(({ tech, kind, k }) => {
    const declared = levelFor(row.sen, k);
    const validated = validatedProfile && k < 3;
    const hasCert = k === 0 && arch.certs.some(c => !c.includes('en curso')) && validatedProfile;
    const evidence: ProSkill['evidence'] = validated ? (['ta', 'project'] as ProSkill['evidence']) : kind === 'principal' && !incomplete ? ['self', 'project'] : ['self'];
    if (hasCert) evidence.push('cert');
    return {
      tech, kind, declaredLevel: declared,
      validatedLevel: validated ? declared : undefined,
      years: incomplete ? undefined : Math.max(1, Math.round(row.years * (kind === 'principal' ? 0.7 - k * 0.06 : 0.35))),
      lastUsed: incomplete ? undefined : kind === 'principal' ? 2026 : 2023 + Math.floor(r() * 3),
      evidence,
      status: validated ? 'validado' : row.status === 'En validación' ? 'en_validacion' : 'autodeclarado',
    };
  });
  const experience: Experience[] = [];
  let end = 2026; const jobs = Math.min(3, 1 + Math.floor(row.years / 5));
  for (let j = 0; j < jobs; j++) {
    const span = j === jobs - 1 ? row.years - (jobs - 1) * Math.floor(row.years / jobs) : Math.floor(row.years / jobs);
    const roleLevel = j === 0 ? `${row.sen} ${arch.specialty}` : j === 1 ? arch.specialty : `Desarrollador / ${arch.specialty.split(' ')[0]}`;
    experience.push({ role: j === 0 ? arch.specialty : roleLevel, period: `${end - Math.max(1, span)} – ${j === 0 ? 'Actualidad' : end}`, industry: row.ind[j % row.ind.length], summary: `Proyectos de servicios tecnológicos para organizaciones del sector ${row.ind[j % row.ind.length].toLowerCase()} (cliente confidencial).` });
    end -= Math.max(1, span);
  }
  const projects: Project[] = incomplete ? [] : arch.projects.map((p, pi) => ({
    id: `pr-${i}-${pi}`, title: p.title, industry: row.ind[pi % row.ind.length], period: `${2022 + pi} – ${2024 + pi}`,
    context: p.context.replace('{ind}', row.ind[pi % row.ind.length].toLowerCase()), challenge: p.challenge, participation: p.participation,
    techs: primaries.slice(0, 4), results: p.results.map(text => ({ text, verified: validatedProfile })), authorized: validatedProfile,
  }));
  const nCerts = validatedProfile ? (row.sen === 'Junior' ? 0 : Math.min(arch.certs.length, row.sen === 'Semi Senior' ? 1 : 2)) : 0;
  const certifications: Certification[] = arch.certs.slice(0, nCerts).map((c, ci) => ({ name: c.replace(' (en curso)', ''), issuer: 'Entidad certificadora', year: c.includes('en curso') ? undefined : 2020 + ((i + ci) % 5), inProgress: c.includes('en curso') }));
  const learning: LearningItem[] = arch.learn.map((l, li) => ({ ...l, progress: (li === 0 ? 'en curso' : 'planificado') as LearningItem['progress'] }));
  const published = row.status === 'Publicado';
  const showName = published && i % 4 !== 3;
  return {
    id: `p-${String(i + 1).padStart(2, '0')}`, code: `KN-${String(100 + i + 1)}`, name: `${fn} ${ln}`, initials: initials(fn, ln),
    specialty: arch.specialty, family: arch.family, years: row.years, seniority: row.sen, skills, industries: row.ind,
    summary: incomplete ? '' : arch.contrib[i % arch.contrib.length],
    nextChallenge: incomplete ? '' : arch.challenge[i % arch.challenge.length],
    aspirations: incomplete ? [] : arch.aspirations, availability: row.av, modalities: row.mod, location: row.loc,
    experience: incomplete ? [] : experience, projects, certifications, learning: incomplete ? [] : learning,
    video: published && i % 5 === 0 ? { title: 'Presentación personal', seconds: 52 } : undefined,
    consent: {
      publish: published, showName, showPhoto: published && i % 3 === 0, showAvailability: published && i % 7 !== 6, showProjects: published,
      cvOnRequest: published && i % 5 !== 4, video: published && i % 5 === 0, updatedAt: iso(now, 6 + (i % 10)), version: 1,
    },
    status: row.status, programEntry: iso(now, 25 + (i * 7) % 40), rotationKey: Math.floor(r() * 1e6), synthetic: true,
  };
}

const co = (id: string, name: string, sector: string, kind: Company['kind'], owner: string, domain: string, contact: [string, string, string], now: number, invited = true, active = true): Company => ({
  id, name: `${name} (demo)`, sector, kind, commercialOwner: owner, invited, active, domain,
  contacts: [{ id: `${id}-c1`, name: `${contact[0]} (demo)`, email: contact[1], title: contact[2] }],
  interactions: [{ id: `${id}-i1`, at: iso(now, 9), type: 'Reunión', note: 'Primera conversación sobre desafíos tecnológicos del año.', by: owner }],
  nextAction: { text: 'Agendar sesión de revisión de talento', due: iso(now, -4).slice(0, 10) }, synthetic: true,
});

export function buildSeed(now = Date.now()): AppState {
  const professionals = ROWS.map((_, i) => buildPro(i, now));
  const pid = (i: number) => professionals[i].id;
  const companies: Company[] = [
    co('c-01', 'Banco Andino', FIN, 'actual', 'u-com1', 'bancoandino.demo', ['Valentina Cruz', 'valentina.cruz@bancoandino.demo', 'Gerente de Tecnología'], now),
    co('c-02', 'Seguros Austral', SEG, 'actual', 'u-com1', 'segurosaustral.demo', ['Ricardo Oyarzún', 'ricardo.oyarzun@segurosaustral.demo', 'Director de Datos'], now),
    co('c-03', 'Retail Pacífico', RET, 'actual', 'u-com2', 'retailpacifico.demo', ['Andrea Silva', 'andrea.silva@retailpacifico.demo', 'Head de Digital'], now),
    co('c-04', 'Minera Altiplano', MIN, 'prospecto', 'u-com2', 'mineraaltiplano.demo', ['Gustavo Peña', 'gustavo.pena@mineraaltiplano.demo', 'Gerente de TI'], now),
    co('c-05', 'Telco Horizonte', TEL, 'actual', 'u-com1', 'telcohorizonte.demo', ['Marcela Ortiz', 'marcela.ortiz@telcohorizonte.demo', 'VP de Ingeniería'], now),
    co('c-06', 'Salud Integral', SAL, 'prospecto', 'u-com2', 'saludintegral.demo', ['Pablo Neira', 'pablo.neira@saludintegral.demo', 'Jefe de Sistemas'], now, true, false),
    co('c-07', 'Logística Sur', LOG, 'actual', 'u-com1', 'logisticasur.demo', ['Natalia Barría', 'natalia.barria@logisticasur.demo', 'Gerente de Plataformas'], now),
    co('c-08', 'Energía Cordillera', ENE, 'prospecto', 'u-com2', 'energiacordillera.demo', ['Sergio Lira', 'sergio.lira@energiacordillera.demo', 'CISO'], now),
    co('c-09', 'Fintech Aurora', FIN, 'invitado', 'u-com1', 'fintechaurora.demo', ['Daniela Rubio', 'daniela.rubio@fintechaurora.demo', 'CTO'], now),
    co('c-10', 'Servicios Públicos Digitales', PUB, 'prospecto', 'u-com2', 'spd.demo', ['Hernán Acuña', 'hernan.acuna@spd.demo', 'Subdirector de Innovación'], now, false, false),
  ];

  const O = (n: number, title: string, c: number, source: Opportunity['source'], role: string, mand: string[], des: string[], sen: Seniority | undefined, status: Opportunity['status'], owner: string, daysAgo: number, mod: Modality = 'Híbrido', ind?: string, challenge?: string): Opportunity => ({
    id: `o-${String(n).padStart(2, '0')}`, title, companyId: companies[c].id, source, role, project: title,
    challenge: challenge ?? `Fortalecer el equipo para ${title.toLowerCase()}, con foco en entregas incrementales y trabajo conjunto con el equipo interno.`,
    requirements: { mandatory: mand, desirable: des, seniority: sen, industry: ind, modality: mod, startDate: iso(now, -20 - n).slice(0, 10) },
    location: 'Región Metropolitana', conditions: 'Condiciones a conversar en la etapa de entrevista.', growth: 'Posibilidad de crecimiento técnico dentro del programa.',
    owner, status, createdAt: iso(now, daysAgo), synthetic: true, validatedByTA: true, revealCompany: false,
  });
  const opportunities: Opportunity[] = [
    O(1, 'Modernización de plataforma de pagos', 0, 'cliente', 'Backend Engineer', ['Java', 'Spring Boot', 'Microservicios'], ['Oracle', 'Kafka'], 'Senior', 'En curso', 'u-ta1', 18, 'Híbrido', FIN, 'Modernizar una plataforma de pagos en Java y Oracle, incorporar microservicios y fortalecer la calidad con pruebas automatizadas.'),
    O(2, 'Automatización de QA para canales digitales', 0, 'cliente', 'QA Automation Engineer', ['Automatización de pruebas', 'Postman'], ['Selenium', 'Karate'], 'Senior', 'En curso', 'u-ta1', 16, 'Remoto', FIN),
    O(3, 'Migración de datos a plataforma moderna', 1, 'comercial', 'Data Engineer', ['Python', 'SQL'], ['Spark', 'Airflow', 'Oracle'], 'Senior', 'En curso', 'u-ta2', 14, 'Híbrido', SEG),
    O(4, 'Rediseño de e-commerce', 2, 'cliente', 'Frontend Engineer', ['React', 'TypeScript'], ['Next.js', 'Design Systems'], 'Senior', 'En curso', 'u-ta2', 22, 'Remoto', RET),
    O(5, 'Plataforma cloud de operaciones', 3, 'radar', 'Cloud Engineer', ['AWS', 'Terraform'], ['Kubernetes'], 'Senior', 'Cerrada', 'u-ta1', 30, 'Remoto', MIN),
    O(6, 'Equipo de APIs de integración', 4, 'cliente', 'Backend Engineer', ['Node.js', 'APIs REST'], ['Kafka', 'GraphQL'], 'Semi Senior', 'En curso', 'u-ta2', 33, 'Remoto', TEL),
    O(7, 'Analítica clínica con Power BI', 5, 'radar', 'BI Specialist', ['Power BI', 'SQL'], ['DAX'], 'Senior', 'Abierta', 'u-ta1', 7, 'Híbrido', SAL),
    O(8, 'Pipeline CI/CD multiequipo', 6, 'cliente', 'DevOps Engineer', ['CI/CD', 'Docker', 'Kubernetes'], ['Terraform'], undefined, 'En curso', 'u-ta2', 36, 'Remoto', LOG),
    O(9, 'Evaluación de seguridad de aplicaciones', 7, 'radar', 'Cybersecurity Specialist', ['OWASP', 'SIEM'], ['ISO 27001'], 'Senior', 'Abierta', 'u-ta1', 5, 'Híbrido', ENE),
    O(10, 'Asistente de IA para consulta documental', 8, 'comercial', 'AI Engineer', ['LLM', 'RAG', 'Python'], ['LangChain'], 'Senior', 'Abierta', 'u-ta2', 6, 'Remoto', FIN),
    O(11, 'Arquitectura de modernización core', 0, 'cliente', 'Solutions Architect', ['Arquitectura de soluciones', 'Microservicios'], ['Kafka', 'Java'], 'Lead', 'En curso', 'u-ta1', 12, 'Híbrido', FIN),
    O(12, 'Migración de aplicaciones .NET a Azure', 1, 'radar', '.NET Engineer', ['.NET', 'Azure'], ['Azure DevOps'], 'Senior', 'En curso', 'u-ta2', 10, 'Híbrido', SEG),
    O(13, 'Conducción de programa de transformación', 4, 'cliente', 'Project Manager', ['Scrum', 'Gestión de riesgos'], ['PMP'], 'Senior', 'En curso', 'u-ta1', 40, 'Híbrido', TEL),
    O(14, 'Sistema de diseño de productos digitales', 2, 'comercial', 'UX/UI Designer', ['Figma', 'Design Systems'], [], 'Senior', 'Abierta', 'u-ta2', 4, 'Remoto', RET),
    O(15, 'Aplicación móvil de pagos', 8, 'radar', 'Mobile Developer', ['Flutter', 'Kotlin'], ['APIs REST'], 'Semi Senior', 'Abierta', 'u-ta1', 3, 'Remoto', FIN),
  ];

  const path = (to: Stage): Stage[] => {
    if (to === 'Cerrada sin reubicación') return ['Identificada', 'Pendiente de validación', 'Pendiente de interés profesional', 'Profesional interesado', 'Presentado al cliente', 'Cerrada sin reubicación'];
    return STAGES.slice(0, STAGES.indexOf(to) + 1).filter(s => s !== 'Cerrada sin reubicación') as Stage[];
  };
  const APPS: [number, number, Stage, string?][] = [
    [1, 0, 'Entrevista realizada'], [1, 1, 'Presentado al cliente'], [1, 2, 'Profesional interesado'], [1, 3, 'Pendiente de interés profesional'],
    [2, 15, 'Oferta'], [2, 16, 'Entrevista agendada'], [2, 17, 'Pendiente de validación'],
    [3, 19, 'Feedback pendiente'], [3, 20, 'Profesional interesado'], [3, 21, 'Identificada'],
    [4, 12, 'Reubicación confirmada'], [4, 13, 'Presentado al cliente'],
    [5, 25, 'Cerrada sin reubicación', 'El cliente optó por un perfil con otra combinación de tecnologías'], [5, 26, 'Cerrada sin reubicación', 'El cliente pausó la iniciativa'],
    [6, 10, 'Asignación iniciada'], [6, 9, 'Oferta'],
    [7, 22, 'Pendiente de interés profesional'], [8, 28, 'Presentado al cliente'], [8, 29, 'Asignación iniciada'],
    [9, 30, 'Pendiente de validación'], [10, 23, 'Profesional interesado'],
    [11, 34, 'Presentado al cliente'], [11, 2, 'Identificada'], [12, 7, 'Entrevista realizada'],
    [13, 38, 'Entrevista agendada'], [13, 39, 'Asignación iniciada'], [14, 41, 'Identificada'], [15, 43, 'Pendiente de interés profesional'],
  ];
  const applications: Application[] = APPS.map(([o, p, stage, reason], idx) => {
    const opp = opportunities[o - 1]; const steps = path(stage); const start = Math.max(4, Math.round((now - new Date(opp.createdAt).getTime()) / DAY) - 1);
    const stepDays = Math.max(1, Math.floor(start / Math.max(1, steps.length)));
    const history = steps.map((s, k) => ({ at: iso(now, Math.max(0, start - k * stepDays)), stage: s, by: k % 2 ? opp.owner : 'u-del', note: s === 'Cerrada sin reubicación' ? reason : undefined }));
    const started = stage === 'Asignación iniciada';
    const startDays = started ? Math.max(1, Math.round(start / 4)) : 0;
    const proId = pid(p);
    if (started) { const pro = professionals.find(x => x.id === proId)!; pro.programEntry = iso(now, startDays + 22 + (idx % 5) * 6); }
    return {
      id: `a-${String(idx + 1).padStart(2, '0')}`, opportunityId: opp.id, professionalId: proId, stage, owner: opp.owner,
      nextAction: stage === 'Asignación iniciada' || stage === 'Cerrada sin reubicación' ? undefined : stage === 'Feedback pendiente' ? 'Solicitar feedback al cliente' : stage === 'Pendiente de interés profesional' ? 'Esperar respuesta del profesional' : 'Definir siguiente paso con el cliente',
      nextActionDue: stage === 'Asignación iniciada' || stage === 'Cerrada sin reubicación' ? undefined : iso(now, idx % 3 === 0 ? 2 : -2).slice(0, 10),
      closeReason: reason, startDate: started ? iso(now, startDays).slice(0, 10) : undefined,
      history, createdAt: history[0].at, updatedAt: history[history.length - 1].at,
    };
  });

  const internals: Record<string, ProfessionalInternal> = {};
  professionals.forEach((p, i) => {
    const owner = i % 3 === 0 ? 'u-ta1' : i % 3 === 1 ? 'u-ta2' : 'u-del';
    const lastApp = applications.filter(a => a.professionalId === p.id).map(a => a.updatedAt).sort().pop();
    internals[p.id] = {
      professionalId: p.id, ownerId: owner,
      notes: i % 4 === 0 ? [{ id: `n-${i}`, at: iso(now, 8), by: owner, text: 'Observación interna de demostración: perfil con buena disposición a roles de modernización.' }] : [],
      interviews: ['Publicado', 'En validación', 'Pendiente de autorización'].includes(p.status) ? [{ id: `iv-${i}`, at: iso(now, 15 + (i % 6)), by: 'u-ta1', summary: 'Entrevista de caracterización (demostración). Se validan tecnologías principales.', outcome: 'positiva' as const }] : [],
      history: [{ at: iso(now, 28), by: 'u-ds', change: 'Perfil creado desde importación de formulario (demostración)' }, { at: p.consent.updatedAt, by: p.id, change: `Consentimiento v${p.consent.version} registrado` }],
      lastActionAt: lastApp ?? iso(now, 4 + (i * 3) % 18),
    };
  });

  const requests: ClientRequest[] = [
    { id: 'r-01', companyId: 'c-01', contactName: 'Valentina Cruz (demo)', type: 'conversacion', title: 'Modernizar plataforma de pagos', challenge: opportunities[0].challenge, professionalIds: [pid(0), pid(1)], techs: ['Java', 'Spring Boot', 'Oracle'], status: 'Convertida en oportunidad', opportunityId: 'o-01', createdAt: iso(now, 19), assignedTo: 'u-ta1' },
    { id: 'r-02', companyId: 'c-02', contactName: 'Ricardo Oyarzún (demo)', type: 'interes', title: 'Equipo de datos para migración', challenge: 'Necesitamos fortalecer el equipo de datos para migrar procesos ETL a una plataforma moderna.', professionalIds: [pid(19), pid(20)], techs: ['Python', 'SQL', 'Spark'], details: { project: 'Migración ETL', role: 'Data Engineer', modality: 'Híbrido', location: 'Región Metropolitana', startDate: iso(now, -25).slice(0, 10), growth: 'Posibilidad de liderar la práctica de datos' }, status: 'Nueva', createdAt: iso(now, 1) },
    { id: 'r-03', companyId: 'c-03', contactName: 'Andrea Silva (demo)', type: 'squad', title: 'Digital Modernization Squad', challenge: 'Evaluar un equipo para modernizar nuestro canal de e-commerce.', professionalIds: [pid(12), pid(5)], techs: ['React', 'Java', 'Microservicios'], status: 'Nueva', createdAt: iso(now, 2) },
    { id: 'r-04', companyId: 'c-05', contactName: 'Marcela Ortiz (demo)', type: 'concierge', title: 'Refuerzo de equipo de QA', challenge: 'Quiero automatizar mis procesos de QA y reducir regresión manual.', professionalIds: [pid(16)], techs: ['Automatización de pruebas', 'Selenium'], status: 'En revisión', createdAt: iso(now, 3), assignedTo: 'u-ta2' },
    { id: 'r-05', companyId: 'c-04', contactName: 'Gustavo Peña (demo)', type: 'conversacion', title: 'Exploración de talento cloud', challenge: 'Queremos conversar sobre capacidades en AWS y Terraform.', professionalIds: [pid(25)], techs: ['AWS', 'Terraform'], status: 'Nueva', createdAt: iso(now, 0.5) },
  ];

  const collections: Collection[] = [
    { id: 'col-01', companyId: 'c-01', name: 'Plataforma de pagos', project: 'Modernización de plataforma de pagos', professionalIds: [pid(0), pid(1), pid(2)], notes: { [pid(0)]: 'Buena experiencia en banca; revisar con el equipo de arquitectura.' }, sharedWith: ['arquitectura@bancoandino.demo'], createdAt: iso(now, 14) },
    { id: 'col-02', companyId: 'c-01', name: 'Calidad de canales', project: 'QA de canales digitales', professionalIds: [pid(15), pid(16)], notes: {}, sharedWith: [], createdAt: iso(now, 10) },
  ];

  const SQ = (id: string, name: string, purpose: string, challenge: string, techs: string[], roles: [string, string, string[], string[], Seniority, string][]): SquadTemplate => ({
    id, name, purpose, challenge, techs,
    roles: roles.map(([t, f, m, d, s, w], k) => ({ id: `${id}-r${k}`, title: t, family: f, mandatory: m, desirable: d, seniority: s, why: w })),
  });
  const squads: SquadTemplate[] = [
    SQ('sq-1', 'Digital Modernization Squad', 'Modernizar aplicaciones críticas de forma incremental, cuidando la continuidad operativa.', 'Plataformas heredadas que frenan la evolución del negocio.', ['Java', 'Spring Boot', 'Microservicios', 'React', 'Automatización de pruebas'], [
      ['Arquitecto de soluciones', 'Architecture', ['Arquitectura de soluciones', 'Microservicios'], ['Kafka'], 'Lead', 'Define la arquitectura objetivo y el camino incremental.'],
      ['Backend Engineer', 'Backend', ['Java', 'Spring Boot'], ['Oracle', 'Microservicios'], 'Senior', 'Construye los servicios que reemplazan los módulos heredados.'],
      ['Frontend Engineer', 'Frontend', ['React', 'TypeScript'], ['Design Systems'], 'Senior', 'Moderniza la experiencia de usuario.'],
      ['QA Automation Engineer', 'QA & Automation', ['Automatización de pruebas'], ['Postman', 'Karate'], 'Senior', 'Protege la calidad en cada entrega.']]),
    SQ('sq-2', 'QA Automation Squad', 'Instalar una práctica de calidad automatizada integrada al pipeline.', 'Regresión manual extensa y ciclos de prueba lentos.', ['Automatización de pruebas', 'Selenium', 'Postman', 'CI/CD'], [
      ['QA Automation Lead', 'QA & Automation', ['Automatización de pruebas', 'Selenium'], ['Playwright'], 'Senior', 'Define la estrategia y el framework.'],
      ['QA Automation Engineer', 'QA & Automation', ['Automatización de pruebas', 'Postman'], ['Karate'], 'Semi Senior', 'Automatiza pruebas de API y UI.'],
      ['Performance QA Engineer', 'QA & Automation', ['JMeter'], ['k6'], 'Semi Senior', 'Verifica el rendimiento antes de cada salida.'],
      ['DevOps Engineer', 'DevOps', ['CI/CD'], ['Docker'], 'Semi Senior', 'Integra las pruebas al pipeline.']]),
    SQ('sq-3', 'Data Engineering Squad', 'Construir pipelines de datos confiables y un modelo analítico gobernado.', 'Datos dispersos y reportería manual.', ['Python', 'SQL', 'Spark', 'Airflow', 'Power BI'], [
      ['Data Engineering Lead', 'Data & Analytics', ['Python', 'SQL', 'Ingeniería de datos'], ['Spark', 'Airflow'], 'Lead', 'Lidera el diseño de la plataforma de datos.'],
      ['Data Engineer', 'Data & Analytics', ['Python', 'SQL'], ['Oracle', 'Azure Data Factory'], 'Senior', 'Construye y mantiene los pipelines.'],
      ['BI Specialist', 'Data & Analytics', ['Power BI', 'SQL'], ['DAX'], 'Senior', 'Entrega tableros para decidir.'],
      ['Business Analyst', 'Business Analysis', ['Levantamiento de requisitos'], ['BPMN'], 'Semi Senior', 'Traduce necesidades en requisitos de datos.']]),
    SQ('sq-4', 'Cloud Transformation Squad', 'Migrar y operar cargas en la nube con seguridad y automatización.', 'Infraestructura on-premise y entornos no estandarizados.', ['AWS', 'Azure', 'Terraform', 'Kubernetes', 'CI/CD'], [
      ['Cloud Engineer', 'Cloud', ['AWS', 'Terraform'], ['Lambda'], 'Senior', 'Diseña la base cloud como código.'],
      ['DevOps Engineer', 'DevOps', ['CI/CD', 'Docker', 'Kubernetes'], ['GitLab CI'], 'Senior', 'Automatiza entrega y operación.'],
      ['Cybersecurity Specialist', 'Cybersecurity', ['OWASP'], ['SIEM'], 'Senior', 'Asegura la postura de seguridad.'],
      ['Infrastructure Engineer', 'Infrastructure', ['Linux', 'VMware'], ['Redes'], 'Senior', 'Apoya la migración desde infraestructura existente.']]),
    SQ('sq-5', 'Application Development Squad', 'Entregar un producto digital de punta a punta con un equipo ágil.', 'Un nuevo producto que necesita salir al mercado con calidad.', ['React', 'Node.js', 'Java', 'Figma', 'Scrum'], [
      ['Product Manager', 'Product Management', ['Product Discovery', 'Roadmapping'], ['OKRs'], 'Senior', 'Ordena el problema y el roadmap.'],
      ['UX/UI Designer', 'UX/UI', ['Figma', 'Design Systems'], [], 'Senior', 'Diseña una experiencia clara y accesible.'],
      ['Full Stack Developer', 'Full Stack', ['Java', 'React'], ['Spring Boot'], 'Semi Senior', 'Construye funcionalidades completas.'],
      ['Backend Engineer', 'Backend', ['Node.js', 'APIs REST'], ['GraphQL'], 'Senior', 'Provee servicios y APIs.'],
      ['Project Manager', 'Project Management', ['Scrum'], ['Gestión de riesgos'], 'Senior', 'Facilita la coordinación del equipo.']]),
    SQ('sq-6', 'AI Enablement Squad', 'Llevar casos de uso de IA a producción de forma responsable.', 'Interés en IA generativa sin una ruta clara hacia producción.', ['LLM', 'RAG', 'Python', 'AWS'], [
      ['AI / ML Engineer', 'Artificial Intelligence', ['LLM', 'Python'], ['RAG', 'LangChain'], 'Senior', 'Diseña y evalúa la solución de IA.'],
      ['Data Engineer', 'Data & Analytics', ['Python', 'SQL'], ['Airflow'], 'Senior', 'Prepara y gobierna los datos.'],
      ['Cloud Engineer', 'Cloud', ['AWS'], ['Terraform'], 'Senior', 'Provee la plataforma.'],
      ['Cybersecurity Specialist', 'Cybersecurity', ['OWASP'], ['ISO 27001'], 'Senior', 'Revisa riesgos y uso responsable.']]),
  ];

  const names = Object.fromEntries(USERS.map(u => [u.id, u.name]));
  const activities: Activity[] = applications.flatMap(a => a.history.map(h => ({
    id: `act-${a.id}-${h.stage}`, at: h.at, actor: names[h.by] ?? h.by,
    text: `${professionals.find(p => p.id === a.professionalId)!.code} → «${h.stage}» en «${opportunities.find(o => o.id === a.opportunityId)!.title}»`, entity: a.id,
  }))).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 40);
  requests.forEach(r => activities.push({ id: `act-${r.id}`, at: r.createdAt, actor: r.contactName, text: `Solicitud «${r.title}» recibida`, entity: r.id }));
  activities.sort((x, y) => y.at.localeCompare(x.at));

  const notifications: Notification[] = [
    ...requests.filter(r => r.status === 'Nueva').map(r => ({ id: `nt-${r.id}`, at: r.createdAt, to: 'u-ta1', text: `Nueva solicitud de ${companies.find(c => c.id === r.companyId)!.name}: ${r.title}`, read: false, link: '/control/solicitudes' })),
    ...applications.filter(a => a.stage === 'Pendiente de interés profesional').map(a => ({ id: `nt-${a.id}`, at: a.updatedAt, to: a.professionalId, text: `Tienes una oportunidad para conocer: ${opportunities.find(o => o.id === a.opportunityId)!.title}`, read: false, link: '/profesional' })),
  ];

  // Costos SINTÉTICOS (valores inventados, no reflejan remuneraciones reales)
  const costs: Record<string, ProfessionalCost> = {};
  professionals.forEach((p, i) => {
    const base = { 'Junior': 1200000, 'Semi Senior': 2000000, 'Senior': 3200000, 'Lead': 4400000 }[p.seniority] + ((i * 37) % 9) * 50000;
    costs[p.id] = { professionalId: p.id, baseSalary: base, gratification: Math.min(Math.round(base * 0.25), 250000), bonuses: i % 6 === 0 ? 150000 : 0, otherMonthly: 0, updatedAt: iso(now, 20), updatedBy: 'u-sm', synthetic: true };
  });
  return {
    version: SEED_VERSION, professionals, internals, companies, opportunities, applications, requests, collections, squads, activities, notifications,
    audit: [{ id: 'au-0', at: iso(now, 0), actor: 'sistema', role: 'sistema', action: 'seed', entity: 'plataforma', detail: 'Datos sintéticos de demostración cargados' }],
    settings: { baselineGapDays: 60, rotationSalt: 7, minCellSize: 3, staleDays: 7, employerPct: 7, provisionsPct: 8, amberDays: 30, redDays: 60, costThresholdClp: 6000000, notifyEmail: 'correo-pendiente@kibernum.invalid', /* correo DUMMY: reemplazar por el real en Condiciones comerciales */ contact: { label: 'Tu ejecutivo comercial de Kibernum', detail: 'Escríbenos o llámanos indicando tu código de selección. (Canal de demostración: configúralo en Control Center → Condiciones comerciales.)', href: '' }, plan: { minMonths: 6, discounts: [{ month: 1, pct: 50 }, { month: 2, pct: 25 }, { month: 3, pct: 10 }], tiers: [{ talents: 1, firstMonthPct: 50 }, { talents: 2, firstMonthPct: 60 }, { talents: 3, firstMonthPct: 70 }], maxPct: 70, note: 'Condiciones de lanzamiento referenciales; la propuesta formal la entrega el equipo Comercial.' } },
    costs, selections: [], interviews: [], outbox: [],
    accessLog: [], session: null,
  };
}
