-- Dell Agnelo | Prospector: PostgreSQL + RLS foundation
-- Apply in Supabase SQL Editor or via Supabase CLI migrations.
create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cnpj text,
  legal_name text not null,
  trade_name text,
  main_activity text,
  segment text,
  city text,
  state char(2),
  website text,
  digital_presence_score smallint check (digital_presence_score between 0 and 100),
  score_version text,
  source_summary jsonb not null default '{}'::jsonb,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_cnpj_format check (cnpj is null or cnpj ~ '^[0-9]{14}$')
);
create unique index if not exists companies_owner_cnpj_uq
  on public.companies(owner_id, cnpj) where cnpj is not null;
create index if not exists companies_owner_created_idx on public.companies(owner_id, created_at desc);
create index if not exists companies_owner_name_idx on public.companies(owner_id, legal_name);

create table if not exists public.discovery_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  niche text not null,
  city text not null,
  state char(2) not null,
  parameters jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','running','completed','failed','cancelled')),
  provider text,
  results_count integer not null default 0 check (results_count >= 0),
  error_message text,
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index if not exists discovery_runs_owner_requested_idx
  on public.discovery_runs(owner_id, requested_at desc);

create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete restrict,
  stage text not null default 'Novo'
    check (stage in ('Novo','Contato iniciado','Diagnóstico agendado','Em análise','Proposta enviada','Negociação','Convertido','Perdido')),
  priority text not null default 'Média' check (priority in ('Alta','Média','Baixa')),
  owner_name text,
  next_action text,
  next_action_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, company_id)
);
create index if not exists crm_leads_owner_stage_idx on public.crm_leads(owner_id, stage);

create table if not exists public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  source_type text not null,
  source_name text,
  source_url text,
  query_text text,
  collected_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists lead_sources_company_idx on public.lead_sources(owner_id, company_id, collected_at desc);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  actor_id uuid default auth.uid() references auth.users(id) on delete set null,
  action text not null,
  table_name text not null,
  record_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_owner_created_idx on public.audit_logs(owner_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at before update on public.companies
for each row execute function public.set_updated_at();
drop trigger if exists crm_leads_set_updated_at on public.crm_leads;
create trigger crm_leads_set_updated_at before update on public.crm_leads
for each row execute function public.set_updated_at();

alter table public.companies enable row level security;
alter table public.discovery_runs enable row level security;
alter table public.crm_leads enable row level security;
alter table public.lead_sources enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "companies_owner_all" on public.companies;
create policy "companies_owner_all" on public.companies for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "discovery_runs_owner_all" on public.discovery_runs;
create policy "discovery_runs_owner_all" on public.discovery_runs for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "crm_leads_owner_all" on public.crm_leads;
create policy "crm_leads_owner_all" on public.crm_leads for all to authenticated
using (owner_id = (select auth.uid())) with check (
  owner_id = (select auth.uid()) and exists (
    select 1 from public.companies c
    where c.id = company_id and c.owner_id = (select auth.uid())
  )
);
drop policy if exists "lead_sources_owner_all" on public.lead_sources;
create policy "lead_sources_owner_all" on public.lead_sources for all to authenticated
using (owner_id = (select auth.uid())) with check (
  owner_id = (select auth.uid()) and exists (
    select 1 from public.companies c
    where c.id = company_id and c.owner_id = (select auth.uid())
  )
);
drop policy if exists "audit_logs_owner_read" on public.audit_logs;
create policy "audit_logs_owner_read" on public.audit_logs for select to authenticated
using (owner_id = (select auth.uid()));
drop policy if exists "audit_logs_owner_insert" on public.audit_logs;
create policy "audit_logs_owner_insert" on public.audit_logs for insert to authenticated
with check (owner_id = (select auth.uid()) and actor_id = (select auth.uid()));

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.companies to authenticated;
grant select, insert, update, delete on public.discovery_runs to authenticated;
grant select, insert, update, delete on public.crm_leads to authenticated;
grant select, insert, update, delete on public.lead_sources to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant usage, select on sequence public.audit_logs_id_seq to authenticated;
