-- Additive migration aligned with the LIVE Supabase schema:
--   * Users live in public.users + public.user_sessions (via create_custom_user / verify_custom_password RPCs)
--   * Catalog tables (courses, course_modules, course_topics) use TEXT primary keys
-- Safe to run on the existing project with IF NOT EXISTS.

create extension if not exists pgcrypto;

-- Optional media/content/resource columns for CurriculumVideo.
alter table public.course_topics
  add column if not exists video_url text,
  add column if not exists poster_url text,
  add column if not exists resources jsonb not null default '[]'::jsonb,
  add column if not exists content jsonb not null default '{}'::jsonb;

-- Example: attach downloadable class files to a topic:
-- update public.course_topics
-- set resources = '[
--   {"title": "SQL Window Functions Slides", "type": "PDF", "size": "2.4 MB", "url": "https://..."},
--   {"title": "Practice Queries", "type": "SQL", "size": "18 KB", "url": "https://..."}
-- ]'::jsonb
-- where id = 'sf-t1-1';

-- Enrollment table linked to public.users(id) and public.courses(id) [text].
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed', 'revoked')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, course_id)
);

-- Per-topic completion tracking linked to enrollments and text topic IDs.
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  topic_id text not null references public.course_topics(id) on delete cascade,
  completed_at timestamptz,
  last_viewed_at timestamptz not null default now(),
  unique (enrollment_id, topic_id)
);

-- Admin audit log linked to public.users(id).
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists enrollments_user_status_idx on public.enrollments (user_id, status);
create index if not exists lesson_progress_enrollment_idx on public.lesson_progress (enrollment_id, completed_at);

-- Lock down private tables (only Edge Function service role accesses them).
alter table public.users enable row level security;
alter table public.user_sessions enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.audit_logs enable row level security;

-- Public catalog read policies.
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.course_topics enable row level security;

drop policy if exists courses_are_readable on public.courses;
create policy courses_are_readable on public.courses for select using (true);

drop policy if exists modules_are_readable on public.course_modules;
create policy modules_are_readable on public.course_modules for select using (true);

drop policy if exists topics_are_readable on public.course_topics;
create policy topics_are_readable on public.course_topics for select using (true);
