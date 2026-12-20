-- Custom authentication data model.
-- Authentication tokens are issued and verified by the custom-auth server function.
-- The browser must not write to app_users, roles, enrollments, or audit_logs directly.

create extension if not exists pgcrypto;

create type public.user_role as enum ('student', 'admin');
create type public.approval_status as enum ('pending', 'approved', 'rejected');
create type public.enrollment_status as enum ('active', 'completed', 'revoked');

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  password_hash text not null,
  role public.user_role not null default 'student',
  approval_status public.approval_status not null default 'pending',
  approved_at timestamptz,
  approved_by uuid references public.app_users(id) on delete set null,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint app_users_email_lowercase check (email = lower(email)),
  constraint app_users_name_length check (char_length(trim(full_name)) >= 2)
);

create unique index app_users_email_unique on public.app_users (lower(email));
create index app_users_approval_status_idx on public.app_users (approval_status, created_at desc);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  level text,
  duration text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_number integer not null,
  title text not null,
  description text,
  duration text,
  created_at timestamptz not null default now(),
  unique (course_id, module_number)
);

create table public.course_topics (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  topic_number integer not null,
  title text not null,
  duration text,
  summary text,
  key_takeaways jsonb not null default '[]'::jsonb,
  hands_on_lab text,
  video_url text,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (module_id, topic_number)
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status public.enrollment_status not null default 'active',
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  topic_id uuid not null references public.course_topics(id) on delete cascade,
  completed_at timestamptz,
  last_viewed_at timestamptz not null default now(),
  unique (enrollment_id, topic_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.app_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger app_users_set_updated_at before update on public.app_users
for each row execute function public.set_updated_at();
create trigger courses_set_updated_at before update on public.courses
for each row execute function public.set_updated_at();

-- Public catalog only. All learner/admin writes must go through the server function.
alter table public.app_users enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.audit_logs enable row level security;

alter table public.courses enable row level security;
create policy published_courses_are_readable on public.courses
  for select using (is_published = true);

alter table public.course_modules enable row level security;
create policy published_modules_are_readable on public.course_modules
  for select using (exists (
    select 1 from public.courses c
    where c.id = course_modules.course_id and c.is_published = true
  ));

alter table public.course_topics enable row level security;
create policy published_topics_are_readable on public.course_topics
  for select using (exists (
    select 1 from public.course_modules m
    join public.courses c on c.id = m.course_id
    where m.id = course_topics.module_id and c.is_published = true
  ));
