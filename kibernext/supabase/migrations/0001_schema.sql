-- KiberNext · esquema PostgreSQL/Supabase con Row Level Security.
-- ESTADO: diseño listo para revisión; NO desplegado ni probado contra datos reales.
-- Debe pasar revisión jurídica (Ley 19.628 / Ley 21.719) y de seguridad corporativa antes de usarse.
create extension if not exists "pgcrypto";

create type app_role as enum ('service_manager','delivery','talent_acquisition','delivery_support','comercial','cliente','profesional','admin');
create type profile_status as enum ('pendiente_caracterizacion','caracterizado','en_validacion','pendiente_autorizacion','publicado','pausado','archivado');
create type pipeline_stage as enum ('identificada','pendiente_validacion','pendiente_interes_profesional','profesional_interesado','presentado_cliente','entrevista_agendada','entrevista_realizada','feedback_pendiente','oferta','reubicacion_confirmada','asignacion_iniciada','cerrada_sin_reubicacion');
create type evidence_kind as enum ('self','ta','project','cert');

create table roles (id serial primary key, role app_role unique not null);
create table users (id uuid primary key references auth.users on delete cascade, full_name text not null, role app_role not null, created_at timestamptz default now(), updated_at timestamptz default now(), deleted_at timestamptz);
create table organizations (id uuid primary key default gen_random_uuid(), name text not null, sector text, kind text check (kind in ('actual','prospecto','invitado')), email_domain text not null, commercial_owner uuid references users, active boolean default false, created_at timestamptz default now(), updated_at timestamptz default now());
create table organization_members (organization_id uuid references organizations on delete cascade, user_id uuid references users on delete cascade, title text, invited_at timestamptz default now(), revoked_at timestamptz, primary key (organization_id, user_id));
create table technology_families (id serial primary key, name text unique not null);
create table skills (id serial primary key, name text unique not null, family_id int references technology_families, related int[] default '{}');

-- Datos del profesional: separados en tablas "internas" (solo staff) y "autorizadas" (visibles a clientes vía vista).
create table professionals (id uuid primary key default gen_random_uuid(), user_id uuid references users, public_code text unique not null, full_name text not null, status profile_status not null default 'pendiente_caracterizacion', owner_id uuid references users, program_entry date default current_date, rotation_key int default (random()*1000000)::int, created_at timestamptz default now(), updated_at timestamptz default now(), anonymized_at timestamptz);
create table professional_profiles (professional_id uuid primary key references professionals on delete cascade, specialty text, family_id int references technology_families, years_experience numeric(4,1) check (years_experience between 0 and 50), seniority text check (seniority in ('Junior','Semi Senior','Senior','Lead')), summary text, next_challenge text, aspirations text[], industries text[], availability text, modalities text[], region text, updated_at timestamptz default now());
create table professional_skills (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, skill_id int references skills, kind text check (kind in ('principal','secundaria')), declared_level smallint check (declared_level between 1 and 4), validated_level smallint check (validated_level between 1 and 4), years numeric(4,1), last_used_year int, evidence evidence_kind[] default '{self}', validation_status text default 'autodeclarado' check (validation_status in ('autodeclarado','en_validacion','validado')), validated_by uuid references users, validated_at timestamptz, unique (professional_id, skill_id));
create table professional_experience (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, role text, period text, industry text, summary text);
create table projects (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, title text, industry text, context text, challenge text, participation text, techs text[], period text, results jsonb default '[]', authorized boolean default false); -- results: [{text, verified}] nunca inventados
create table certifications (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, name text, issuer text, year int, in_progress boolean default false, validated boolean default false);
create table learning_paths (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, title text, kind text, progress text, capability text);
create table professional_preferences (professional_id uuid primary key references professionals on delete cascade, preferences jsonb default '{}');
create table professional_consents (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, version int not null, publish boolean default false, show_name boolean default false, show_photo boolean default false, show_availability boolean default false, show_projects boolean default false, cv_on_request boolean default false, show_video boolean default false, given_at timestamptz default now(), given_by text not null, revoked_at timestamptz, unique (professional_id, version)); -- histórico inmutable; vigente = mayor versión
create table documents (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, kind text check (kind in ('cv','certificado','video')), storage_path text not null, authorized_for uuid[] default '{}', created_at timestamptz default now()); -- bucket PRIVADO; acceso solo con URL firmada temporal
create table internal_notes (id uuid primary key default gen_random_uuid(), professional_id uuid references professionals on delete cascade, author_id uuid references users, kind text check (kind in ('nota','entrevista','correccion')), body text not null, created_at timestamptz default now());

