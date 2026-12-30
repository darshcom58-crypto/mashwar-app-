create extension if not exists pgcrypto;
create type public.ride_status as enum ('searching','driver_on_way','arrived','in_progress','completed','cancelled');
create type public.vehicle_type as enum ('car','tuktuk','microbus','motorcycle');
create type public.offer_status as enum ('pending','accepted','rejected');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'مستخدم مشوارك' check (char_length(display_name) between 1 and 80),
 phone text, role text not null default 'passenger' check(role in ('passenger','driver')),
 vehicle public.vehicle_type not null default 'car', rating numeric(2,1) not null default 5 check(rating between 0 and 5),
 is_online boolean not null default false, created_at timestamptz not null default now()
);
create table public.rides (
 id uuid primary key default gen_random_uuid(), passenger_id uuid not null references public.profiles(id),
 pickup_name text not null, pickup_lat double precision not null check(pickup_lat between -90 and 90), pickup_lon double precision not null check(pickup_lon between -180 and 180),
 destination_name text not null, destination_lat double precision not null check(destination_lat between -90 and 90), destination_lon double precision not null check(destination_lon between -180 and 180),
 distance_km numeric not null check(distance_km > 0), vehicle public.vehicle_type not null,
 passenger_fare integer not null check(passenger_fare between 10 and 5000), status public.ride_status not null default 'searching',
 accepted_driver_id uuid references public.profiles(id), accepted_driver_name text, accepted_driver_vehicle public.vehicle_type,
 accepted_driver_rating numeric(2,1), accepted_fare integer, eta_minutes integer, passenger_rating integer check(passenger_rating between 1 and 5),
 created_at timestamptz not null default now(), completed_at timestamptz
);
create table public.offers (
 id uuid primary key default gen_random_uuid(), ride_id uuid not null references public.rides(id) on delete cascade,
 driver_id uuid not null references public.profiles(id), driver_name text not null, driver_vehicle public.vehicle_type not null,
 driver_rating numeric(2,1) not null, amount integer not null check(amount between 10 and 25000), eta_minutes integer not null default 5 check(eta_minutes between 1 and 240),
 status public.offer_status not null default 'pending', created_at timestamptz not null default now(), unique(ride_id,driver_id)
);
create index rides_search_idx on public.rides(status,vehicle,created_at desc);
create index rides_passenger_idx on public.rides(passenger_id,created_at desc);
create index offers_ride_idx on public.offers(ride_id,created_at);
alter table public.profiles enable row level security;
alter table public.rides enable row level security;
alter table public.offers enable row level security;
create policy profile_read_self on public.profiles for select to authenticated using(id=auth.uid());
create policy profile_insert_self on public.profiles for insert to authenticated with check(id=auth.uid());
create policy profile_update_self on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy ride_read_participant_or_online_driver on public.rides for select to authenticated using(passenger_id=auth.uid() or accepted_driver_id=auth.uid() or (status='searching' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_online)));
create policy ride_create_self on public.rides for insert to authenticated with check(passenger_id=auth.uid() and status='searching');
create policy offer_read_participant on public.offers for select to authenticated using(driver_id=auth.uid() or exists(select 1 from public.rides r where r.id=ride_id and (r.passenger_id=auth.uid() or r.accepted_driver_id=auth.uid())));
revoke all on public.profiles,public.rides,public.offers from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select,insert on public.rides to authenticated;
grant select on public.offers to authenticated;
-- Direct writes to sensitive ride/offer fields are denied; SECURITY DEFINER RPCs validate auth.uid().
create or replace function public.submit_counter_offer(p_ride_id uuid,p_amount integer,p_eta_minutes integer default 5) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides; p public.profiles; oid uuid;
begin select * into r from rides where id=p_ride_id for update; select * into p from profiles where id=auth.uid();
 if auth.uid() is null or p.id is null or not p.is_online or r.status<>'searching' or p.id=r.passenger_id then raise exception 'الطلب غير متاح'; end if;
 if p_amount<10 or p_amount>greatest(5000,r.passenger_fare*5) then raise exception 'السعر غير صالح'; end if;
 insert into offers(ride_id,driver_id,driver_name,driver_vehicle,driver_rating,amount,eta_minutes) values(r.id,p.id,p.display_name,p.vehicle,p.rating,p_amount,greatest(1,least(240,p_eta_minutes))) on conflict(ride_id,driver_id) do update set amount=excluded.amount,eta_minutes=excluded.eta_minutes,status='pending' returning id into oid; return oid; end $$;
