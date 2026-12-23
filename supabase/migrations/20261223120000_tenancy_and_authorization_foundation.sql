-- CoachingOS tenancy and authorization foundation.
-- Apply with Supabase migrations after reviewing in a disposable project.
-- No client-side path can create or promote platform administrators.

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_admins (
  slot smallint primary key check (slot in (1, 2)),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
comment on table public.platform_admins is
  'Exactly two reserved slots. Provision slots 1 and 2 out-of-band by trusted project owner; never expose writes to app roles.';

create table public.institutes (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  display_name text not null,
  slug text not null unique,
  email text,
  phone text,
  timezone text not null default 'Asia/Kolkata',
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  name text not null,
  code text,
  address jsonb not null default '{}'::jsonb,
  is_head_office boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, institute_id),
  unique (institute_id, code)
);
create unique index branches_one_head_office_per_institute
  on public.branches(institute_id) where is_head_office;

create table public.institute_members (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  branch_id uuid,
  status text not null default 'invited'
    check (status in ('invited', 'active', 'suspended', 'left')),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  unique (institute_id, user_id),
  unique (id, institute_id),
  foreign key (branch_id, institute_id)
    references public.branches(id, institute_id) on delete restrict
);
create index institute_members_user_status_idx
  on public.institute_members(user_id, status, institute_id);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid references public.institutes(id) on delete restrict,
  role_key text not null,
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, institute_id),
  check (role_key ~ '^[a-z][a-z0-9_.-]{1,63}$')
);
create unique index roles_global_key_uq on public.roles(role_key)
  where institute_id is null;
create unique index roles_institute_key_uq on public.roles(institute_id, role_key)
  where institute_id is not null;

create table public.permissions (
  permission_key text primary key,
  description text not null
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  institute_id uuid references public.institutes(id) on delete cascade,
  permission_key text not null references public.permissions(permission_key) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_key)
);

create or replace function private.validate_role_permission_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  role_institute_id uuid;
begin
  select r.institute_id into role_institute_id
  from public.roles r where r.id = new.role_id;

  if not found or role_institute_id is distinct from new.institute_id then
    raise exception 'Role permission scope must match its role';
  end if;

  return new;
end;
$function$;
revoke all on function private.validate_role_permission_scope() from public, anon, authenticated;
create trigger role_permissions_validate_scope
  before insert or update of role_id, institute_id on public.role_permissions
  for each row execute function private.validate_role_permission_scope();

create table public.member_roles (
  institute_id uuid not null,
  member_id uuid not null,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (member_id, role_id),
  foreign key (member_id, institute_id)
    references public.institute_members(id, institute_id) on delete cascade
);

-- Global system roles can be assigned in any institute; institute-custom roles
-- can only be assigned inside the institute that owns the role.
create or replace function private.validate_member_role_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  role_institute_id uuid;
begin
  select r.institute_id into role_institute_id
  from public.roles r where r.id = new.role_id;

  if not found then
    raise exception 'Role does not exist';
  end if;

  if role_institute_id is not null and role_institute_id <> new.institute_id then
    raise exception 'Role belongs to a different institute';
  end if;

  return new;
end;
$function$;
revoke all on function private.validate_member_role_scope() from public, anon, authenticated;
create trigger member_roles_validate_scope
  before insert or update of role_id, institute_id on public.member_roles
  for each row execute function private.validate_member_role_scope();

