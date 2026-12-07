-- Estate Metrics Pro — Residential Module V1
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

notify pgrst, 'reload schema';
