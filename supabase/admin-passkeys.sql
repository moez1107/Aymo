-- AYMO DIGITAL — Admin Passkeys (WebAuthn: Face ID / Touch ID / Fingerprint / Device Lock / PIN)
-- Run ONCE in Supabase SQL Editor. Completely idempotent.

create table if not exists public.admin_passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  device_label text not null default 'Passkey Device',
  device_type text not null default 'singleDevice',
  backed_up boolean not null default false,
  transports jsonb not null default '[]'::jsonb,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_passkeys_user
  on public.admin_passkeys (user_id, created_at desc);

create table if not exists public.admin_passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  challenge text not null,
  purpose text not null check (purpose in ('register', 'login', 'step_up')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_passkey_challenges_user
  on public.admin_passkey_challenges (user_id, created_at desc);

alter table public.admin_passkeys enable row level security;
alter table public.admin_passkey_challenges enable row level security;

drop policy if exists "admin_passkeys_admin_only" on public.admin_passkeys;
create policy "admin_passkeys_admin_only"
  on public.admin_passkeys
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') and user_id = auth.uid())
  with check (public.has_role(auth.uid(), 'admin') and user_id = auth.uid());

drop policy if exists "admin_passkey_challenges_no_client_access" on public.admin_passkey_challenges;
create policy "admin_passkey_challenges_no_client_access"
  on public.admin_passkey_challenges
  for all
  to authenticated
  using (false)
  with check (false);

grant all on public.admin_passkeys, public.admin_passkey_challenges to service_role;
grant select, delete on public.admin_passkeys to authenticated;

notify pgrst, 'reload schema';

select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('admin_passkeys', 'admin_passkey_challenges')) as passkey_tables_created;
