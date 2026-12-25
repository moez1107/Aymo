-- AYMO DIGITAL — Admin Dual-2FA, Trusted Devices & 3-Day Re-Authentication
-- Run once in Supabase SQL Editor. Completely idempotent.

create table if not exists public.admin_security_config (
  user_id uuid primary key,
  email text not null default '',
  totp_secret_enc text,
  pending_totp_secret_enc text,
  totp_enabled boolean not null default false,
  last_totp_step bigint,
  enrolled_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_trusted_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  device_hash text not null,
  ip_hash text not null,
  ip_preview text not null default '',
  device_label text not null default 'Unknown device',
  user_agent_short text not null default '',
  verified_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_admin_trusted_device_ip
  on public.admin_trusted_devices (user_id, device_hash, ip_hash);

create index if not exists idx_admin_trusted_devices_user
  on public.admin_trusted_devices (user_id, expires_at desc);

create table if not exists public.admin_otp_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  purpose text not null,
  code_hash text not null,
  ip_hash text not null default '',
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_otp_user_created
  on public.admin_otp_challenges (user_id, created_at desc);

create table if not exists public.admin_security_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  event_type text not null,
  status text not null,
  ip_preview text not null default '',
  device_label text not null default '',
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_security_logs_created
  on public.admin_security_logs (created_at desc);

-- Strict admin-only Row Level Security (server uses service_role)
alter table public.admin_security_config enable row level security;
alter table public.admin_trusted_devices enable row level security;
alter table public.admin_otp_challenges enable row level security;
alter table public.admin_security_logs enable row level security;

drop policy if exists "admin_security_config_admin_only" on public.admin_security_config;
create policy "admin_security_config_admin_only"
  on public.admin_security_config
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') and user_id = auth.uid())
  with check (public.has_role(auth.uid(), 'admin') and user_id = auth.uid());

drop policy if exists "admin_trusted_devices_admin_only" on public.admin_trusted_devices;
create policy "admin_trusted_devices_admin_only"
  on public.admin_trusted_devices
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') and user_id = auth.uid())
  with check (public.has_role(auth.uid(), 'admin') and user_id = auth.uid());

drop policy if exists "admin_otp_challenges_no_client_access" on public.admin_otp_challenges;
create policy "admin_otp_challenges_no_client_access"
  on public.admin_otp_challenges
  for all
  to authenticated
  using (false)
  with check (false);

drop policy if exists "admin_security_logs_admin_read" on public.admin_security_logs;
create policy "admin_security_logs_admin_read"
  on public.admin_security_logs
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin') and user_id = auth.uid());

-- Quick verification query
select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('admin_security_config', 'admin_trusted_devices', 'admin_otp_challenges', 'admin_security_logs')) as security_tables_created;
