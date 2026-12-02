// Modelo de dominio de KiberNext. Todo dato del prototipo es SINTÉTICO (demostración).

export type Role =
  | 'service_manager' | 'delivery' | 'talent_acquisition' | 'delivery_support'
  | 'comercial' | 'cliente' | 'profesional' | 'admin';

export const ROLE_LABEL: Record<Role, string> = {
  service_manager: 'Service Manager', delivery: 'Delivery', talent_acquisition: 'Talent Acquisition',
  delivery_support: 'Delivery Support', comercial: 'Comercial', cliente: 'Cliente',
  profesional: 'Profesional', admin: 'Administrador',
};
export const STAFF_ROLES: Role[] = ['service_manager', 'delivery', 'talent_acquisition', 'delivery_support', 'comercial', 'admin'];

export type Seniority = 'Junior' | 'Semi Senior' | 'Senior' | 'Lead';
export const SENIORITIES: Seniority[] = ['Junior', 'Semi Senior', 'Senior', 'Lead'];

export type SkillLevel = 'Experiencia inicial' | 'Experiencia práctica' | 'Dominio avanzado' | 'Experiencia experta';
export const SKILL_LEVELS: SkillLevel[] = ['Experiencia inicial', 'Experiencia práctica', 'Dominio avanzado', 'Experiencia experta'];

export type EvidenceKind = 'self' | 'ta' | 'project' | 'cert';
export const EVIDENCE_LABEL: Record<EvidenceKind, string> = {
  self: 'Autodeclarado', ta: 'Validado por Talent Acquisition', project: 'Respaldado por proyectos', cert: 'Respaldado por certificación o evaluación',
};
export type ValidationStatus = 'autodeclarado' | 'en_validacion' | 'validado';

export interface ProSkill {
  tech: string;
  kind: 'principal' | 'secundaria';
  declaredLevel: SkillLevel;
  validatedLevel?: SkillLevel;
  years?: number;
  lastUsed?: number; // año
  evidence: EvidenceKind[];
  status: ValidationStatus;
}

export type ProfileStatus =
  | 'Pendiente de caracterización' | 'Caracterizado' | 'En validación'
  | 'Pendiente de autorización' | 'Publicado' | 'Pausado' | 'Archivado';
export const PROFILE_STATUSES: ProfileStatus[] = [
  'Pendiente de caracterización', 'Caracterizado', 'En validación', 'Pendiente de autorización', 'Publicado', 'Pausado', 'Archivado',
];

export type Availability = 'Inmediata' | 'En 2 semanas' | 'En 30 días' | 'A convenir';
export type Modality = 'Remoto' | 'Híbrido' | 'Presencial';

export interface Project {
  id: string; title: string; industry: string; context: string; challenge: string;
  participation: string; techs: string[]; period: string;
  results: { text: string; verified: boolean }[]; // nunca se inventan resultados de impacto
  authorized: boolean; // visible a clientes
}
export interface Certification { name: string; issuer: string; year?: number; inProgress?: boolean }
export interface LearningItem { title: string; kind: 'ruta' | 'certificación' | 'curso'; progress: 'en curso' | 'planificado' | 'completado'; capability: string }
export interface Experience { role: string; period: string; industry: string; summary: string }

export interface Consent {
  publish: boolean;        // aparecer en el explorador de clientes
  showName: boolean;       // si es false se muestra solo el identificador
  showPhoto: boolean;
  showAvailability: boolean;
  showProjects: boolean;
  cvOnRequest: boolean;    // CV solo con autorización específica
  video: boolean;
  updatedAt: string;
  version: number;
}

export interface Professional {
  id: string;
  code: string;            // identificador público (KN-014)
  name: string;            // nombre ficticio (solo visible si consent.showName)
  initials: string;
  specialty: string;
  family: string;
  years: number;
  seniority: Seniority;
  skills: ProSkill[];
  industries: string[];
  summary: string;         // lo que puedo aportar
  nextChallenge: string;   // mi próximo desafío
  aspirations: string[];
  availability: Availability;
  modalities: Modality[];
  location: string;        // general (región)
  experience: Experience[];
  projects: Project[];
  certifications: Certification[];
  learning: LearningItem[];
  video?: { title: string; seconds: number };
  consent: Consent;
  status: ProfileStatus;
  programEntry: string;    // fecha de ingreso al programa
  rotationKey: number;     // semilla de rotación equitativa
  synthetic: true;
}

// Datos internos: NUNCA se envían a la vista de cliente ni al portal de otros roles.
export interface ProfessionalInternal {
  professionalId: string;
  ownerId: string;         // responsable (Talent Acquisition / Delivery)
  notes: { id: string; at: string; by: string; text: string }[];
  interviews: { id: string; at: string; by: string; summary: string; outcome: 'positiva' | 'con observaciones' }[];
  history: { at: string; by: string; change: string }[];
  lastActionAt: string;
}

export interface Company {
  id: string; name: string; sector: string; kind: 'actual' | 'prospecto' | 'invitado';
  commercialOwner: string; invited: boolean; active: boolean; domain: string;
  contacts: { id: string; name: string; email: string; title: string }[];
  interactions: { id: string; at: string; type: string; note: string; by: string }[];
  nextAction?: { text: string; due: string };
  synthetic: true;
}

export type OppStatus = 'Abierta' | 'En curso' | 'Cerrada';
export interface Requirements {
  mandatory: string[]; desirable: string[]; seniority?: Seniority; industry?: string;
  modality?: Modality; startDate?: string; certifications?: string[];
}
export interface Opportunity {
  id: string; title: string; companyId: string; source: 'cliente' | 'radar' | 'comercial';
  challenge: string; role: string; project: string; requirements: Requirements;
  location: string; conditions?: string; growth?: string;
  owner: string; status: OppStatus; createdAt: string; synthetic: true;
  validatedByTA: boolean; revealCompany: boolean;
}

