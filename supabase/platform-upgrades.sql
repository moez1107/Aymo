-- AYMO DIGITAL — Platform Upgrades Migration
-- Adds:
--   1. integration_credentials (AES-256-GCM encrypted server-side API vault)
--   2. automation_logs         (Email + WhatsApp delivery history)
--   3. client_contracts        (Real DB-backed MSA / NDA / SOW e-signatures)
--   4. client_change_requests  (Client scope change requests)
-- Completely idempotent. Run once in Supabase SQL Editor.

create table if not exists public.integration_credentials (
  key text primary key,
  category text not null default 'messaging',
  label text not null,
  secret_enc text not null,
  masked_hint text not null default '',
  is_secret boolean not null default true,
  enabled boolean not null default true,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid,
  event_type text not null,
  channel text not null, -- 'email' | 'whatsapp'
  recipient text not null default '',
  status text not null,  -- 'sent' | 'failed' | 'skipped'
  subject text,
  error_message text,
  provider_message_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_automation_logs_created
  on public.automation_logs (created_at desc);

create table if not exists public.client_contracts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  contract_key text not null,
  title text not null,
  contract_type text not null default 'Agreement',
  summary text not null default '',
  status text not null default 'pending', -- 'pending' | 'signed'
  signer_name text,
  signature_hash text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_client_contracts_client_key
  on public.client_contracts (client_id, contract_key);

create table if not exists public.client_change_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null,
  project_id uuid,
  title text not null,
  description text not null,
  urgency text not null default 'normal', -- 'low' | 'normal' | 'high'
  status text not null default 'submitted', -- 'submitted' | 'quoted' | 'approved' | 'rejected'
  estimated_cost numeric(12,2),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_client_change_requests_client
  on public.client_change_requests (client_id, created_at desc);

-- Ensure tracking_pixels supports public read of enabled tags and admin write
alter table if exists public.tracking_pixels enable row level security;

-- Row Level Security
alter table public.integration_credentials enable row level security;
alter table public.automation_logs enable row level security;
alter table public.client_contracts enable row level security;
alter table public.client_change_requests enable row level security;

-- Strict: NEVER expose encrypted secrets directly to browser clients
drop policy if exists "integration_credentials_no_client_access" on public.integration_credentials;
create policy "integration_credentials_no_client_access"
  on public.integration_credentials
  for all
  to authenticated
  using (false)
  with check (false);

drop policy if exists "automation_logs_admin_read" on public.automation_logs;
create policy "automation_logs_admin_read"
  on public.automation_logs
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "client_contracts_admin_all" on public.client_contracts;
create policy "client_contracts_admin_all"
  on public.client_contracts
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "client_contracts_owner_select" on public.client_contracts;
create policy "client_contracts_owner_select"
  on public.client_contracts
  for select
  to authenticated
  using (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_contracts.client_id and pc.user_id = auth.uid()
    )
  );

drop policy if exists "client_contracts_owner_sign" on public.client_contracts;
create policy "client_contracts_owner_sign"
  on public.client_contracts
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_contracts.client_id and pc.user_id = auth.uid()
    )
  );

drop policy if exists "client_contracts_owner_update" on public.client_contracts;
create policy "client_contracts_owner_update"
  on public.client_contracts
  for update
  to authenticated
  using (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_contracts.client_id and pc.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_contracts.client_id and pc.user_id = auth.uid()
    )
  );

drop policy if exists "client_change_requests_admin_all" on public.client_change_requests;
create policy "client_change_requests_admin_all"
  on public.client_change_requests
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "client_change_requests_owner_rw" on public.client_change_requests;
create policy "client_change_requests_owner_rw"
  on public.client_change_requests
  for all
  to authenticated
  using (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_change_requests.client_id and pc.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.portal_clients pc
      where pc.id = client_change_requests.client_id and pc.user_id = auth.uid()
    )
  );

-- Quick verification
select
  (select count(*) from information_schema.tables where table_schema = 'public' and table_name in ('integration_credentials', 'automation_logs', 'client_contracts', 'client_change_requests')) as tables_ready;
