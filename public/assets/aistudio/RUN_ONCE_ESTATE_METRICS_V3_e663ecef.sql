-- Estate Metrics V3 — Residential + Excel Inventory + Client CRM
-- Run once in Supabase SQL Editor. Safe to re-run.

-- 1) Residential fields
alter table public.projects
  add column if not exists project_sector text not null default 'commercial',
  add column if not exists residential_psm numeric;

alter table public.units
  add column if not exists bedrooms integer,
  add column if not exists bathrooms integer,
  add column if not exists land_area_sqm numeric,
  add column if not exists garden_area_sqm numeric,
  add column if not exists finishing text,
  add column if not exists delivery_date date,
  add column if not exists club_fees numeric not null default 0,
  add column if not exists unit_category text;

alter table public.client_searches
  add column if not exists min_bedrooms integer,
  add column if not exists min_area_sqm numeric,
  add column if not exists delivery_by date;

-- 2) New permissions
insert into public.permissions(key,label) values
 ('units.import','مخزون الوحدات — استيراد Excel'),
 ('units.price_edit','مخزون الوحدات — تعديل الأسعار وأنظمة السداد'),
 ('units.status_edit','مخزون الوحدات — تغيير حالة الوحدة'),
 ('clients.view_own','العملاء — مشاهدة العملاء المسندين لي'),
 ('clients.view_all','العملاء — مشاهدة كل العملاء'),
 ('clients.create','العملاء — إضافة عميل'),
 ('clients.edit','العملاء — تعديل بيانات العميل'),
 ('clients.delete','العملاء — حذف عميل'),
 ('clients.assign','العملاء — تغيير السيلز المسؤول'),
 ('clients.export','العملاء — تصدير البيانات'),
 ('clients.phone','العملاء — مشاهدة رقم الهاتف')
on conflict(key) do update set label=excluded.label;

-- 3) Inventory permissions: import can add/update inventory too
alter table public.units enable row level security;
drop policy if exists units_insert on public.units;
create policy units_insert on public.units for insert to authenticated
with check(public.has_permission('units.manage') or public.has_permission('units.import'));
drop policy if exists units_update on public.units;
create policy units_update on public.units for update to authenticated
using(public.has_permission('units.manage') or public.has_permission('units.import') or public.has_permission('units.price_edit') or public.has_permission('units.status_edit'))
with check(public.has_permission('units.manage') or public.has_permission('units.import') or public.has_permission('units.price_edit') or public.has_permission('units.status_edit'));

-- 4) Client CRM
create table if not exists public.clients(
 id uuid primary key default gen_random_uuid(),
 full_name text not null,
 phone text,
 source text,
 status text not null default 'New Lead',
 interest_sector text not null default 'Residential',
 unit_type text,
 budget numeric,
 available_down_payment numeric,
 max_monthly_installment numeric,
 preferred_area text,
 min_bedrooms integer,
 min_area_sqm numeric,
 interested_project text,
 last_follow_up date,
 next_follow_up date,
 notes text,
 assigned_to uuid references public.profiles(id) on delete set null,
 created_by uuid references public.profiles(id) on delete set null,
 updated_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists clients_assigned_to_idx on public.clients(assigned_to);
create index if not exists clients_next_follow_up_idx on public.clients(next_follow_up);
alter table public.clients enable row level security;

drop policy if exists clients_read on public.clients;
create policy clients_read on public.clients for select to authenticated
using(public.has_permission('clients.view_all') or (public.has_permission('clients.view_own') and assigned_to=auth.uid()));

drop policy if exists clients_insert on public.clients;
create policy clients_insert on public.clients for insert to authenticated
with check(public.has_permission('clients.create') and (assigned_to=auth.uid() or public.has_permission('clients.assign')));

drop policy if exists clients_update on public.clients;
create policy clients_update on public.clients for update to authenticated
using(public.has_permission('clients.edit') and (public.has_permission('clients.view_all') or assigned_to=auth.uid()))
with check(public.has_permission('clients.edit') and (assigned_to=auth.uid() or public.has_permission('clients.assign')));

drop policy if exists clients_delete on public.clients;
create policy clients_delete on public.clients for delete to authenticated
using(public.has_permission('clients.delete') and (public.has_permission('clients.view_all') or assigned_to=auth.uid()));

grant select,insert,update,delete on public.clients to authenticated;

-- Owner permissions
insert into public.user_permissions(user_id,permission_key,allowed)
select '33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid, key, true
from public.permissions
where key in ('units.import','units.price_edit','units.status_edit','clients.view_own','clients.view_all','clients.create','clients.edit','clients.delete','clients.assign','clients.export','clients.phone')
on conflict(user_id,permission_key) do update set allowed=true;

notify pgrst, 'reload schema';
