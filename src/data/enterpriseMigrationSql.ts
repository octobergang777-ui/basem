export const ENTERPRISE_MIGRATION_SQL = `-- BS Trade Complete Company Operating System — FULL FRESH & UPGRADE SQL
-- Safe for BOTH a brand-new empty Supabase DB AND an existing DB
-- Run once in Supabase SQL Editor: https://supabase.com/dashboard

create extension if not exists pgcrypto;

-- 1) Profiles & Organizational Hierarchy
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  is_admin boolean not null default false,
  active boolean not null default true,
  job_title text,
  permissions text[] not null default '{}',
  department text default 'sales',
  job_grade text default 'specialist',
  manager_id uuid,
  employee_code text,
  phone text,
  hire_date date,
  base_salary numeric,
  national_id text,
  employment_status text default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists department text default 'sales',
  add column if not exists job_grade text default 'specialist',
  add column if not exists manager_id uuid,
  add column if not exists employee_code text,
  add column if not exists phone text,
  add column if not exists hire_date date,
  add column if not exists base_salary numeric,
  add column if not exists national_id text,
  add column if not exists employment_status text default 'active';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_manager_id_fkey'
  ) then
    alter table public.profiles
      add constraint profiles_manager_id_fkey
      foreign key (manager_id) references public.profiles(id) on delete set null;
  end if;
end $$;

-- 2) Real Estate Catalog: Developers, Projects, Payment Plans, Units
create table if not exists public.developers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tier text default 'A',
  score numeric default 8,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  developer_id uuid references public.developers(id) on delete set null,
  name text not null,
  sector text default 'commercial',
  location text,
  delivery_date text,
  construction_pct numeric default 0,
  score_location numeric default 8,
  score_developer numeric default 8,
  has_compound boolean default false,
  compound_note text,
  strengths text[],
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.project_payment_plans (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  down_payment_pct numeric not null default 10,
  delivery_pct numeric default 0,
  maintenance_pct numeric default 8,
  discount_pct numeric default 0,
  years integer not null default 6,
  frequency text not null default 'quarterly',
  first_inst_after integer default 3,
  created_at timestamptz not null default now()
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  code text not null,
  type text not null default 'commercial',
  area_sqm numeric,
  total_price numeric not null default 0,
  price_per_sqm numeric,
  floor text,
  status text not null default 'available',
  down_payment_pct numeric default 10,
  delivery_pct numeric default 0,
  maintenance_pct numeric default 8,
  discount_pct numeric default 0,
  years integer default 6,
  frequency text default 'quarterly',
  plan_id uuid references public.project_payment_plans(id) on delete set null,
  first_inst_after integer default 3,
  delivery_date text,
  notes text,
  created_at timestamptz not null default now()
);

-- 3) Marketing Campaigns & Attribution
create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel text not null default 'Meta Ads',
  budget numeric not null default 0,
  leads_count integer not null default 0,
  start_date date,
  end_date date,
  status text not null default 'active',
  notes text,
  created_at timestamptz not null default now()
);

-- 4) Clients CRM, Followups, Suggested Units & Contracts
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  city text,
  kind text default 'commercial',
  activity text,
  budget_max_monthly numeric,
  budget_down_payment numeric,
  budget_years integer,
  budget_note text,
  stage text not null default 'new',
  visibility text default 'private',
  owner_id uuid references public.profiles(id) on delete set null,
  next_followup_at timestamptz,
  source text,
  lost_reason text,
  campaign_id uuid references public.marketing_campaigns(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients
  add column if not exists source text,
  add column if not exists lost_reason text,
  add column if not exists campaign_id uuid references public.marketing_campaigns(id) on delete set null;

create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  kind text not null default 'call',
  due_at timestamptz not null,
  done_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.suggested_units (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  status text not null default 'suggested',
  score numeric,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  owner_id uuid references public.profiles(id) on delete set null,
  total_price numeric not null default 0,
  down_payment numeric default 0,
  commission_pct numeric,
  status text default 'active',
  legal_status text default 'draft',
  reservation_expires_at date,
  notes text,
  contract_date date default current_date,
  created_at timestamptz not null default now()
);

alter table public.contracts
  add column if not exists legal_status text default 'draft',
  add column if not exists reservation_expires_at date,
  add column if not exists notes text;

-- 5) Notifications, Audit Log & Branding Settings
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  user_name text,
  job_title text,
  action text not null,
  entity text,
  entity_id text,
  summary text,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value)
values ('brand_name', 'BS Trade'), ('brand_logo', '')
on conflict (key) do nothing;

-- 6) Sales Targets (KPIs)
create table if not exists public.sales_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  period_month text not null,
  target_amount numeric not null default 0,
  target_deals integer not null default 1,
  created_at timestamptz not null default now()
);

-- 7) HR Attendance, Leaves & Monthly Payroll
create table if not exists public.hr_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_date date not null default current_date,
  check_in text,
  check_out text,
  status text not null default 'present',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.hr_leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  leave_type text not null default 'annual',
  start_date date not null,
  end_date date not null,
  days_count integer not null default 1,
  reason text,
  status text not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.hr_payroll (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  period_month text not null,
  base_salary numeric not null default 0,
  commissions_total numeric not null default 0,
  attendance_bonus numeric not null default 0,
  deductions numeric not null default 0,
  net_salary numeric not null default 0,
  status text not null default 'draft',
  paid_at date,
  notes text,
  created_at timestamptz not null default now()
);

-- 8) Accounting: Installments, Commissions, Treasury & Checks
create table if not exists public.accounting_installments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid references public.contracts(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  label text not null,
  due_date date not null,
  amount numeric not null default 0,
  paid_amount numeric not null default 0,
  paid_at date,
  status text not null default 'pending',
  receipt_no text,
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_commissions (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid references public.contracts(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_label text not null default 'Sales Rep',
  deal_value numeric not null default 0,
  rate_pct numeric not null default 1.5,
  amount numeric not null default 0,
  status text not null default 'pending',
  paid_at date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_transactions (
  id uuid primary key default gen_random_uuid(),
  tx_type text not null default 'income',
  category text not null,
  amount numeric not null default 0,
  tx_date date not null default current_date,
  reference_no text,
  client_id uuid references public.clients(id) on delete set null,
  contract_id uuid references public.contracts(id) on delete set null,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.accounting_checks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  contract_id uuid references public.contracts(id) on delete set null,
  check_no text not null,
  bank_name text not null,
  amount numeric not null default 0,
  due_date date not null,
  direction text not null default 'incoming',
  status text not null default 'in_safe',
  notes text,
  created_at timestamptz not null default now()
);

-- 9) Legal & Document Vault
create table if not exists public.legal_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  contract_id uuid references public.contracts(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  doc_type text not null default 'contract',
  title text not null,
  file_url text,
  status text not null default 'pending',
  expiry_date date,
  notes text,
  uploaded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 10) Hierarchical Row-Level Security (RLS) Functions
create or replace function public.bs_has_perm(p_key text)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles pr
    where pr.id = auth.uid()
      and pr.active = true
      and (
        pr.is_admin = true
        or pr.job_grade = 'ceo'
        or (pr.job_grade = 'sector_director' and coalesce(pr.department, 'sales') = 'sales')
        or p_key = any(coalesce(pr.permissions, '{}'))
      )
  );
$$;

create or replace function public.bs_is_in_team(target_uid uuid)
returns boolean
language sql
stable
security definer
as $$
  with recursive tree as (
    select id from public.profiles where id = auth.uid()
    union all
    select p.id from public.profiles p
    join tree t on p.manager_id = t.id
  )
  select exists (select 1 from tree where id = target_uid);
$$;

-- 11) RLS Policies Across All Tables
alter table public.profiles enable row level security;
drop policy if exists profiles_all on public.profiles;
create policy profiles_all on public.profiles for all to authenticated using (true) with check (true);

alter table public.settings enable row level security;
drop policy if exists settings_read_all on public.settings;
create policy settings_read_all on public.settings for select to anon, authenticated using (true);
drop policy if exists settings_write_auth on public.settings;
create policy settings_write_auth on public.settings for all to authenticated using (true) with check (true);

alter table public.clients enable row level security;
drop policy if exists clients_hier_select on public.clients;
create policy clients_hier_select on public.clients
  for select to authenticated
  using (
    public.bs_has_perm('clients.read_all')
    or owner_id = auth.uid()
    or visibility = 'shared'
    or (public.bs_has_perm('clients.read_team') and public.bs_is_in_team(owner_id))
  );

drop policy if exists clients_hier_write on public.clients;
create policy clients_hier_write on public.clients
  for all to authenticated
  using (
    public.bs_has_perm('clients.read_all')
    or owner_id = auth.uid()
    or (public.bs_has_perm('clients.read_team') and public.bs_is_in_team(owner_id))
  )
  with check (auth.uid() is not null);

alter table public.developers enable row level security;
drop policy if exists dev_all on public.developers;
create policy dev_all on public.developers for all to authenticated using (true) with check (true);

alter table public.projects enable row level security;
drop policy if exists proj_all on public.projects;
create policy proj_all on public.projects for all to authenticated using (true) with check (true);

alter table public.project_payment_plans enable row level security;
drop policy if exists plans_all on public.project_payment_plans;
create policy plans_all on public.project_payment_plans for all to authenticated using (true) with check (true);

alter table public.units enable row level security;
drop policy if exists units_all on public.units;
create policy units_all on public.units for all to authenticated using (true) with check (true);

alter table public.followups enable row level security;
drop policy if exists followups_all on public.followups;
create policy followups_all on public.followups for all to authenticated using (true) with check (true);

alter table public.suggested_units enable row level security;
drop policy if exists sug_all on public.suggested_units;
create policy sug_all on public.suggested_units for all to authenticated using (true) with check (true);

alter table public.contracts enable row level security;
drop policy if exists contracts_all on public.contracts;
create policy contracts_all on public.contracts for all to authenticated using (true) with check (true);

alter table public.notifications enable row level security;
drop policy if exists notif_all on public.notifications;
create policy notif_all on public.notifications for all to authenticated using (true) with check (true);

alter table public.audit_log enable row level security;
drop policy if exists audit_all on public.audit_log;
create policy audit_all on public.audit_log for all to authenticated using (true) with check (true);

alter table public.marketing_campaigns enable row level security;
drop policy if exists mkt_all on public.marketing_campaigns;
create policy mkt_all on public.marketing_campaigns for all to authenticated using (true) with check (true);

alter table public.sales_targets enable row level security;
drop policy if exists targets_all on public.sales_targets;
create policy targets_all on public.sales_targets for all to authenticated using (true) with check (true);

alter table public.hr_attendance enable row level security;
drop policy if exists hr_att_all on public.hr_attendance;
create policy hr_att_all on public.hr_attendance for all to authenticated using (true) with check (true);

alter table public.hr_leave_requests enable row level security;
drop policy if exists hr_leave_all on public.hr_leave_requests;
create policy hr_leave_all on public.hr_leave_requests for all to authenticated using (true) with check (true);

alter table public.hr_payroll enable row level security;
drop policy if exists hr_payroll_all on public.hr_payroll;
create policy hr_payroll_all on public.hr_payroll for all to authenticated using (true) with check (true);

alter table public.accounting_installments enable row level security;
drop policy if exists acc_inst_all on public.accounting_installments;
create policy acc_inst_all on public.accounting_installments for all to authenticated using (true) with check (true);

alter table public.accounting_commissions enable row level security;
drop policy if exists acc_comm_all on public.accounting_commissions;
create policy acc_comm_all on public.accounting_commissions for all to authenticated using (true) with check (true);

alter table public.accounting_transactions enable row level security;
drop policy if exists acc_tx_all on public.accounting_transactions;
create policy acc_tx_all on public.accounting_transactions for all to authenticated using (true) with check (true);

alter table public.accounting_checks enable row level security;
drop policy if exists acc_chk_all on public.accounting_checks;
create policy acc_chk_all on public.accounting_checks for all to authenticated using (true) with check (true);

alter table public.legal_documents enable row level security;
drop policy if exists legal_doc_all on public.legal_documents;
create policy legal_doc_all on public.legal_documents for all to authenticated using (true) with check (true);

-- 12) Force Supabase PostgREST API to reload schema cache immediately
NOTIFY pgrst, 'reload schema';
`;
