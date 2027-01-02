import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

import {
  DEMO_OFFERS,
  makeDemoRide,
  transitionRide,
  type Ride,
  type RideOffer,
  type ServiceType,
  type UserProfile,
  type VehicleType,
} from "@/lib/mashwarak/domain";
import {
  acceptCloudRideOffer,
  createCloudRideRequest,
  getBackendStatus,
  initializeSupabaseSafely,
  submitDriverOffer,
  subscribeToRideState,
  subscribeToRideOffers,
  cancelCloudRideRequest,
  updateCloudRideStatus,
  type CloudRideRequest,
  type BackendStatus,
} from "@/lib/mashwarak/supabase";
import { withTimeout, withTimeoutFallback } from "@/lib/mashwarak/async-timeout";

const STORAGE_KEY = "mashwarak.state.v1";

type PersistedState = {
  user: UserProfile | null;
  currentRide: Ride | null;
  history: Ride[];
  service: ServiceType;
  vehicle: VehicleType;
  driverVehicle: VehicleType;
  driverMode: boolean;
  driverOnline: boolean;
};

const DEFAULT_STATE: PersistedState = {
  user: null,
  currentRide: null,
  history: [],
  service: "city",
  vehicle: "car",
  driverVehicle: "car",
  driverMode: false,
  driverOnline: false,
};

type RideInput = { origin: string; destination: string; proposedPrice: number; service: ServiceType; vehicle: VehicleType; scheduledAt?: string };

type MashwarakContextValue = PersistedState & {
  hydrated: boolean;
  startupMessage: string | null;
  backend: BackendStatus;
  setBackendStatus: (status: BackendStatus) => void;
  login: (user: UserProfile) => void;
  logout: () => void;
  setService: (service: ServiceType) => void;
  setVehicle: (vehicle: VehicleType) => void;
  setDriverVehicle: (vehicle: VehicleType) => void;
  setDriverMode: (enabled: boolean) => void;
  setDriverOnline: (enabled: boolean) => void;
  requestRide: (input: RideInput) => void;
  addCounterOffer: (offerId: string, amount: number) => void;
  acceptOffer: (offerId: string) => void;
  sendDriverCounterOffer: (price: number) => void;
  acceptDriverRequest: (price: number) => void;
  activateCloudRideAsDriver: (input: { request: CloudRideRequest; rideId: string; driverName: string; vehicle: VehicleType; price: number }) => void;
  advanceRide: () => void;
  cancelRide: () => void;
  rateRide: (rating: number) => void;
};

const MashwarakContext = createContext<MashwarakContextValue | null>(null);

