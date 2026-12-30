export type Vehicle = "car" | "tuktuk" | "microbus" | "motorcycle";
export type RideStatus = "searching" | "driver_on_way" | "arrived" | "in_progress" | "completed" | "cancelled";

export const VEHICLES: Record<Vehicle, { label: string; icon: string; base: number; perKm: number }> = {
  car: { label: "ملاكي", icon: "🚘", base: 18, perKm: 9 },
  tuktuk: { label: "توك توك", icon: "🛺", base: 10, perKm: 5 },
  microbus: { label: "ميكروباص", icon: "🚐", base: 8, perKm: 4 },
  motorcycle: { label: "موتوسيكل", icon: "🏍️", base: 12, perKm: 6 },
};

export const STATUS_STEPS: Array<{ status: RideStatus; label: string }> = [
  { status: "driver_on_way", label: "السائق في الطريق إليك" },
  { status: "arrived", label: "السائق وصل" },
  { status: "in_progress", label: "بدأت الرحلة" },
  { status: "completed", label: "انتهت الرحلة" },
];

export function estimateFare(distanceKm: number, vehicle: Vehicle): number {
  const safeDistance = Number.isFinite(distanceKm) ? Math.max(0.5, distanceKm) : 0.5;
  const info = VEHICLES[vehicle];
  return Math.max(10, Math.round((info.base + safeDistance * info.perKm) / 5) * 5);
}

export function calculateDistanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function isValidCounterOffer(value: number, passengerFare: number): boolean {
  return Number.isFinite(value) && value >= 10 && value <= Math.max(5000, passengerFare * 5);
}

export function nextRideStatus(status: RideStatus): RideStatus {
  const sequence: RideStatus[] = ["driver_on_way", "arrived", "in_progress", "completed"];
  const current = sequence.indexOf(status);
  if (current < 0 || current === sequence.length - 1) return status;
  return sequence[current + 1];
}

export const formatEgp = (amount: number) => `${Math.round(amount).toLocaleString("ar-EG")} ج.م`;
