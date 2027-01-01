-- Mashwarak: idempotent one-shot setup for Supabase SQL Editor.
-- Safe to execute repeatedly. Does not CREATE any custom enum types.
-- Enable Anonymous Sign-ins separately in Authentication > Sign In / Providers.

-- مشوارك: Supabase/PostgreSQL schema
-- فعّل Anonymous sign-ins من Authentication > Providers > Anonymous قبل استخدام وضع التجربة السحابي.
-- شغّل الملف مرة واحدة بصلاحية مالك قاعدة البيانات من Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'مستخدم مشوارك',
  phone text,
  role text not null default 'rider' check (role in ('rider', 'driver', 'courier')),
  avatar_url text,
  vehicle_type text check (vehicle_type in ('car', 'tuktuk', 'minibus', 'motorcycle')),
  rating numeric(2,1) not null default 5.0 check (rating >= 0 and rating <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ride_requests (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references auth.users(id) on delete cascade,
  pickup_label text not null,
  destination_label text not null,
  pickup_lat double precision,
  pickup_lng double precision,
  destination_lat double precision,
  destination_lng double precision,
  proposed_price integer not null check (proposed_price >= 0),
  service_type text not null default 'city' check (service_type in ('city', 'travel', 'delivery', 'cargo', 'prebook')),
  scheduled_at timestamptz,
  vehicle_type text not null default 'car' check (vehicle_type in ('car', 'tuktuk', 'minibus', 'motorcycle')),
  status text not null default 'searching' check (status in ('searching', 'offered', 'accepted', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ride_offers (
  id uuid primary key default gen_random_uuid(),
  ride_request_id uuid not null references public.ride_requests(id) on delete cascade,
  driver_id uuid not null references auth.users(id) on delete cascade,
  driver_name text not null,
  driver_rating numeric(2,1) not null default 5.0 check (driver_rating >= 0 and driver_rating <= 5),
  vehicle_type text not null default 'car' check (vehicle_type in ('car', 'tuktuk', 'minibus', 'motorcycle')),
  offered_price integer not null check (offered_price >= 0),
  eta_minutes integer not null default 5 check (eta_minutes >= 0),
  status text not null default 'offered' check (status in ('offered', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (ride_request_id, driver_id)
);

-- An older prototype used public.rides with ride_status enum columns. Preserve
-- those rows under a legacy name rather than colliding with the current schema.
do $$
begin
  if to_regclass('public.rides') is not null
     and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'rides' and column_name = 'ride_request_id'
     ) then
    if to_regclass('public.legacy_rides_20261230') is not null then
      raise exception 'Legacy public.rides still exists and legacy_rides_20261230 is already present; rename or back up the legacy table manually.';
    end if;
    alter table public.rides rename to legacy_rides_20261230;
  end if;
end $$;

create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  ride_request_id uuid not null unique references public.ride_requests(id) on delete cascade,
  rider_id uuid not null references auth.users(id) on delete cascade,
  driver_id uuid not null references auth.users(id) on delete cascade,
  final_price integer not null check (final_price >= 0),
  status text not null default 'driver_en_route' check (status in ('driver_en_route', 'driver_arrived', 'in_progress', 'completed', 'cancelled')),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ride_requests_status_created_idx on public.ride_requests(status, created_at desc);
create index if not exists ride_offers_request_created_idx on public.ride_offers(ride_request_id, created_at desc);
create index if not exists rides_rider_created_idx on public.rides(rider_id, created_at desc);
create index if not exists rides_driver_created_idx on public.rides(driver_id, created_at desc);

alter table public.users enable row level security;
alter table public.ride_requests enable row level security;
alter table public.ride_offers enable row level security;
alter table public.rides enable row level security;

drop policy if exists "users read own profile" on public.users;
create policy "users read own profile" on public.users for select to authenticated using (id = auth.uid());
drop policy if exists "users insert own profile" on public.users;
create policy "users insert own profile" on public.users for insert to authenticated with check (id = auth.uid());
drop policy if exists "users update own profile" on public.users;
create policy "users update own profile" on public.users for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "riders create own requests" on public.ride_requests;
create policy "riders create own requests" on public.ride_requests for insert to authenticated with check (rider_id = auth.uid());
drop policy if exists "riders and drivers read requests" on public.ride_requests;
create policy "riders and drivers read requests" on public.ride_requests for select to authenticated using (
  rider_id = auth.uid() or (
    status in ('searching', 'offered') and exists (
      select 1 from public.users u where u.id = auth.uid() and u.role in ('driver', 'courier')
    )
  ) or exists (
    select 1 from public.rides r where r.ride_request_id = id and (r.rider_id = auth.uid() or r.driver_id = auth.uid())
  )
);
drop policy if exists "riders cancel own requests" on public.ride_requests;
drop policy if exists "rider cancel or driver accept requests" on public.ride_requests;
create policy "rider cancel or driver accept requests" on public.ride_requests for update to authenticated
using (
  rider_id = auth.uid() or (
    status in ('searching', 'offered') and exists (
      select 1 from public.users u where u.id = auth.uid() and u.role in ('driver', 'courier')
    )
  )
)
with check (
  rider_id = auth.uid() or (
    status = 'accepted' and exists (
      select 1 from public.users u where u.id = auth.uid() and u.role in ('driver', 'courier')
    )
  )
);

drop policy if exists "drivers create own offers" on public.ride_offers;
create policy "drivers create own offers" on public.ride_offers for insert to authenticated with check (
  driver_id = auth.uid() and exists (select 1 from public.users u where u.id = auth.uid() and u.role in ('driver', 'courier'))
);
drop policy if exists "participants read offers" on public.ride_offers;
create policy "participants read offers" on public.ride_offers for select to authenticated using (
  driver_id = auth.uid() or exists (select 1 from public.ride_requests q where q.id = ride_request_id and q.rider_id = auth.uid())
);
drop policy if exists "participants update offers" on public.ride_offers;
create policy "participants update offers" on public.ride_offers for update to authenticated using (
  driver_id = auth.uid() or exists (select 1 from public.ride_requests q where q.id = ride_request_id and q.rider_id = auth.uid())
) with check (
  driver_id = auth.uid() or exists (select 1 from public.ride_requests q where q.id = ride_request_id and q.rider_id = auth.uid())
);

drop policy if exists "participants read rides" on public.rides;
create policy "participants read rides" on public.rides for select to authenticated using (rider_id = auth.uid() or driver_id = auth.uid());
drop policy if exists "rider or selected driver create ride" on public.rides;
create policy "rider or selected driver create ride" on public.rides for insert to authenticated with check (
  (rider_id = auth.uid() and exists (select 1 from public.ride_requests q where q.id = ride_request_id and q.rider_id = auth.uid()))
  or (driver_id = auth.uid() and exists (select 1 from public.ride_offers o where o.ride_request_id = ride_request_id and o.driver_id = auth.uid() and o.status = 'accepted'))
);
drop policy if exists "participants update rides" on public.rides;
create policy "participants update rides" on public.rides for update to authenticated
using (rider_id = auth.uid() or driver_id = auth.uid())
with check (rider_id = auth.uid() or driver_id = auth.uid());

-- Keep updated_at current without requiring a client-side clock.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_updated_at on public.users;
create trigger users_updated_at before update on public.users for each row execute function public.set_updated_at();
drop trigger if exists ride_requests_updated_at on public.ride_requests;
create trigger ride_requests_updated_at before update on public.ride_requests for each row execute function public.set_updated_at();
drop trigger if exists rides_updated_at on public.rides;
create trigger rides_updated_at before update on public.rides for each row execute function public.set_updated_at();

grant select, insert, update on public.users, public.ride_requests, public.ride_offers, public.rides to authenticated;

-- Realtime payloads include complete updated rows for the client state machine.
alter table public.ride_offers replica identity full;
alter table public.rides replica identity full;
alter table public.ride_requests replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ride_requests') then
      alter publication supabase_realtime add table public.ride_requests;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ride_offers') then
      alter publication supabase_realtime add table public.ride_offers;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rides') then
      alter publication supabase_realtime add table public.rides;
    end if;
  end if;
end $$;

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
