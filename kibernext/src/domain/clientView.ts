// Proyección "cliente": única forma en que un cliente ve a un profesional.
// Solo incluye información autorizada. Nunca expone datos internos (notas, entrevistas, responsables,
// estado interno, fechas de programa, motivos de salida, información contractual ni remuneraciones).
import type { EvidenceKind, Professional, ProSkill, Availability, Modality, Seniority, Project, Certification, Experience, SkillLevel } from './types';

export interface ClientSkill { tech: string; kind: 'principal' | 'secundaria'; level: SkillLevel; validated: boolean; evidence: EvidenceKind[]; years?: number; lastUsed?: number }
export interface ClientTalent {
  id: string; code: string; displayName: string; hasPhoto: boolean; initials: string;
  specialty: string; family: string; years: number; seniority: Seniority; skills: ClientSkill[];
  industries: string[]; summary: string; nextChallenge: string; aspirations: string[];
  availability: Availability | null; modalities: Modality[]; location: string;
  experience: Experience[]; projects: Project[]; certifications: Certification[];
  inDevelopment: { title: string; capability: string }[]; video: { title: string; seconds: number } | null; cvOnRequest: boolean;
}

export function isVisibleToClients(p: Professional): boolean { return p.status === 'Publicado' && p.consent.publish; }

export function toClientView(p: Professional): ClientTalent {
  const skill = (s: ProSkill): ClientSkill => ({ tech: s.tech, kind: s.kind, level: s.validatedLevel ?? s.declaredLevel, validated: s.status === 'validado', evidence: s.evidence, years: s.years, lastUsed: s.lastUsed });
  return {
    id: p.id, code: p.code, displayName: p.consent.showName ? p.name : p.code, hasPhoto: p.consent.showPhoto, initials: p.consent.showName ? p.initials : 'KN',
    specialty: p.specialty, family: p.family, years: p.years, seniority: p.seniority, skills: p.skills.map(skill),
    industries: p.industries, summary: p.summary, nextChallenge: p.nextChallenge, aspirations: p.aspirations,
    availability: p.consent.showAvailability ? p.availability : null, modalities: p.modalities, location: p.location,
    experience: p.experience, projects: p.consent.showProjects ? p.projects.filter(x => x.authorized) : [],
    certifications: p.certifications.filter(c => !c.inProgress),
    inDevelopment: [...p.learning.filter(l => l.progress !== 'completado').map(l => ({ title: l.title, capability: l.capability })), ...p.certifications.filter(c => c.inProgress).map(c => ({ title: `${c.name} (en curso)`, capability: 'Certificación en curso' }))],
    video: p.consent.video && p.video ? p.video : null, cvOnRequest: p.consent.cvOnRequest,
  };
}
