-- Run once only if you previously had reference-project save errors.
-- Keeps the newest current reference and clears any other reference flags.
with refs as (
  select id, row_number() over(order by updated_at desc nulls last, created_at desc) rn
  from public.projects where is_reference = true
)
update public.projects p
set is_reference = false
from refs r
where p.id=r.id and r.rn>1;

notify pgrst, 'reload schema';
