-- Estate Metrics V14: up to four payment plans per project
alter table public.projects add column if not exists payment_plans jsonb not null default '[]'::jsonb;
update public.projects set payment_plans = jsonb_build_array(jsonb_build_object('name','النظام الأساسي','down_pct',coalesce(down_payment_pct,0),'years',coalesce(installment_years,0),'frequency','monthly','delivery_pct',0,'maintenance_pct',0)) where (payment_plans is null or payment_plans='[]'::jsonb) and coalesce(installment_years,0)>0;
notify pgrst, 'reload schema';