create table client_challenges (id uuid primary key default gen_random_uuid(), organization_id uuid references organizations, author_id uuid references users, title text, body text, status text default 'Nueva', professional_ids uuid[], techs text[], details jsonb, assigned_to uuid references users, created_at timestamptz default now());
create table opportunities (id uuid primary key default gen_random_uuid(), organization_id uuid references organizations, challenge_id uuid references client_challenges, title text not null, source text check (source in ('cliente','radar','comercial')), role text, challenge text, location text, conditions text, growth text, owner_id uuid references users, status text default 'Abierta', validated_by_ta boolean default false, reveal_company boolean default false, created_at timestamptz default now());
create table opportunity_requirements (id uuid primary key default gen_random_uuid(), opportunity_id uuid references opportunities on delete cascade, skill_id int references skills, mandatory boolean default true, seniority text, industry text, modality text, start_date date, certification text);
create table matches (id uuid primary key default gen_random_uuid(), opportunity_id uuid references opportunities, professional_id uuid references professionals, category text, result jsonb not null, engine text not null default 'rules-v1', validated_by uuid references users, created_at timestamptz default now()); -- explicable; la IA no decide
create table applications (id uuid primary key default gen_random_uuid(), opportunity_id uuid references opportunities, professional_id uuid references professionals, stage pipeline_stage not null default 'identificada', owner_id uuid references users, next_action text, next_action_due date, close_reason text, start_date date, created_at timestamptz default now(), updated_at timestamptz default now(), unique (opportunity_id, professional_id));
create table application_history (id bigserial primary key, application_id uuid references applications on delete cascade, stage pipeline_stage, by_user uuid, note text, at timestamptz default now());
create table professional_opportunity_interests (id uuid primary key default gen_random_uuid(), application_id uuid references applications, interested boolean not null, note text, at timestamptz default now());
create table interviews (id uuid primary key default gen_random_uuid(), application_id uuid references applications, scheduled_at timestamptz, feedback text);
create table assignments (id uuid primary key default gen_random_uuid(), application_id uuid unique references applications, professional_id uuid references professionals, start_date date not null, confirmed_at timestamptz); -- reubicación efectiva = asignación iniciada
create table collections (id uuid primary key default gen_random_uuid(), organization_id uuid references organizations not null, owner_id uuid references users, name text not null, project text, created_at timestamptz default now());
create table saved_profiles (collection_id uuid references collections on delete cascade, professional_id uuid references professionals, note text, primary key (collection_id, professional_id));
create table collection_shares (collection_id uuid references collections on delete cascade, user_id uuid references users, primary key (collection_id, user_id));
create table squad_templates (id uuid primary key default gen_random_uuid(), name text, purpose text, challenge text, techs text[]);
create table squad_roles (id uuid primary key default gen_random_uuid(), template_id uuid references squad_templates on delete cascade, title text, family_id int references technology_families, mandatory text[], desirable text[], seniority text, why text);
create table squad_selections (id uuid primary key default gen_random_uuid(), organization_id uuid references organizations, template_id uuid references squad_templates, config jsonb, created_at timestamptz default now());
create table activities (id bigserial primary key, actor uuid, text text, entity text, at timestamptz default now());
create table notifications (id bigserial primary key, to_user uuid, text text, link text, read boolean default false, at timestamptz default now());
create table audit_logs (id bigserial primary key, actor uuid, role app_role, action text not null, entity text, detail jsonb, at timestamptz default now()); -- solo INSERT; sin UPDATE/DELETE
create table access_logs (id bigserial primary key, organization_id uuid, professional_id uuid, kind text, at timestamptz default now());
create table platform_settings (key text primary key, value jsonb not null);

-- Helpers de autorización (aplicados en la BASE DE DATOS, no solo en la interfaz)
create function current_role_() returns app_role language sql stable security definer set search_path = public as $$ select role from users where id = auth.uid() and deleted_at is null $$;
create function is_staff() returns boolean language sql stable as $$ select current_role_() in ('service_manager','delivery','talent_acquisition','delivery_support','comercial','admin') $$;
create function my_org() returns uuid language sql stable security definer set search_path = public as $$ select organization_id from organization_members where user_id = auth.uid() and revoked_at is null limit 1 $$;
create function my_professional() returns uuid language sql stable as $$ select id from professionals where user_id = auth.uid() $$;
create function current_consent(p uuid) returns professional_consents language sql stable security definer set search_path = public as $$ select c from professional_consents c where professional_id = p and revoked_at is null order by version desc limit 1 $$;

-- Vista de cliente: ÚNICA superficie que ven los clientes. Solo publicado + consentimiento vigente; respeta cada opción de privacidad.
create view client_talent with (security_barrier = true) as
select p.id, p.public_code, case when (current_consent(p.id)).show_name then p.full_name else p.public_code end as display_name,
       pr.specialty, pr.family_id, pr.years_experience, pr.seniority, pr.summary, pr.next_challenge, pr.industries, pr.modalities, pr.region,
       case when (current_consent(p.id)).show_availability then pr.availability end as availability
from professionals p join professional_profiles pr on pr.professional_id = p.id
where p.status = 'publicado' and (current_consent(p.id)).publish and my_org() is not null and exists (select 1 from organizations o where o.id = my_org() and o.active);