export const STAGES = [
  'Identificada', 'Pendiente de validación', 'Pendiente de interés profesional', 'Profesional interesado',
  'Presentado al cliente', 'Entrevista agendada', 'Entrevista realizada', 'Feedback pendiente',
  'Oferta', 'Reubicación confirmada', 'Asignación iniciada', 'Cerrada sin reubicación',
] as const;
export type Stage = typeof STAGES[number];

export interface Application {
  id: string; opportunityId: string; professionalId: string; stage: Stage;
  owner: string; nextAction?: string; nextActionDue?: string; closeReason?: string;
  startDate?: string; // fecha real de inicio de asignación
  history: { at: string; stage: Stage; by: string; note?: string }[];
  createdAt: string; updatedAt: string;
}

export interface ClientRequest {
  id: string; companyId: string; contactName: string; type: 'conversacion' | 'interes' | 'squad' | 'concierge';
  title: string; challenge: string; professionalIds: string[]; techs: string[];
  details?: { project?: string; role?: string; modality?: string; location?: string; startDate?: string; conditions?: string; growth?: string };
  status: 'Nueva' | 'En revisión' | 'Convertida en oportunidad' | 'Descartada';
  opportunityId?: string; createdAt: string; assignedTo?: string;
}

export interface Collection {
  id: string; companyId: string; name: string; project: string;
  professionalIds: string[]; notes: Record<string, string>; sharedWith: string[]; createdAt: string;
}

export interface SquadRoleDef {
  id: string; title: string; family: string; mandatory: string[]; desirable: string[]; seniority: Seniority; why: string;
}
export interface SquadTemplate {
  id: string; name: string; purpose: string; challenge: string; techs: string[]; roles: SquadRoleDef[];
}

export interface Activity { id: string; at: string; actor: string; text: string; entity?: string }
export interface Notification { id: string; at: string; to: string; text: string; read: boolean; link?: string }
export interface AuditLog { id: string; at: string; actor: string; role: Role | 'sistema'; action: string; entity: string; detail?: string }

export interface InterviewSlot { date: string; time: string } // AAAA-MM-DD, HH:MM
export interface InterviewRequest {
  id: string; code: string; createdAt: string; professionalIds: string[]; slots: [InterviewSlot, InterviewSlot]; durationMin: number; notes?: string;
  contact: { name: string; organization: string; email?: string; phone?: string };
  status: 'Nueva' | 'En coordinación' | 'Confirmada' | 'Cerrada'; confirmedSlot?: 0 | 1; companyId?: string; opportunityId?: string; closeReason?: string;
}
/** Correo SIMULADO: el prototipo no envía correos; guarda el mensaje que enviaría el sistema (se conectará a Power Automate/SMTP). */
export interface EmailMsg { id: string; at: string; to: string; subject: string; body: string; simulated: true }
export interface PlatformSettings {
  baselineGapDays: number; rotationSalt: number; minCellSize: number; staleDays: number;
  // Parámetros de costo (REFERENCIALES: deben validarlos Finanzas y RR.HH.)
  employerPct: number;     // aportes del empleador sobre la renta bruta mensual (%)
  provisionsPct: number;   // provisiones (vacaciones, indemnizaciones) sobre la renta bruta mensual (%)
  amberDays: number;       // días sin asignación para pasar a prioridad media
  redDays: number;         // días sin asignación para pasar a prioridad alta
  costThresholdClp: number;// costo acumulado sin asignación que dispara alerta
  contact: ContactChannel;
  notifyEmail: string;     // buzón de Kibernum que recibe las solicitudes de entrevista
  plan: CommercialPlan;    // condiciones de lanzamiento mostradas en la landing (solo porcentajes; nunca tarifas por persona)
}
export interface CommercialPlan {
  minMonths: number; discounts: { month: number; pct: number }[]; note: string;
  /** Descuento del primer mes según cuántos talentos lleva el cliente (3+ usa el último tramo). Los meses siguientes escalan en proporción. */
  tiers: { talents: number; firstMonthPct: number }[]; maxPct: number;
}
/** Canal de contacto de KIBERNUM (no de los profesionales). */
export interface ContactChannel { label: string; detail: string; href: string }
/** Selección anónima de un visitante: solo códigos de perfil, sin datos personales del cliente. */
export interface SelectionCode { code: string; professionalIds: string[]; months: number; createdAt: string; status: 'Nueva' | 'Atendida'; requestId?: string }
// CONFIDENCIAL: se guarda aparte de Professional y NUNCA entra a la vista de cliente ni al matching.
export interface ProfessionalCost { professionalId: string; baseSalary: number; gratification: number; bonuses: number; otherMonthly: number; updatedAt: string; updatedBy: string; synthetic: true }

export interface Session { role: Role; userId: string; name: string; companyId?: string; professionalId?: string }

export interface AppState {
  version: number;
  professionals: Professional[];
  internals: Record<string, ProfessionalInternal>;
  companies: Company[];
  opportunities: Opportunity[];
  applications: Application[];
  requests: ClientRequest[];
  collections: Collection[];
  squads: SquadTemplate[];
  activities: Activity[];
  notifications: Notification[];
  audit: AuditLog[];
  settings: PlatformSettings;
  costs: Record<string, ProfessionalCost>;
  selections: SelectionCode[];
  interviews: InterviewRequest[];
  outbox: EmailMsg[];
  accessLog: { at: string; companyId: string; professionalId: string; kind: 'passport' | 'cv_request' }[];
  session: Session | null;
}
