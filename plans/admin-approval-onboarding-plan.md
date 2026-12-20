# Admin-approval onboarding plan

## Objective

Allow a user to submit registration details without requiring email verification before the record is stored. New users must receive a `pending` status and remain blocked from the learning portal until the admin approves them.

## Recommended access model

Keep these states separate:

- `email_confirmed`: whether Supabase has confirmed the email address.
- `approval_status`: `pending`, `approved`, or `rejected`.
- `role`: `student` or `admin`.

Email confirmation should not be treated as admin approval. A user can be stored as pending immediately after sign-up, but portal access should require `approval_status = 'approved'`.

## Database changes

1. Create a `profiles` table keyed by `auth.users.id`:

   - `id uuid primary key references auth.users(id)`
   - `full_name text`
   - `email text`
   - `approval_status text default 'pending'`
   - `approved_by uuid references auth.users(id)`
   - `approved_at timestamptz`
   - `created_at timestamptz`
   - `updated_at timestamptz`

2. Add a check constraint limiting `approval_status` to `pending`, `approved`, or `rejected`.
3. Enable RLS.
4. Allow users to read their own profile status.
5. Allow only admin users to approve or reject profiles. Authorization must use a protected role source such as `user_roles`, not editable user metadata.
6. Seed Sreekanth’s profile as `approved` with role `admin`.

## Sign-up flow

1. Keep the current full-name, email, and password form.
2. Call `supabase.auth.signUp()`.
3. Immediately create the matching `profiles` row with `approval_status = 'pending'`.
4. Show a confirmation screen:

   “Your account request has been received. An administrator will review your access.”

5. Do not redirect a pending user into the learning portal.

## Login flow

After authentication, load the user’s profile:

- `approved`: continue to the portal.
- `pending`: show an approval-pending screen and sign the user out or keep them in a restricted session.
- `rejected`: show a rejection/contact message and prevent portal access.
- Missing profile: create a pending profile or show a recoverable setup error.

## Admin workflow

Add an Admin workspace panel showing:

- Pending users.
- Full name, email, created date, and email-confirmation state.
- Approve and reject actions.
- Optional search and status filters.

On approval, update `approval_status`, `approved_by`, and `approved_at`. The UI should refresh the pending list after each action and show a success/error state.

## Email verification configuration

Do not use email verification as the approval mechanism. If Supabase email confirmation is disabled for development, keep admin approval enforced in the database and application. For production, email confirmation can remain enabled as an additional trust signal without replacing approval.

## Security requirements

- Never grant portal access based only on an email address.
- Never use editable `user_metadata` for authorization.
- Keep admin role authorization in `user_roles` or `app_metadata`.
- Keep RLS enabled on profiles and approval data.
- Do not expose service-role credentials in the frontend.
- Record who approved or rejected each user.

## Verification checklist

- New registration creates an Auth user and a `pending` profile.
- Pending users cannot open the learning portal.
- Admin can approve a pending user.
- Approved user can sign in and access the portal after refresh.
- Rejected user remains blocked.
- RLS prevents a student from approving another user.
- Build and authentication flow pass in production mode.
