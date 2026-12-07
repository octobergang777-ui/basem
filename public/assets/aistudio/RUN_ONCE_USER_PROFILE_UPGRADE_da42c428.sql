-- Run once in Supabase SQL Editor
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists employee_code text;
alter table public.profiles add column if not exists job_title text;
alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists avatar_url text;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "owner_avatar_insert" on storage.objects;
drop policy if exists "owner_avatar_update" on storage.objects;
drop policy if exists "owner_avatar_delete" on storage.objects;
create policy "owner_avatar_insert" on storage.objects for insert to authenticated with check (bucket_id='avatars' and auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid);
create policy "owner_avatar_update" on storage.objects for update to authenticated using (bucket_id='avatars' and auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid) with check (bucket_id='avatars' and auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid);
create policy "owner_avatar_delete" on storage.objects for delete to authenticated using (bucket_id='avatars' and auth.uid()='33786d9e-c561-418f-b8ef-a4976868e2f0'::uuid);
