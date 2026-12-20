-- Additive migration: allow 'in_review' status on public.submissions.
alter table public.submissions
  drop constraint if exists submissions_status_check;

alter table public.submissions
  add constraint submissions_status_check
  check (status in ('submitted', 'in_review', 'needs_revision', 'reviewed'));
