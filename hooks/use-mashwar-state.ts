import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, supabaseConfigured, withTimeout } from "@/lib/supabase";
import * as api from "@/lib/mashwar-api";
import { nextRideStatus, type RideStatus, type Vehicle } from "@/lib/ride-domain";

export type MapPoint = { name: string; lat: number; lon: number };
export type DriverProfile = { name: string; phone: string; vehicle: Vehicle };
export type DriverOffer = { id: string; driverId?: string; driverName: string; rating: number; vehicle: Vehicle; amount: number; eta: number; status?: "pending" | "accepted" | "rejected"; isBot?: false };
export type Ride = {
  id: string; passengerId?: string; pickup: MapPoint; destination: MapPoint; distanceKm: number; vehicle: Vehicle;
  passengerFare: number; status: RideStatus; offers: DriverOffer[]; acceptedOffer?: DriverOffer; rating?: number; createdAt: number;
};
export type CompletedTrip = { id: string; amount: number; pickup: string; destination: string; completedAt: number };
export type MashwarState = { mode: "passenger" | "driver"; driver: DriverProfile; online: boolean; ride?: Ride; history: CompletedTrip[] };
export const DEFAULT_PICKUP: MapPoint = { name: "ميدان التحرير", lat: 30.0444, lon: 31.2357 };
export const DEFAULT_DESTINATION: MapPoint = { name: "برج القاهرة", lat: 30.0459, lon: 31.2243 };
const DEFAULT_STATE: MashwarState = { mode: "passenger", driver: { name: "مستخدم مشوارك", phone: "", vehicle: "car" }, online: false, history: [] };

export function useMashwarState() {
  const [state, setState] = useState<MashwarState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [userId, setUserId] = useState<string>();
  const mounted = useRef(true);
  const refresh = useCallback(async (uid = userId, mode = state.mode) => {
    if (!uid || !supabase) return;
    try {
      const profile = await api.getProfile(uid);
      const [passengerRide, driverRide, history, available] = await Promise.all([
        api.fetchPassengerRide(uid), api.fetchDriverRide(uid), api.fetchHistory(uid, mode),
        mode === "driver" && profile.is_online ? api.fetchAvailableRides(profile.vehicle) : Promise.resolve([]),
      ]);
      if (!mounted.current) return;
      const ride = mode === "driver" ? (driverRide ?? available[0]) : passengerRide;
      setState((old) => ({ ...old, mode, driver: api.mapProfile(profile), online: profile.is_online, ride, history }));
    } catch (error) { if (mounted.current) setStorageWarning(true); }
  }, [state.mode, userId]);

  useEffect(() => {
    mounted.current = true;
    if (!supabaseConfigured || !supabase) { setLoaded(true); setStorageWarning(true); return () => { mounted.current = false; }; }
    const openTimer = setTimeout(() => { if (mounted.current) setLoaded(true); }, 700);
    let channel: ReturnType<NonNullable<typeof supabase>['channel']> | undefined;
    void withTimeout<any>(supabase.auth.getSession(), 7000).then(async ({ data }) => {
      let session = data.session;
      if (!session) {
        const result = await withTimeout<any>(supabase.auth.signInAnonymously(), 7000);
        if (result.error) throw result.error;
        session = result.data.session;
      }
      if (!session || !mounted.current) throw new Error("تعذر إنشاء جلسة آمنة.");
      const uid = session.user.id;
      setUserId(uid);
      const { error } = await withTimeout<any>(supabase.from("profiles").upsert({ id: uid }, { onConflict: "id", ignoreDuplicates: true }), 7000);
      if (error) throw error;
      await refresh(uid, state.mode);
      channel = supabase.channel(`mashwar-${uid}`).on("postgres_changes", { event: "*", schema: "public", table: "rides" }, () => { void refresh(uid); }).on("postgres_changes", { event: "*", schema: "public", table: "offers" }, () => { void refresh(uid); }).subscribe();
    }).catch(() => { if (mounted.current) setStorageWarning(true); }).finally(() => { if (mounted.current) setLoaded(true); });
    return () => { mounted.current = false; clearTimeout(openTimer); if (channel) void supabase?.removeChannel(channel); };
  }, []);

  const setMode = useCallback((mode: MashwarState["mode"]) => {
    setState((old) => ({ ...old, mode }));
    void refresh(userId, mode);
  }, [refresh, userId]);
  const setDriver = useCallback((driver: DriverProfile) => {
    setState((old) => ({ ...old, driver }));
    if (userId) void api.saveProfile(userId, driver, state.mode).catch(() => setStorageWarning(true));
  }, [userId, state.mode]);
  const setOnline = useCallback((online: boolean) => {
    setState((old) => ({ ...old, online }));
    if (userId) void api.updateOnline(userId, online).then(() => refresh(userId, "driver")).catch(() => setStorageWarning(true));
  }, [userId, refresh]);
  const requestRide = useCallback(async (input: Omit<Ride, "id" | "status" | "offers" | "createdAt">) => {
    if (!userId) { setStorageWarning(true); return; }
    try { await api.createRide(userId, input); await refresh(userId, "passenger"); } catch { setStorageWarning(true); }
  }, [userId, refresh]);
  const sendCounterOffer = useCallback(async (amount: number) => {
    if (!state.ride) return;
    try { await api.sendCounterOffer(state.ride.id, amount); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  const acceptOffer = useCallback(async (offer: DriverOffer) => {
    if (!state.ride) return;
    try { await api.acceptDriverOffer(state.ride.id, offer.id); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  const acceptPassengerFare = useCallback(async () => {
    if (!state.ride) return;
    try { await api.acceptPassengerFare(state.ride.id); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  const advanceRide = useCallback(async () => {
    if (!state.ride) return;
    const next = nextRideStatus(state.ride.status);
    if (next === state.ride.status) return;
    try { await api.advanceRide(state.ride.id, next); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  const cancelRide = useCallback(async () => {
    if (!state.ride) return;
    try { await api.cancelRide(state.ride.id); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  const setRating = useCallback(async (rating: number) => {
    if (!state.ride) return;
    try { await api.rateRide(state.ride.id, rating); await refresh(); } catch { setStorageWarning(true); }
  }, [state.ride, refresh]);
  return { state, loaded, storageWarning, backendReady: supabaseConfigured && !!userId, setMode, setDriver, setOnline, requestRide, sendCounterOffer, acceptOffer, acceptPassengerFare, advanceRide, cancelRide, setRating };
}