create or replace function public.accept_passenger_fare(p_ride_id uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides; p public.profiles; oid uuid;
begin select * into r from rides where id=p_ride_id for update; select * into p from profiles where id=auth.uid();
 if r.status<>'searching' or p.id is null or not p.is_online or p.id=r.passenger_id then raise exception 'الطلب غير متاح'; end if;
 update rides set status='driver_on_way',accepted_driver_id=p.id,accepted_driver_name=p.display_name,accepted_driver_vehicle=p.vehicle,accepted_driver_rating=p.rating,accepted_fare=passenger_fare,eta_minutes=5 where id=r.id returning id into oid; return oid; end $$;
create or replace function public.accept_driver_offer(p_ride_id uuid,p_offer_id uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides; o public.offers; oid uuid;
begin select * into r from rides where id=p_ride_id and passenger_id=auth.uid() for update; select * into o from offers where id=p_offer_id and ride_id=p_ride_id and status='pending';
 if r.id is null or r.status<>'searching' or o.id is null then raise exception 'العرض لم يعد متاحًا'; end if;
 update rides set status='driver_on_way',accepted_driver_id=o.driver_id,accepted_driver_name=o.driver_name,accepted_driver_vehicle=o.driver_vehicle,accepted_driver_rating=o.driver_rating,accepted_fare=o.amount,eta_minutes=o.eta_minutes where id=r.id;
 update offers set status=case when id=o.id then 'accepted'::offer_status else 'rejected'::offer_status end where ride_id=r.id; return r.id; end $$;
create or replace function public.transition_ride(p_ride_id uuid,p_next_status public.ride_status) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides; expected public.ride_status;
begin select * into r from rides where id=p_ride_id and accepted_driver_id=auth.uid() for update;
 if r.id is null then raise exception 'الرحلة غير متاحة'; end if;
 expected:=case r.status when 'driver_on_way' then 'arrived'::ride_status when 'arrived' then 'in_progress'::ride_status when 'in_progress' then 'completed'::ride_status else r.status end;
 if p_next_status<>expected then raise exception 'انتقال حالة غير صالح'; end if;
 update rides set status=p_next_status,completed_at=case when p_next_status='completed' then now() else null end where id=r.id; return r.id; end $$;
create or replace function public.cancel_ride(p_ride_id uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides;
begin select * into r from rides where id=p_ride_id and (passenger_id=auth.uid() or accepted_driver_id=auth.uid()) for update;
 if r.id is null or r.status not in ('searching','driver_on_way') then raise exception 'لا يمكن إلغاء الرحلة'; end if; update rides set status='cancelled' where id=r.id; return r.id; end $$;
create or replace function public.rate_ride(p_ride_id uuid,p_rating integer) returns uuid language plpgsql security definer set search_path=public as $$
declare r public.rides;
begin select * into r from rides where id=p_ride_id and passenger_id=auth.uid() for update; if r.id is null or r.status<>'completed' or p_rating not between 1 and 5 then raise exception 'تقييم غير صالح'; end if; update rides set passenger_rating=p_rating where id=r.id; return r.id; end $$;
revoke all on function public.submit_counter_offer(uuid,integer,integer),public.accept_passenger_fare(uuid),public.accept_driver_offer(uuid,uuid),public.transition_ride(uuid,public.ride_status),public.cancel_ride(uuid),public.rate_ride(uuid,integer) from public,anon;
grant execute on function public.submit_counter_offer(uuid,integer,integer),public.accept_passenger_fare(uuid),public.accept_driver_offer(uuid,uuid),public.transition_ride(uuid,public.ride_status),public.cancel_ride(uuid),public.rate_ride(uuid,integer) to authenticated;
alter publication supabase_realtime add table public.rides;
alter publication supabase_realtime add table public.offers;
