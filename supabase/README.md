# Supabase backend contract

This project uses a custom auth schema stored in Supabase:

- `public.users` — user records (`id`, `full_name`, `email`, `role`, `approval_status`, `created_at`)
- `public.user_sessions` — hashed opaque session tokens (`user_id`, `token_hash`, `expires_at`, 7-day TTL)
- RPCs: `create_custom_user(input_name, input_email, input_password)` and `verify_custom_password(input_email, input_password)`
- Catalog tables use **text primary keys**: `courses` (`course-da`, `course-ds`, `course-sf`), `course_modules` (`sf-m1`, …), and `course_topics` (`sf-t1-1`, …)

## Setup steps

1. Run `supabase/migrations/003_align_live_schema.sql` in the Supabase SQL Editor to create `enrollments`, `lesson_progress`, and `audit_logs` linked to `public.users(id)` and text catalog IDs, and enforce RLS.
2. Run `supabase/seed_courses.sql` in the Supabase SQL Editor to seed all 3 courses, 24 modules, and 105 topics idempotently.
3. Deploy `supabase/functions/custom-auth/index.ts` (via Supabase Dashboard → Edge Functions → `custom-auth` → Deploy, or `supabase functions deploy custom-auth`).

## Supported `custom-auth` actions

- `signup`: validates full name, email, 8+ char password; calls `create_custom_user`; returns `pending: true` (no session token issued).
- `login`: calls `verify_custom_password`; rejects `pending`/`rejected` accounts (`403`); creates a SHA-256-hashed session in `user_sessions`.
- `logout`: deletes the current session from `user_sessions`.
- `me`: validates session token and returns the current user.
- `admin.listPending` / `admin.listUsers`: admin-only learner lists.
- `admin.updateApproval`: admin-only approve/reject (revokes sessions on reject).
- `admin.enrollUser`: admin-only enrollment for approved learners.
- `admin.approveAndEnroll`: admin-only atomic validate → enroll → approve (rolls back enrollment on failure).
- `student.listEnrollments` / `student.listProgress` / `student.updateProgress`: approved learner course access and topic completion tracking.
