import type { DriverProfile, DriverOffer, MapPoint, Ride, CompletedTrip } from "@/hooks/use-mashwar-state";
import type { RideStatus, Vehicle } from "@/lib/ride-domain";
import { supabase } from "@/lib/supabase";

function requireClient() {
  if (!supabase) throw new Error("اتصال Supabase غير مهيأ.");
  return supabase;
}

type RideRow = {
  id: string;
  passenger_id: string;
  pickup_name: string;
  pickup_lat: number;
  pickup_lon: number;
  destination_name: string;
  destination_lat: number;
  destination_lon: number;
  distance_km: number;
  vehicle: Vehicle;
  passenger_fare: number;
  status: RideStatus;
  accepted_driver_id: string | null;
  accepted_driver_name: string | null;
  accepted_driver_vehicle: Vehicle | null;
  accepted_driver_rating: number | null;
  accepted_fare: number | null;
  eta_minutes: number | null;
  passenger_rating: number | null;
  created_at: string;
  completed_at: string | null;
  offers?: OfferRow[];
};

type OfferRow = {
  id: string;
  ride_id: string;
  driver_id: string;
  driver_name: string;
  driver_vehicle: Vehicle;
  driver_rating: number;
  amount: number;
  eta_minutes: number;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string;
  phone: string | null;
  role: "passenger" | "driver";
  vehicle: Vehicle;
  rating: number;
  is_online: boolean;
};

export function mapProfile(row: ProfileRow): DriverProfile {
  return { name: row.display_name, phone: row.phone ?? "", vehicle: row.vehicle };
}

function mapOffer(row: OfferRow): DriverOffer {
  return {
    id: row.id,
    driverId: row.driver_id,
    driverName: row.driver_name,
    rating: Number(row.driver_rating),
    vehicle: row.driver_vehicle,
    amount: row.amount,
    eta: row.eta_minutes,
    status: row.status,
  };
}

function mapRide(row: RideRow): Ride {
  const acceptedOffer = row.accepted_driver_id && row.accepted_driver_name && row.accepted_driver_vehicle
    ? {
        id: row.offers?.find((offer) => offer.driver_id === row.accepted_driver_id)?.id ?? `accepted-${row.id}`,
        driverId: row.accepted_driver_id,
        driverName: row.accepted_driver_name,
        rating: Number(row.accepted_driver_rating ?? 5),
        vehicle: row.accepted_driver_vehicle,
        amount: Number(row.accepted_fare ?? row.passenger_fare),
        eta: Number(row.eta_minutes ?? 5),
        status: "accepted" as const,
      }
    : undefined;
  return {
    id: row.id,
    passengerId: row.passenger_id,
    pickup: { name: row.pickup_name, lat: Number(row.pickup_lat), lon: Number(row.pickup_lon) },
    destination: { name: row.destination_name, lat: Number(row.destination_lat), lon: Number(row.destination_lon) },
    distanceKm: Number(row.distance_km),
    vehicle: row.vehicle,
    passengerFare: row.passenger_fare,
    status: row.status,
    offers: (row.offers ?? []).map(mapOffer).sort((a, b) => a.amount - b.amount),
    acceptedOffer,
    rating: row.passenger_rating ?? undefined,
    createdAt: new Date(row.created_at).getTime(),
  };
}

function mapTrip(row: RideRow): CompletedTrip {
  return {
    id: row.id,
    amount: Number(row.accepted_fare ?? row.passenger_fare),
    pickup: row.pickup_name,
    destination: row.destination_name,
    completedAt: new Date(row.completed_at ?? row.created_at).getTime(),
  };
}

async function resultOrThrow<T>(result: { data: T | null; error: { message: string } | null }): Promise<T> {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("لم تُرجع قاعدة البيانات نتيجة.");
  return result.data;
}

export async function getProfile(userId: string) {
  const db = requireClient();
  const result = await db.from("profiles").select("id,display_name,phone,role,vehicle,rating,is_online").eq("id", userId).single();
  return resultOrThrow(result as never) as Promise<ProfileRow>;
}

