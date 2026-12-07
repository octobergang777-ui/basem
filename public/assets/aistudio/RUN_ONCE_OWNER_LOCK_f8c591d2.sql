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
