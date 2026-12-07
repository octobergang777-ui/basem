create extension if not exists pgcrypto;
do $$ begin create type public.app_role as enum ('super_admin','admin','sales_manager','sales','custom'); exception when duplicate_object then null; end $$;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,full_name text not null default '',role public.app_role not null default 'sales',active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.permissions(key text primary key,label text not null);
create table if not exists public.user_permissions(user_id uuid references public.profiles(id) on delete cascade,permission_key text references public.permissions(key) on delete cascade,allowed boolean not null default true,primary key(user_id,permission_key));
create table if not exists public.projects(id uuid primary key default gen_random_uuid(),is_reference boolean not null default false,project_name text not null default '',developer_name text not null default '',tier text default '',threat text default '',location text default '',axis_name text default '',land_area numeric,location_score numeric,administrative_psm numeric,commercial_ground_psm numeric,medical_psm numeric,min_ticket_size numeric,cash_discount_pct numeric,down_payment_pct numeric,installment_years numeric,finishing_type text default '',construction_progress_pct numeric,delivery_date text default '',operator text default '',signed_brands jsonb not null default '[]',strengths jsonb not null default '[]',weaknesses jsonb not null default '[]',counters jsonb not null default '[]',created_by uuid references public.profiles(id),updated_by uuid references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index if not exists one_reference_project on public.projects((is_reference)) where is_reference=true;
create table if not exists public.activity_log(id bigint generated always as identity primary key,user_id uuid references public.profiles(id),action text not null,entity_type text not null,entity_id text,details jsonb not null default '{}',created_at timestamptz not null default now());
insert into public.permissions(key,label) values ('dashboard.view','Dashboard'),('competitors.view','Competitors'),('compare.use','Quick Compare'),('roi.use','ROI Calculator'),('table.view','Full Data Table'),('projects.create','Create Projects'),('projects.edit','Edit Projects'),('projects.delete','Delete Projects'),('data.export','Export Data'),('users.manage','Manage Users'),('activity.view','Activity Log') on conflict do nothing;
-- ترحيل آمن: لو مستخدم قديم ليس لديه صفوف صلاحيات، نحفظ صلاحيات دوره الحالية كاختيارات فردية.
insert into public.user_permissions(user_id,permission_key,allowed)
select pr.id, pe.key,
case
 when pr.role='admin' then pe.key in ('dashboard.view','competitors.view','compare.use','roi.use','table.view','projects.create','projects.edit','projects.delete','data.export','activity.view')
 when pr.role='sales_manager' then pe.key in ('dashboard.view','competitors.view','compare.use','roi.use','table.view','projects.create','projects.edit','data.export')
 when pr.role='sales' then pe.key in ('dashboard.view','competitors.view','compare.use','roi.use','table.view')
 else false end
from public.profiles pr cross join public.permissions pe
where pr.role<>'super_admin' and not exists(select 1 from public.user_permissions up where up.user_id=pr.id)
on conflict (user_id,permission_key) do nothing;

-- الصلاحيات الفعلية الآن فردية بالكامل. الدور مجرد تصنيف/قالب عند الإنشاء.
-- Super Admin فقط يظل لديه كل الصلاحيات دائماً حتى لا يتم قفل النظام بالخطأ.
create or replace function public.has_permission(p text) returns boolean language sql stable security definer set search_path=public as $$
select exists(
 select 1 from public.profiles x
 where x.id=auth.uid() and x.active and (
   x.role='super_admin' or exists(
     select 1 from public.user_permissions u
     where u.user_id=x.id and u.permission_key=p and u.allowed=true
   )
 )
); $$;
alter table public.profiles enable row level security; alter table public.user_permissions enable row level security; alter table public.projects enable row level security; alter table public.activity_log enable row level security;
drop policy if exists profiles_read on public.profiles; create policy profiles_read on public.profiles for select to authenticated using(true);
drop policy if exists profiles_manage on public.profiles; create policy profiles_manage on public.profiles for update to authenticated using(public.has_permission('users.manage')) with check(public.has_permission('users.manage'));
drop policy if exists perms_read on public.user_permissions; create policy perms_read on public.user_permissions for select to authenticated using(user_id=auth.uid() or public.has_permission('users.manage'));
drop policy if exists perms_manage on public.user_permissions; create policy perms_manage on public.user_permissions for all to authenticated using(public.has_permission('users.manage')) with check(public.has_permission('users.manage'));
drop policy if exists projects_read on public.projects; create policy projects_read on public.projects for select to authenticated using(public.has_permission('dashboard.view') or public.has_permission('competitors.view'));
drop policy if exists projects_create on public.projects; create policy projects_create on public.projects for insert to authenticated with check(public.has_permission('projects.create'));
drop policy if exists projects_edit on public.projects; create policy projects_edit on public.projects for update to authenticated using(public.has_permission('projects.edit')) with check(public.has_permission('projects.edit'));
drop policy if exists projects_delete on public.projects; create policy projects_delete on public.projects for delete to authenticated using(public.has_permission('projects.delete'));
drop policy if exists activity_read on public.activity_log; create policy activity_read on public.activity_log for select to authenticated using(public.has_permission('activity.view'));
drop policy if exists activity_add on public.activity_log; create policy activity_add on public.activity_log for insert to authenticated with check(user_id=auth.uid());
grant select on public.profiles,public.user_permissions,public.projects,public.activity_log,public.permissions to authenticated;
grant insert,update,delete on public.projects,public.user_permissions to authenticated; grant update on public.profiles to authenticated; grant insert on public.activity_log to authenticated;
-- بعد إنشاء أول مستخدم من Authentication استبدل UUID:
-- insert into public.profiles(id,full_name,role) values ('YOUR_AUTH_UUID','Basem Mostafa Saad','super_admin');

-- V3: صلاحيات أقسام البرنامج بالتفصيل
insert into public.permissions(key,label) values
('workspace.dashboard','البرنامج الكامل — Dashboard'),
('workspace.competitors','البرنامج الكامل — بطاقات المنافسين'),
('workspace.matrix','البرنامج الكامل — 6 Pillars Matrix'),
('workspace.battlecards','البرنامج الكامل — Sales Battlecards'),
('workspace.pricing','البرنامج الكامل — Pricing & Heatmap'),
('workspace.intel','البرنامج الكامل — SWOT & Tactical Plan'),
('workspace.compare','البرنامج الكامل — المقارنة السريعة'),
('workspace.roi','البرنامج الكامل — ROI Calculator'),
('workspace.manager','البرنامج الكامل — إدارة وتحديث البيانات'),
('workspace.table','البرنامج الكامل — Full Data Table')
on conflict (key) do update set label=excluded.label;

-- الحساب الرئيسي الوحيد المخول بإدارة المستخدمين والصلاحيات
create or replace function public.is_system_owner() returns boolean language sql stable security definer set search_path=public as $$
select auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid;
$$;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_system_owner());
drop policy if exists profiles_manage on public.profiles;
create policy profiles_manage on public.profiles for update to authenticated using(public.is_system_owner()) with check(public.is_system_owner());
drop policy if exists perms_read on public.user_permissions;
create policy perms_read on public.user_permissions for select to authenticated using(user_id=auth.uid() or public.is_system_owner());
drop policy if exists perms_manage on public.user_permissions;
create policy perms_manage on public.user_permissions for all to authenticated using(public.is_system_owner()) with check(public.is_system_owner());

-- OWNER-LOCK V4: الحساب الرئيسي وحده يملك صلاحيات الإدارة الكاملة
create or replace function public.is_system_owner() returns boolean language sql stable security definer set search_path=public as $$
select auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid;
$$;

create or replace function public.has_permission(p text) returns boolean language sql stable security definer set search_path=public as $$
select exists(
 select 1 from public.profiles x
 where x.id=auth.uid() and x.active and (
   public.is_system_owner() or exists(
     select 1 from public.user_permissions u
     where u.user_id=x.id and u.permission_key=p and u.allowed=true
   )
 )
); $$;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_system_owner());
drop policy if exists profiles_manage on public.profiles;
create policy profiles_manage on public.profiles for update to authenticated using(public.is_system_owner()) with check(public.is_system_owner());
drop policy if exists perms_read on public.user_permissions;
create policy perms_read on public.user_permissions for select to authenticated using(user_id=auth.uid() or public.is_system_owner());
drop policy if exists perms_manage on public.user_permissions;
create policy perms_manage on public.user_permissions for all to authenticated using(public.is_system_owner()) with check(public.is_system_owner());
