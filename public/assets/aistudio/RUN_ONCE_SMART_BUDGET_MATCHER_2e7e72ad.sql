-- Smart Budget Matcher + Units Inventory V1
-- Run once in Supabase SQL Editor.

insert into public.permissions(key,label) values
 ('units.view','مخزون الوحدات — عرض'),
 ('units.manage','مخزون الوحدات — إضافة وتعديل وحذف'),
 ('matcher.use','Smart Budget Matcher — استخدام')
on conflict(key) do update set label=excluded.label;

create table if not exists public.units(
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 unit_code text not null,
 unit_type text not null default 'تجاري',
 area_sqm numeric,
 total_price numeric not null check(total_price >= 0),
 down_payment_pct numeric not null default 0 check(down_payment_pct between 0 and 100),
 installment_years numeric not null default 0 check(installment_years >= 0),
 installment_frequency text not null default 'monthly' check(installment_frequency in ('monthly','quarterly','semiannual','annual')),
 installment_amount numeric check(installment_amount is null or installment_amount >= 0),
 delivery_payment_pct numeric not null default 0 check(delivery_payment_pct between 0 and 100),
 maintenance_pct numeric not null default 0 check(maintenance_pct between 0 and 100),
 floor text,
 status text not null default 'Available',
 notes text,
 created_by uuid references public.profiles(id),
 updated_by uuid references public.profiles(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(project_id,unit_code)
);

alter table public.units enable row level security;
drop policy if exists units_read on public.units;
create policy units_read on public.units for select to authenticated using(public.has_permission('units.view') or public.has_permission('matcher.use'));
drop policy if exists units_insert on public.units;
create policy units_insert on public.units for insert to authenticated with check(public.has_permission('units.manage'));
drop policy if exists units_update on public.units;
create policy units_update on public.units for update to authenticated using(public.has_permission('units.manage')) with check(public.has_permission('units.manage'));
drop policy if exists units_delete on public.units;
create policy units_delete on public.units for delete to authenticated using(public.has_permission('units.manage'));
grant select,insert,update,delete on public.units to authenticated;

-- Give the system owner explicit rows too (owner remains unrestricted by is_system_owner()).
insert into public.user_permissions(user_id,permission_key,allowed) values
 ('33786d9e-c561-418f-b8ef-a4976868e2f0','units.view',true),
 ('33786d9e-c561-418f-b8ef-a4976868e2f0','units.manage',true),
 ('33786d9e-c561-418f-b8ef-a4976868e2f0','matcher.use',true)
on conflict(user_id,permission_key) do update set allowed=true;

notify pgrst, 'reload schema';