-- RLS
do $$ declare t text; begin foreach t in array array['users','organizations','organization_members','professionals','professional_profiles','professional_skills','professional_experience','projects','certifications','learning_paths','professional_preferences','professional_consents','documents','internal_notes','client_challenges','opportunities','opportunity_requirements','matches','applications','application_history','professional_opportunity_interests','interviews','assignments','collections','saved_profiles','collection_shares','activities','notifications','audit_logs','access_logs','platform_settings'] loop execute format('alter table %I enable row level security', t); end loop; end $$;

create policy staff_all_prof on professionals for all using (is_staff() and current_role_() <> 'comercial') with check (is_staff() and current_role_() in ('talent_acquisition','delivery','delivery_support'));
create policy pro_self on professionals for select using (user_id = auth.uid());
create policy staff_prof_profile on professional_profiles for all using (is_staff() and current_role_() <> 'comercial');
create policy pro_self_profile on professional_profiles for all using (professional_id = my_professional());
create policy staff_skills on professional_skills for all using (is_staff() and current_role_() <> 'comercial') with check (current_role_() in ('talent_acquisition','delivery','delivery_support'));
create policy pro_self_skills on professional_skills for select using (professional_id = my_professional());
create policy pro_consent_read on professional_consents for select using (professional_id = my_professional() or current_role_() in ('talent_acquisition','service_manager'));
create policy pro_consent_insert on professional_consents for insert with check (professional_id = my_professional() or current_role_() = 'talent_acquisition'); -- sin UPDATE/DELETE: histórico inmutable
create policy notes_staff on internal_notes for all using (current_role_() in ('talent_acquisition','delivery','service_manager')); -- clientes y profesionales: sin acceso
create policy docs_staff on documents for select using (current_role_() in ('talent_acquisition','delivery','delivery_support'));
create policy org_own on organizations for select using (id = my_org() or is_staff());
create policy staff_orgs_write on organizations for all using (current_role_() in ('comercial','admin')) with check (current_role_() in ('comercial','admin'));
create policy challenges_client on client_challenges for all using (organization_id = my_org()) with check (organization_id = my_org());
create policy challenges_staff on client_challenges for all using (current_role_() in ('talent_acquisition','comercial','service_manager'));
create policy opp_staff on opportunities for all using (current_role_() in ('talent_acquisition','comercial','service_manager','delivery')) with check (current_role_() in ('talent_acquisition','comercial'));
create policy opp_client on opportunities for select using (organization_id = my_org());
create policy app_staff_read on applications for select using (current_role_() in ('talent_acquisition','delivery','service_manager','comercial'));
create policy app_staff_write on applications for update using (current_role_() in ('talent_acquisition','delivery','service_manager'));
create policy app_pro_read on applications for select using (professional_id = my_professional() and stage >= 'pendiente_interes_profesional');
create policy coll_org on collections for all using (organization_id = my_org()) with check (organization_id = my_org());
create policy saved_org on saved_profiles for all using (exists (select 1 from collections c where c.id = collection_id and c.organization_id = my_org()));
create policy audit_read on audit_logs for select using (current_role_() = 'admin');
create policy audit_insert on audit_logs for insert with check (true);

-- Reglas de negocio en la base de datos
create function enforce_pipeline_rules() returns trigger language plpgsql as $$
begin
  if new.stage >= 'presentado_cliente' and new.stage <> 'cerrada_sin_reubicacion' and not exists (select 1 from application_history h where h.application_id = new.id and h.stage = 'profesional_interesado') then raise exception 'No se puede presentar sin el interés del profesional'; end if;
  if new.stage = 'asignacion_iniciada' and new.start_date is null then raise exception 'Falta la fecha de inicio de la asignación'; end if;
  if new.stage = 'cerrada_sin_reubicacion' and coalesce(new.close_reason,'') = '' then raise exception 'Falta el motivo de cierre'; end if;
  new.updated_at = now(); insert into application_history(application_id, stage, by_user) values (new.id, new.stage, auth.uid()); return new;
end $$;
create trigger trg_pipeline before update of stage on applications for each row when (old.stage is distinct from new.stage) execute function enforce_pipeline_rules();
create function publish_requires_consent() returns trigger language plpgsql as $$
begin if new.status = 'publicado' and not coalesce((current_consent(new.id)).publish,false) then raise exception 'No se puede publicar sin consentimiento vigente'; end if; return new; end $$;
create trigger trg_publish before update of status on professionals for each row execute function publish_requires_consent();

-- Anonimización (retención/eliminación): conserva métricas, elimina datos personales
create function anonymize_professional(p uuid) returns void language plpgsql security definer as $$
begin update professionals set full_name='Anonimizado', user_id=null, anonymized_at=now(), status='archivado' where id=p; delete from documents where professional_id=p; delete from internal_notes where professional_id=p; insert into audit_logs(actor, action, entity) values (auth.uid(),'anonymize',p::text); end $$;
-- Storage: bucket privado "documents"; sin políticas públicas; URLs firmadas de corta duración emitidas por una función de backend.