create table public.audit_logs (
  id bigint generated always as identity primary key,
  institute_id uuid references public.institutes(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);
create index audit_logs_institute_created_idx
  on public.audit_logs(institute_id, created_at desc);
create index audit_logs_actor_created_idx
  on public.audit_logs(actor_user_id, created_at desc);

insert into public.permissions(permission_key, description) values
  ('institute.read', 'View institute settings'),
  ('institute.update', 'Update institute settings'),
  ('branches.read', 'View branches'),
  ('branches.manage', 'Create and update branches'),
  ('staff.read', 'View staff and memberships'),
  ('staff.manage', 'Invite, suspend and manage staff'),
  ('roles.manage', 'Manage role assignments'),
  ('students.read', 'View students'),
  ('students.manage', 'Manage students and admissions'),
  ('academics.read', 'View courses, batches and academic records'),
  ('academics.manage', 'Manage courses, batches and academic records'),
  ('attendance.read', 'View attendance'),
  ('attendance.manage', 'Record and correct attendance'),
  ('fees.read', 'View fees, invoices and receipts'),
  ('fees.manage', 'Record and manage manual fee transactions'),
  ('reports.read', 'View institute reports')
on conflict (permission_key) do nothing;

-- Seed global role definitions. Role assignment and institute onboarding are server-controlled.
insert into public.roles(institute_id, role_key, name, description, is_system) values
  (null, 'owner', 'Owner', 'Full institute-level authority', true),
  (null, 'admin', 'Administrator', 'Institute administration', true),
  (null, 'branch_manager', 'Branch Manager', 'Manage an assigned branch', true),
  (null, 'accountant', 'Accountant', 'Manage manual fee records', true),
  (null, 'admission_manager', 'Admission Manager', 'Manage admissions and student records', true),
  (null, 'teacher', 'Teacher', 'Academic and attendance access', true),
  (null, 'receptionist', 'Receptionist', 'Front desk and admission support', true)
on conflict do nothing;

-- Default global-role permissions. Institute-specific custom roles can be
-- configured later through server-side administrative workflows.
insert into public.role_permissions(role_id, institute_id, permission_key)
select r.id, r.institute_id, p.permission_key
from public.roles r
cross join public.permissions p
where r.institute_id is null
  and (
    r.role_key in ('owner', 'admin')
    or (r.role_key = 'branch_manager' and p.permission_key in (
      'branches.read', 'students.read', 'students.manage',
      'academics.read', 'academics.manage', 'attendance.read',
      'attendance.manage', 'reports.read'
    ))
    or (r.role_key = 'accountant' and p.permission_key in (
      'fees.read', 'fees.manage', 'reports.read'
    ))
    or (r.role_key = 'admission_manager' and p.permission_key in (
      'students.read', 'students.manage', 'academics.read', 'reports.read'
    ))
    or (r.role_key = 'teacher' and p.permission_key in (
      'students.read', 'academics.read', 'attendance.read',
      'attendance.manage'
    ))
    or (r.role_key = 'receptionist' and p.permission_key in (
      'students.read', 'students.manage', 'fees.read'
    ))
  )
on conflict (role_id, permission_key) do nothing;

-- Keep authorization helpers outside exposed schemas. SECURITY DEFINER is narrowly
-- scoped, has an empty search_path, and is executable only by authenticated callers.
create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.jwt() ->> 'aal') = 'aal2'
    and exists (
      select 1 from public.platform_admins pa
      where pa.user_id = (select auth.uid())
    );
$function$;

create or replace function private.is_institute_member(target_institute_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.institute_members im
    where im.institute_id = target_institute_id
      and im.user_id = (select auth.uid())
      and im.status = 'active'
  );
$function$;

create or replace function private.has_institute_permission(
  target_institute_id uuid,
  required_permission text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.institute_members im
    join public.member_roles mr
      on mr.member_id = im.id and mr.institute_id = im.institute_id
    join public.role_permissions rp
      on rp.role_id = mr.role_id
     and (rp.institute_id is null or rp.institute_id = im.institute_id)
    where im.institute_id = target_institute_id
      and im.user_id = (select auth.uid())
      and im.status = 'active'
      and rp.permission_key = required_permission
  );
$function$;

revoke all on function private.is_platform_admin() from public, anon;
revoke all on function private.is_institute_member(uuid) from public, anon;
revoke all on function private.has_institute_permission(uuid, text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.is_institute_member(uuid) to authenticated;
grant execute on function private.has_institute_permission(uuid, text) to authenticated;

-- Create a profile from trusted Auth user creation metadata. User metadata is
-- used only for display fields, never for authorization.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles(id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$function$;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- RLS is enabled on every exposed public table. App roles receive only the
-- operations used by this foundation; privileged writes remain server-side.
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.institutes enable row level security;
alter table public.branches enable row level security;
alter table public.institute_members enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.member_roles enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles, public.platform_admins, public.institutes,
  public.branches, public.institute_members, public.roles, public.permissions,
  public.role_permissions, public.member_roles, public.audit_logs
from anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.institutes, public.branches, public.institute_members,
  public.roles, public.permissions, public.role_permissions,
  public.member_roles to authenticated;
grant select on public.audit_logs to authenticated;

create policy profiles_select_self on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy institutes_select_member on public.institutes
  for select to authenticated
  using ((select private.is_institute_member(id)));

create policy branches_select_member on public.branches
  for select to authenticated
  using ((select private.is_institute_member(institute_id)));

create policy memberships_select_self_or_staff_admin on public.institute_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_institute_permission(institute_id, 'staff.read'))
  );

create policy roles_select_global_or_member on public.roles
  for select to authenticated
  using (
    institute_id is null
    or (select private.is_institute_member(institute_id))
  );

create policy permissions_select_authenticated on public.permissions
  for select to authenticated using (true);

create policy role_permissions_select_member on public.role_permissions
  for select to authenticated
  using (
    exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and (r.institute_id is null
          or (select private.is_institute_member(r.institute_id)))
    )
  );

create policy member_roles_select_self_or_staff_admin on public.member_roles
  for select to authenticated
  using (
    exists (
      select 1 from public.institute_members im
      where im.id = member_roles.member_id
        and im.institute_id = member_roles.institute_id
        and (
          im.user_id = (select auth.uid())
          or (select private.has_institute_permission(member_roles.institute_id, 'staff.read'))
        )
    )
  );

create policy audit_logs_select_admin_permission on public.audit_logs
  for select to authenticated
  using (
    institute_id is not null
    and (select private.has_institute_permission(institute_id, 'institute.read'))
  );

-- Deliberately no authenticated INSERT/UPDATE/DELETE policies on institute
-- provisioning, memberships, role assignment, audit logs, or platform_admins.
-- Those operations must be implemented through validated server-side routes.
