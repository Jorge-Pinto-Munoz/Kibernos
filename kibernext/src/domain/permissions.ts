import type { Role } from './types';

export type Perm =
  | 'talent.explore' | 'collections.manage' | 'requests.create' | 'client.own'
  | 'dashboard.view' | 'dashboard.drill' | 'professionals.read' | 'professionals.write' | 'professionals.validate'
  | 'consent.manage' | 'import.run' | 'pipeline.read' | 'pipeline.write' | 'opportunities.write'
  | 'radar.use' | 'clients.read' | 'clients.write' | 'requests.triage'
  | 'costs.view' | 'costs.edit' | 'inactivity.view' | 'audit.view' | 'users.manage' | 'settings.edit' | 'own.profile' | 'internal.notes';

const M: Record<Role, Perm[]> = {
  service_manager: ['costs.view', 'costs.edit', 'inactivity.view', 'talent.explore', 'dashboard.view', 'dashboard.drill', 'professionals.read', 'pipeline.read', 'pipeline.write', 'clients.read', 'radar.use', 'requests.triage', 'settings.edit', 'internal.notes'],
  delivery: ['inactivity.view', 'talent.explore', 'dashboard.view', 'dashboard.drill', 'professionals.read', 'professionals.write', 'pipeline.read', 'pipeline.write', 'radar.use', 'internal.notes', 'clients.read'],
  talent_acquisition: ['inactivity.view', 'talent.explore', 'dashboard.view', 'dashboard.drill', 'professionals.read', 'professionals.write', 'professionals.validate', 'consent.manage', 'pipeline.read', 'pipeline.write', 'opportunities.write', 'radar.use', 'requests.triage', 'clients.read', 'internal.notes'],
  delivery_support: ['dashboard.view', 'professionals.read', 'professionals.write', 'import.run', 'pipeline.read'],
  comercial: ['talent.explore', 'dashboard.view', 'clients.read', 'clients.write', 'opportunities.write', 'requests.triage', 'radar.use', 'pipeline.read'],
  cliente: ['talent.explore', 'collections.manage', 'requests.create', 'client.own'],
  profesional: ['own.profile'],
  admin: ['dashboard.view', 'audit.view', 'users.manage', 'settings.edit', 'professionals.read', 'clients.read', 'pipeline.read'],
};

/** Visitante sin sesión (landing pública): solo puede explorar lo que cada profesional autorizó. */
export const VISITOR_PERMS: Perm[] = ['talent.explore', 'requests.create'];
export function can(role: Role | undefined, perm: Perm): boolean { return role ? M[role].includes(perm) : VISITOR_PERMS.includes(perm); }
export class Forbidden extends Error { constructor(public perm: Perm, public role?: Role) { super(`Acceso denegado: el rol «${role ?? 'sin sesión'}» no tiene el permiso «${perm}».`); this.name = 'Forbidden'; } }
export function assertCan(role: Role | undefined, perm: Perm): void { if (!can(role, perm)) throw new Forbidden(perm, role); }
export const permsOf = (role: Role) => M[role];
