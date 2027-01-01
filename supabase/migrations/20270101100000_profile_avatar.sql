alter table public.users add column if not exists avatar_url text;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "users upload own avatars" on storage.objects;
create policy "users upload own avatars" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users update own avatars" on storage.objects;
create policy "users update own avatars" on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars" on storage.objects for select to public
using (bucket_id = 'avatars');

alter table public.ride_requests add column if not exists scheduled_at timestamptz;
alter table public.ride_requests drop constraint if exists ride_requests_service_type_check;
alter table public.ride_requests add constraint ride_requests_service_type_check
  check (service_type in ('city', 'travel', 'delivery', 'cargo', 'prebook'));
