create index if not exists enrollments_user_status_idx on public.enrollments (user_id, status);
create index if not exists lesson_progress_enrollment_idx on public.lesson_progress (enrollment_id, completed_at);
