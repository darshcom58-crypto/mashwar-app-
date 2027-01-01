export type ServiceType = "city" | "travel" | "delivery" | "cargo" | "prebook";
export type VehicleType = "car" | "tuktuk" | "minibus" | "motorcycle";
export type RideStatus =
  | "searching"
  | "driver_en_route"
  | "driver_arrived"
  | "in_progress"
  | "completed"
  | "cancelled";

export type UserProfile = { name: string; phone: string; role: "rider" | "driver"; avatarUri?: string };
export type RideOffer = {
  id: string;
  driverName: string;
  rating: number;
  vehicle: VehicleType;
  price: number;
  etaMinutes: number;
  trips: number;
};
export type Ride = {
  id: string;
  origin: string;
  destination: string;
  proposedPrice: number;
  service: ServiceType;
  vehicle: VehicleType;
  status: RideStatus;
  offers: RideOffer[];
  acceptedOffer?: RideOffer;
  cloudRequestId?: string;
  cloudRideId?: string;
  rating?: number;
  createdAt: number;
  scheduledAt?: string;
};

export const SERVICES: { id: ServiceType; title: string; subtitle: string; icon: string }[] = [
  { id: "city", title: "رحلات المدينة", subtitle: "تنقّل داخل مدينتك", icon: "navigate" },
  { id: "travel", title: "سفر", subtitle: "بين المدن", icon: "bus" },
  { id: "delivery", title: "توصيل", subtitle: "مندوب يوصل طلبك", icon: "cube" },
  { id: "cargo", title: "شحن", subtitle: "للأغراض الكبيرة", icon: "archive" },
  { id: "prebook", title: "حجز مسبق", subtitle: "حدد موعد مشوارك", icon: "calendar" },
];

export const VEHICLES: { id: VehicleType; title: string; icon: string }[] = [
  { id: "car", title: "ملاكي", icon: "car-sport" },
  { id: "tuktuk", title: "توك توك", icon: "car" },
  { id: "minibus", title: "ميكروباص", icon: "bus" },
  { id: "motorcycle", title: "موتوسيكل", icon: "bicycle" },
];

export const STATUS_LABELS: Record<RideStatus, string> = {
  searching: "نبحث عن سائق",
  driver_en_route: "السائق في الطريق إليك",
  driver_arrived: "السائق وصل",
  in_progress: "الرحلة بدأت",
  completed: "انتهت الرحلة",
  cancelled: "أُلغيت الرحلة",
};

export const DEMO_OFFERS: RideOffer[] = [
  { id: "driver-1", driverName: "محمود السيد", rating: 4.9, vehicle: "car", price: 95, etaMinutes: 4, trips: 1260 },
  { id: "driver-2", driverName: "أحمد حسن", rating: 4.8, vehicle: "car", price: 105, etaMinutes: 3, trips: 842 },
  { id: "driver-3", driverName: "كريم علي", rating: 4.7, vehicle: "motorcycle", price: 80, etaMinutes: 6, trips: 518 },
];

const ALLOWED_TRANSITIONS: Record<RideStatus, RideStatus[]> = {
  searching: ["driver_en_route", "cancelled"],
  driver_en_route: ["driver_arrived", "cancelled"],
  driver_arrived: ["in_progress", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
};

export function canTransition(from: RideStatus, to: RideStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionRide(ride: Ride, next: RideStatus): Ride {
  if (!canTransition(ride.status, next)) {
    throw new Error(`انتقال غير مسموح: ${ride.status} → ${next}`);
  }
  return { ...ride, status: next };
}

export function adjustOffer(price: number, delta: number): number {
  return Math.max(0, Math.round(price + delta));
}

export function haversineKm(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(destination.latitude - origin.latitude);
  const dLon = radians(destination.longitude - origin.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(origin.latitude)) *
      Math.cos(radians(destination.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function makeDemoRide(input: {
  origin: string;
  destination: string;
  proposedPrice: number;
  service: ServiceType;
  vehicle: VehicleType;
  scheduledAt?: string;
}): Ride {
  return {
    ...input,
    id: `ride-${Date.now()}`,
    status: "searching",
    offers: DEMO_OFFERS.map((offer) => ({ ...offer })),
    createdAt: Date.now(),
  };
}
