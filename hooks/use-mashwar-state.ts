import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { isValidCounterOffer, nextRideStatus, type RideStatus, type Vehicle } from "@/lib/ride-domain";

const STORAGE_KEY = "mashwar.mvp.state.v1";
export type MapPoint = { name: string; lat: number; lon: number };
export type DriverProfile = { name: string; phone: string; vehicle: Vehicle };
export type DriverOffer = { id: string; driverName: string; rating: number; vehicle: Vehicle; amount: number; eta: number; isBot: boolean };
export type Ride = {
  id: string;
  pickup: MapPoint;
  destination: MapPoint;
  distanceKm: number;
  vehicle: Vehicle;
  passengerFare: number;
  status: RideStatus;
  offers: DriverOffer[];
  acceptedOffer?: DriverOffer;
  rating?: number;
  createdAt: number;
};
export type CompletedTrip = { id: string; amount: number; pickup: string; destination: string; completedAt: number };
export type MashwarState = {
  mode: "passenger" | "driver";
  driver: DriverProfile;
  online: boolean;
  ride?: Ride;
  history: CompletedTrip[];
};

export const DEFAULT_PICKUP: MapPoint = { name: "ميدان التحرير", lat: 30.0444, lon: 31.2357 };
export const DEFAULT_DESTINATION: MapPoint = { name: "برج القاهرة", lat: 30.0459, lon: 31.2243 };
const DEFAULT_STATE: MashwarState = {
  mode: "passenger",
  driver: { name: "أحمد محمد", phone: "", vehicle: "car" },
  online: false,
  history: [],
};

const DEMO_OFFERS: DriverOffer[] = [
  { id: "bot-1", driverName: "كريم السيد", rating: 4.9, vehicle: "car", amount: 0, eta: 4, isBot: true },
  { id: "bot-2", driverName: "محمود علي", rating: 4.8, vehicle: "microbus", amount: 0, eta: 7, isBot: true },
  { id: "bot-3", driverName: "يوسف حسن", rating: 4.7, vehicle: "tuktuk", amount: 0, eta: 3, isBot: true },
];

function safeSnapshot(value: unknown): MashwarState | undefined {
  if (!value || typeof value !== "object") return undefined;
  const candidate = value as Partial<MashwarState>;
  if ((candidate.mode !== "passenger" && candidate.mode !== "driver") || !candidate.driver || !Array.isArray(candidate.history)) return undefined;
  return { ...DEFAULT_STATE, ...candidate } as MashwarState;
}

export function useMashwarState() {
  const [state, setState] = useState<MashwarState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        try {
          const restored = safeSnapshot(JSON.parse(raw));
          if (restored) setState(restored);
        } catch {
          setStorageWarning(true);
        }
      })
      .catch(() => alive && setStorageWarning(true))
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
      timers.current.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => setStorageWarning(true));
  }, [loaded, state]);

  const update = useCallback((change: (current: MashwarState) => MashwarState) => setState(change), []);
  const setMode = useCallback((mode: MashwarState["mode"]) => update((current) => ({ ...current, mode })), [update]);
  const setDriver = useCallback((driver: DriverProfile) => update((current) => ({ ...current, driver })), [update]);
  const setOnline = useCallback((online: boolean) => update((current) => ({ ...current, online })), [update]);

  const requestRide = useCallback((input: Omit<Ride, "id" | "status" | "offers" | "createdAt">) => {
    timers.current.forEach(clearTimeout);
    const ride: Ride = { ...input, id: `ride-${Date.now()}`, status: "searching", offers: [], createdAt: Date.now() };
    setState((current) => ({ ...current, ride }));
    DEMO_OFFERS.forEach((template, index) => {
      timers.current.push(setTimeout(() => {
        setState((current) => {
          if (!current.ride || current.ride.id !== ride.id || current.ride.status !== "searching") return current;
          const variation = index === 0 ? -5 : index === 1 ? 10 : 0;
          const offer: DriverOffer = { ...template, amount: Math.max(10, input.passengerFare + variation) };
          return { ...current, ride: { ...current.ride, offers: [...current.ride.offers.filter((item) => item.id !== offer.id), offer] } };
        });
      }, 850 + index * 950));
    });
  }, []);

  const sendCounterOffer = useCallback((amount: number) => update((current) => {
    if (!current.ride || current.ride.status !== "searching" || !isValidCounterOffer(amount, current.ride.passengerFare)) return current;
    const offer: DriverOffer = {
      id: `driver-${Date.now()}`,
      driverName: current.driver.name.trim() || "سائق مشوار",
      rating: 5,
      vehicle: current.driver.vehicle,
      amount: Math.round(amount),
      eta: 5,
      isBot: false,
    };
    return { ...current, ride: { ...current.ride, offers: [...current.ride.offers, offer] } };
  }), [update]);

  const acceptOffer = useCallback((offer: DriverOffer) => update((current) => {
    if (!current.ride || current.ride.status !== "searching") return current;
    return { ...current, ride: { ...current.ride, acceptedOffer: offer, status: "driver_on_way" } };
  }), [update]);

  const acceptPassengerFare = useCallback(() => update((current) => {
    if (!current.ride || current.ride.status !== "searching") return current;
    const offer: DriverOffer = {
      id: `self-${current.ride.id}`,
      driverName: current.driver.name.trim() || "سائق مشوار",
      rating: 5,
      vehicle: current.driver.vehicle,
      amount: current.ride.passengerFare,
      eta: 5,
      isBot: false,
    };
    return { ...current, ride: { ...current.ride, acceptedOffer: offer, status: "driver_on_way" } };
  }), [update]);

  const advanceRide = useCallback(() => update((current) => {
    if (!current.ride) return current;
    const status = nextRideStatus(current.ride.status);
    if (status === current.ride.status) return current;
    const ride = { ...current.ride, status };
    if (status !== "completed") return { ...current, ride };
    const alreadyRecorded = current.history.some((trip) => trip.id === ride.id);
    const history = alreadyRecorded ? current.history : [
      { id: ride.id, amount: ride.acceptedOffer?.amount ?? ride.passengerFare, pickup: ride.pickup.name, destination: ride.destination.name, completedAt: Date.now() },
      ...current.history,
    ];
    return { ...current, ride, history };
  }), [update]);

  const cancelRide = useCallback(() => update((current) => ({ ...current, ride: current.ride ? { ...current.ride, status: "cancelled" } : undefined })), [update]);
  const setRating = useCallback((rating: number) => update((current) => current.ride ? ({ ...current, ride: { ...current.ride, rating } }) : current), [update]);

  return { state, loaded, storageWarning, setMode, setDriver, setOnline, requestRide, sendCounterOffer, acceptOffer, acceptPassengerFare, advanceRide, cancelRide, setRating };
}
