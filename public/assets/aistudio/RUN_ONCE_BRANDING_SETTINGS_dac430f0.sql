-- Run once in Supabase SQL Editor
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid null references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

drop policy if exists app_settings_public_read on public.app_settings;
create policy app_settings_public_read
on public.app_settings for select
to anon, authenticated
using (true);

drop policy if exists app_settings_owner_insert on public.app_settings;
create policy app_settings_owner_insert
on public.app_settings for insert
to authenticated
with check (auth.uid() = '33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid);

drop policy if exists app_settings_owner_update on public.app_settings;
create policy app_settings_owner_update
on public.app_settings for update
to authenticated
using (auth.uid() = '33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid)
with check (auth.uid() = '33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid);

grant select on public.app_settings to anon, authenticated;
grant insert, update on public.app_settings to authenticated;

insert into public.app_settings(key,value)
values ('branding','{"name":"MARKET INTELLIGENCE","logo_url":"","icons":{"home":"◈","workspace":"▦","projects":"▤","users":"♙","activity":"◷","branding":"✦"}}'::jsonb)
on conflict (key) do nothing;

notify pgrst, 'reload schema';
