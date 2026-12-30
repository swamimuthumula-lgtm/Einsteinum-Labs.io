-- Password reset tokens & secure pgcrypto password reset RPC for custom-auth.
create table if not exists public.password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_reset_tokens_user_id
  on public.password_reset_tokens(user_id, created_at desc);

alter table public.password_reset_tokens enable row level security;

create or replace function public.reset_custom_password(
  input_user_id uuid,
  input_new_password text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if input_new_password is null or length(input_new_password) < 8 then
    raise exception 'Password must be at least 8 characters long.';
  end if;

  update public.users
  set password_hash = crypt(input_new_password, gen_salt('bf', 10)),
      updated_at = now()
  where id = input_user_id;

  if not found then
    return false;
  end if;

  -- Revoke existing sessions so old tokens cannot remain active after a reset.
  delete from public.user_sessions where user_id = input_user_id;
  return true;
end;
$$;