export async function saveProfile(userId: string, profile: DriverProfile, role: "passenger" | "driver") {
  const db = requireClient();
  const result = await db.from("profiles").update({
    display_name: profile.name.trim(),
    phone: profile.phone.trim() || null,
    vehicle: profile.vehicle,
    role,
  }).eq("id", userId).select("id,display_name,phone,role,vehicle,rating,is_online").single();
  return resultOrThrow(result as never) as Promise<ProfileRow>;
}

export async function updateOnline(userId: string, online: boolean) {
  const db = requireClient();
  const result = await db.from("profiles").update({ is_online: online }).eq("id", userId).select("id").single();
  return resultOrThrow(result as never);
}

export async function createRide(userId: string, input: {
  pickup: MapPoint; destination: MapPoint; distanceKm: number; vehicle: Vehicle; passengerFare: number;
}) {
  const db = requireClient();
  const result = await db.from("rides").insert({
    passenger_id: userId,
    pickup_name: input.pickup.name.trim(), pickup_lat: input.pickup.lat, pickup_lon: input.pickup.lon,
    destination_name: input.destination.name.trim(), destination_lat: input.destination.lat, destination_lon: input.destination.lon,
    distance_km: input.distanceKm, vehicle: input.vehicle, passenger_fare: input.passengerFare,
  }).select("*, offers(*)").single();
  const row = await resultOrThrow(result as never) as RideRow;
  return mapRide(row);
}

export async function fetchPassengerRide(userId: string): Promise<Ride | undefined> {
  const db = requireClient();
  const result = await db.from("rides").select("*, offers(*)")
    .eq("passenger_id", userId).in("status", ["searching", "driver_on_way", "arrived", "in_progress", "completed"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return result.data ? mapRide(result.data as RideRow) : undefined;
}

export async function fetchDriverRide(userId: string): Promise<Ride | undefined> {
  const db = requireClient();
  const result = await db.from("rides").select("*, offers(*)")
    .eq("accepted_driver_id", userId).in("status", ["driver_on_way", "arrived", "in_progress"])
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return result.data ? mapRide(result.data as RideRow) : undefined;
}

export async function fetchAvailableRides(vehicle: Vehicle): Promise<Ride[]> {
  const db = requireClient();
  const result = await db.from("rides").select("*, offers(*)")
    .eq("status", "searching").eq("vehicle", vehicle)
    .order("created_at", { ascending: true }).limit(20);
  if (result.error) throw new Error(result.error.message);
  return ((result.data ?? []) as RideRow[]).map(mapRide);
}

export async function fetchHistory(userId: string, role: "passenger" | "driver"): Promise<CompletedTrip[]> {
  const db = requireClient();
  const ownerColumn = role === "driver" ? "accepted_driver_id" : "passenger_id";
  const result = await db.from("rides").select("*").eq(ownerColumn, userId).eq("status", "completed")
    .order("completed_at", { ascending: false }).limit(100);
  if (result.error) throw new Error(result.error.message);
  return ((result.data ?? []) as RideRow[]).map(mapTrip);
}

export async function sendCounterOffer(rideId: string, amount: number, etaMinutes = 5) {
  const db = requireClient();
  const result = await db.rpc("submit_counter_offer", { p_ride_id: rideId, p_amount: Math.round(amount), p_eta_minutes: etaMinutes });
  return resultOrThrow(result as never);
}

export async function acceptPassengerFare(rideId: string) {
  const db = requireClient();
  const result = await db.rpc("accept_passenger_fare", { p_ride_id: rideId });
  return resultOrThrow(result as never);
}

export async function acceptDriverOffer(rideId: string, offerId: string) {
  const db = requireClient();
  const result = await db.rpc("accept_driver_offer", { p_ride_id: rideId, p_offer_id: offerId });
  return resultOrThrow(result as never);
}

export async function advanceRide(rideId: string, nextStatus: RideStatus) {
  const db = requireClient();
  const result = await db.rpc("transition_ride", { p_ride_id: rideId, p_next_status: nextStatus });
  return resultOrThrow(result as never);
}

export async function cancelRide(rideId: string) {
  const db = requireClient();
  const result = await db.rpc("cancel_ride", { p_ride_id: rideId });
  return resultOrThrow(result as never);
}

export async function rateRide(rideId: string, rating: number) {
  const db = requireClient();
  const result = await db.rpc("rate_ride", { p_ride_id: rideId, p_rating: rating });
  return resultOrThrow(result as never);
}
