-- Dell Agnelo | CRM + Prospector
-- Execute no SQL Editor do projeto Supabase. Todas as tabelas são privadas por proprietário.
create extension if not exists pgcrypto;

create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company_name text not null,
  cnpj text,
  city text,
  state char(2),
  segment text,
  website text,
  phone text,
  source text not null default 'manual',
  digital_score integer check (digital_score between 0 and 100),
  priority text not null default 'media' check (priority in ('alta','media','baixa')),
  stage text not null default 'novo' check (stage in ('novo','contato_iniciado','diagnostico_agendado','em_analise','proposta_enviada','negociacao','convertido','perdido')),
  next_action text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists crm_leads_owner_cnpj_uidx
  on public.crm_leads(owner_id, cnpj) where cnpj is not null and cnpj <> '';
create index if not exists crm_leads_owner_created_idx
  on public.crm_leads(owner_id, created_at desc);
create index if not exists crm_leads_owner_stage_idx
  on public.crm_leads(owner_id, stage);

create table if not exists public.prospecting_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  niche text not null,
  city text,
  state char(2),
  provider text,
  status text not null default 'queued' check (status in ('queued','running','completed','failed','cancelled')),
  results_count integer not null default 0 check (results_count >= 0),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists prospecting_runs_owner_created_idx
  on public.prospecting_runs(owner_id, created_at desc);

alter table public.crm_leads enable row level security;
alter table public.prospecting_runs enable row level security;

drop policy if exists "owner reads own leads" on public.crm_leads;
create policy "owner reads own leads" on public.crm_leads
  for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "owner inserts own leads" on public.crm_leads;
create policy "owner inserts own leads" on public.crm_leads
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "owner updates own leads" on public.crm_leads;
create policy "owner updates own leads" on public.crm_leads
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
drop policy if exists "owner deletes own leads" on public.crm_leads;
create policy "owner deletes own leads" on public.crm_leads
  for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "owner reads own runs" on public.prospecting_runs;
create policy "owner reads own runs" on public.prospecting_runs
  for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "owner inserts own runs" on public.prospecting_runs;
create policy "owner inserts own runs" on public.prospecting_runs
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "owner updates own runs" on public.prospecting_runs;
create policy "owner updates own runs" on public.prospecting_runs
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

grant select, insert, update, delete on public.crm_leads to authenticated;
grant select, insert, update on public.prospecting_runs to authenticated;
revoke all on public.crm_leads from anon;
revoke all on public.prospecting_runs from anon;

-- Não habilite cadastro público de usuários. Crie a conta proprietária no painel Auth.
