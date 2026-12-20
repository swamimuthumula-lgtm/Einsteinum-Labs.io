-- Additive migration: student assignment submissions + private Storage bucket.
-- Aligned with live public.users(id) and TEXT catalog IDs (courses/course_modules/course_topics).

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  course_id text not null references public.courses(id) on delete cascade,
  module_id text references public.course_modules(id) on delete set null,
  topic_id text references public.course_topics(id) on delete set null,
  notes text,
  file_name text not null,
  file_size bigint not null,
  file_type text not null,
  storage_path text not null,
  status text not null default 'submitted' check (status in ('submitted', 'reviewed', 'needs_revision')),
  feedback text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists submissions_user_created_idx on public.submissions (user_id, created_at desc);
create index if not exists submissions_status_created_idx on public.submissions (status, created_at desc);

-- All reads/writes go through the custom-auth Edge Function service role.
alter table public.submissions enable row level security;

-- Private storage bucket for student-uploaded deliverables (10 MB limit).
insert into storage.buckets (id, name, public, file_size_limit)
values ('student-submissions', 'student-submissions', false, 10485760)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760;