export function MashwarakProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [startupMessage, setStartupMessage] = useState<string | null>(null);
  const [backend, setBackend] = useState<BackendStatus>(getBackendStatus());

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const value = await withTimeout(
          () => AsyncStorage.getItem(STORAGE_KEY),
          "انتهت مهلة قراءة بيانات التطبيق المحفوظة.",
        );
        if (active && value) {
          try {
            const restored = JSON.parse(value) as Partial<PersistedState>;
            const restoredUser = restored.user as UserProfile | null | undefined;
            const validUser = restoredUser && /^01\d{9}$/.test(restoredUser.phone ?? "") &&
              !!restoredUser.role && !!restoredUser.name?.trim() &&
              (restoredUser.role !== "driver" || !!restoredUser.avatarUri);
            setState({ ...DEFAULT_STATE, ...restored, user: validUser ? restoredUser : null, driverOnline: false });
          } catch {
            try {
              await withTimeout(() => AsyncStorage.removeItem(STORAGE_KEY), "انتهت مهلة حذف بيانات التطبيق التالفة.");
            } catch { /* Continue to role selection even if cleanup fails. */ }
            if (active) setStartupMessage("تعذر استعادة البيانات المحفوظة؛ يمكنك اختيار دورك والمتابعة الآن.");
          }
        }
      } catch {
        if (active) setStartupMessage("تعذر قراءة البيانات المحفوظة؛ يمكنك اختيار دورك والمتابعة الآن.");
      } finally {
        if (active) setHydrated(true);
      }
    })();
    void initializeSupabaseSafely()
      .catch(() => ({ mode: "demo", message: "تعذر تهيئة المزامنة؛ سيعمل التطبيق محلياً." } as BackendStatus))
      .then((next) => active && setBackend(next));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void withTimeout(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)), "تعذر حفظ بيانات التطبيق محلياً.").catch(() => undefined);
  }, [hydrated, state]);

  useEffect(() => {
    const ride = state.currentRide;
    if (!hydrated || !ride || ride.status !== "searching" || ride.cloudRequestId || backend.mode !== "ready") return;
    let active = true;
    void createCloudRideRequest({
      origin: ride.origin,
      destination: ride.destination,
      proposedPrice: ride.proposedPrice,
      service: ride.service,
      vehicle: ride.vehicle,
      scheduledAt: ride.scheduledAt,
      riderName: state.user?.name || "راكب مشوارك",
    }).then((requestId) => {
      if (!active) return;
      setBackend(getBackendStatus());
      if (!requestId) return;
      setState((current) => ({
        ...current,
        currentRide: current.currentRide?.id === ride.id
          ? { ...current.currentRide, cloudRequestId: requestId }
          : current.currentRide,
      }));
    });
    return () => { active = false; };
  }, [backend.mode, hydrated, state.currentRide?.id, state.currentRide?.status, state.user?.name]);

  useEffect(() => {
    const ride = state.currentRide;
    if (!hydrated || !ride?.cloudRequestId) return;
    const unsubscribeOffers = subscribeToRideOffers(ride.cloudRequestId, (offer) => {
      setState((current) => {
        if (current.currentRide?.id !== ride.id) return current;
        const mapped: RideOffer = {
          id: offer.id, driverName: offer.driverName, rating: offer.rating,
          vehicle: (offer.vehicle as VehicleType) || "car", price: offer.price,
          etaMinutes: offer.etaMinutes, trips: 0,
        };
        const existing = current.currentRide.offers.some((item) => item.id === mapped.id);
        const offers = existing
          ? current.currentRide.offers.map((item) => item.id === mapped.id ? mapped : item)
          : [...current.currentRide.offers, mapped];
        return { ...current, currentRide: { ...current.currentRide, offers } };
      });
    });
    const unsubscribeState = subscribeToRideState(ride.cloudRequestId, (status, rideId) => {
      const allowed: Ride["status"][] = ["searching", "driver_en_route", "driver_arrived", "in_progress", "completed", "cancelled"];
      if (!allowed.includes(status as Ride["status"])) return;
      setState((current) => current.currentRide?.id === ride.id
        ? { ...current, currentRide: { ...current.currentRide, status: status as Ride["status"], cloudRideId: rideId } }
        : current);
    });
    return () => { unsubscribeOffers(); unsubscribeState(); };
  }, [hydrated, state.currentRide?.id, state.currentRide?.cloudRequestId]);

  const value = useMemo<MashwarakContextValue>(() => ({
    ...state,
    hydrated,
    startupMessage,
    backend,
    setBackendStatus: (next) => setBackend(next),
    login: (user) => setState((current) => ({ ...current, user })),
    logout: () => setState((current) => ({ ...current, user: null, currentRide: null, driverOnline: false })),
    setService: (service) => setState((current) => ({ ...current, service })),
    setVehicle: (vehicle) => setState((current) => ({ ...current, vehicle })),
    setDriverVehicle: (driverVehicle) => setState((current) => ({ ...current, driverVehicle })),
    setDriverMode: (driverMode) => setState((current) => ({ ...current, driverMode })),
    setDriverOnline: (driverOnline) => setState((current) => ({ ...current, driverOnline })),
    requestRide: (input) => setState((current) => ({ ...current, currentRide: makeDemoRide(input) })),
    addCounterOffer: (_offerId, amount) => setState((current) => {
      if (!current.currentRide) return current;
      return { ...current, currentRide: { ...current.currentRide, proposedPrice: Math.max(0, amount) } };
    }),
    acceptOffer: (offerId) => {
      const currentRide = state.currentRide;
      if (!currentRide || currentRide.status !== "searching") return;
      const offer = currentRide.offers.find((item) => item.id === offerId);
      if (!offer) return;
      const ride = transitionRide({ ...currentRide, acceptedOffer: offer, proposedPrice: offer.price }, "driver_en_route");
      setState((current) => current.currentRide?.id === currentRide.id ? { ...current, currentRide: ride } : current);
      if (currentRide.cloudRequestId && /^[0-9a-f-]{36}$/i.test(offerId)) {
        void acceptCloudRideOffer({ requestId: currentRide.cloudRequestId, offerId, price: offer.price }).then((cloudRideId) => {
          if (cloudRideId) setState((current) => current.currentRide?.id === currentRide.id
            ? { ...current, currentRide: { ...current.currentRide, cloudRideId } }
            : current);
        });
      }
    },
    sendDriverCounterOffer: (price) => {
      const currentRide = state.currentRide;
      if (currentRide?.cloudRequestId && backend.mode === "ready") {
        void submitDriverOffer({
          requestId: currentRide.cloudRequestId,
          displayName: state.user?.name || "سائق مشوارك",
          vehicle: state.driverVehicle,
          price,
        });
      }
      setState((current) => {
      const ride = current.currentRide ?? makeDemoRide({
        origin: "ميدان التحرير، القاهرة",
        destination: "مدينة نصر، القاهرة",
        proposedPrice: price,
        service: "city",
        vehicle: current.driverVehicle,
      });
      const offer: RideOffer = {
        id: "you-driver",
        driverName: current.user?.name || "أنت",
        rating: 5,
        vehicle: current.driverVehicle,
        price,
        etaMinutes: 3,
        trips: 0,
      };
      return {
        ...current,
        currentRide: { ...ride, offers: [...ride.offers.filter((item) => item.id !== offer.id), offer] },
        driverMode: true,
      };
      });
    },
    acceptDriverRequest: (price) => setState((current) => {
      const ride = current.currentRide ?? makeDemoRide({
        origin: "ميدان التحرير، القاهرة",
        destination: "مدينة نصر، القاهرة",
        proposedPrice: price,
        service: "city",
        vehicle: current.driverVehicle,
      });
      const acceptedOffer: RideOffer = {
        id: "you-driver",
        driverName: current.user?.name || "أنت",
        rating: 5,
        vehicle: current.driverVehicle,
        price,
        etaMinutes: 0,
        trips: 0,
      };
      const nextRide = ride.status === "searching"
        ? transitionRide({ ...ride, acceptedOffer, proposedPrice: price }, "driver_en_route")
        : { ...ride, acceptedOffer, proposedPrice: price };
      return { ...current, currentRide: nextRide, driverMode: true };
    }),
    activateCloudRideAsDriver: ({ request, rideId, driverName, vehicle, price }) => {
      const ride = makeDemoRide({
        origin: request.pickup_label,
        destination: request.destination_label,
        proposedPrice: price,
        service: (request.service_type as ServiceType) || "city",
        vehicle,
      });
      const acceptedOffer: RideOffer = { id: "you-driver", driverName, rating: 5, vehicle, price, etaMinutes: 3, trips: 0 };
      setState((current) => ({
        ...current,
        currentRide: { ...ride, id: `cloud-${request.id}`, cloudRequestId: request.id, cloudRideId: rideId, acceptedOffer, status: "driver_en_route" },
        driverMode: true,
      }));
    },
    advanceRide: () => {
      const currentRide = state.currentRide;
      if (!currentRide) return;
      const nextStatus = currentRide.status === "driver_en_route" ? "driver_arrived"
        : currentRide.status === "driver_arrived" ? "in_progress"
        : currentRide.status === "in_progress" ? "completed" : null;
      if (!nextStatus) return;
      const updated = transitionRide(currentRide, nextStatus);
      if (currentRide.cloudRideId) void updateCloudRideStatus(currentRide.cloudRideId, nextStatus);
      setState((current) => current.currentRide?.id === currentRide.id
        ? nextStatus === "completed"
          ? { ...current, currentRide: updated, history: [updated, ...current.history] }
          : { ...current, currentRide: updated }
        : current);
    },
    cancelRide: () => {
      const currentRide = state.currentRide;
      if (!currentRide || !["searching", "driver_en_route", "driver_arrived"].includes(currentRide.status)) return;
      if (currentRide.cloudRideId) void updateCloudRideStatus(currentRide.cloudRideId, "cancelled");
      else if (currentRide.cloudRequestId) void cancelCloudRideRequest(currentRide.cloudRequestId);
      const updated = transitionRide(currentRide, "cancelled");
      setState((current) => current.currentRide?.id === currentRide.id ? { ...current, currentRide: updated } : current);
    },
    rateRide: (rating) => setState((current) => ({
      ...current,
      currentRide: current.currentRide ? { ...current.currentRide, rating: Math.max(1, Math.min(5, rating)) } : null,
    })),
  }), [backend, hydrated, startupMessage, state]);

  return <MashwarakContext.Provider value={value}>{children}</MashwarakContext.Provider>;
}

export function useMashwarak(): MashwarakContextValue {
  const context = useContext(MashwarakContext);
  if (!context) throw new Error("useMashwarak must be used inside MashwarakProvider");
  return context;
}

export const DEMO_DRIVER_OFFER = DEMO_OFFERS[0];
