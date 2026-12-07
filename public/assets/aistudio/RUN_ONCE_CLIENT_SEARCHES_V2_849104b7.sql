create table if not exists public.client_searches (
  id uuid primary key default gen_random_uuid(),
  client_name text,
  client_phone text,
  available_down_payment numeric not null default 0,
  max_monthly_installment numeric not null default 0,
  unit_type text,
  min_installment_years numeric,
  max_total_price numeric,
  result_count integer not null default 0,
  results jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.client_searches enable row level security;
drop policy if exists client_searches_read on public.client_searches;
create policy client_searches_read on public.client_searches for select to authenticated using (public.has_permission('matcher.use'));
drop policy if exists client_searches_insert on public.client_searches;
create policy client_searches_insert on public.client_searches for insert to authenticated with check (public.has_permission('matcher.use') and created_by=auth.uid());
grant select,insert on public.client_searches to authenticated;
notify pgrst, 'reload schema';
