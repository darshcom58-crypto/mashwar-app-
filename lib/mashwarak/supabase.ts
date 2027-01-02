import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { IO_TIMEOUT_MS, withTimeout, withTimeoutFallback } from "@/lib/mashwarak/async-timeout";

export type BackendStatus = { mode: "demo" | "ready"; message: string; authReady?: boolean };
export type CloudRideRequest = {
  id: string;
  rider_id: string;
  pickup_label: string;
  destination_label: string;
  proposed_price: number;
  service_type: string;
  vehicle_type: string;
  scheduled_at?: string | null;
};

let supabase: SupabaseClient | null = null;
let status: BackendStatus = { mode: "demo", message: "وضع التجربة: لم تُضبط خدمة المزامنة." };
let initialization: Promise<BackendStatus> | null = null;

const boundedAuthStorage = {
  getItem: (key: string) => withTimeoutFallback(() => AsyncStorage.getItem(key), null),
  setItem: async (key: string, value: string) => {
    await withTimeoutFallback(() => AsyncStorage.setItem(key, value), undefined);
  },
  removeItem: async (key: string) => {
    await withTimeoutFallback(() => AsyncStorage.removeItem(key), undefined);
  },
};

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  const timer = setTimeout(() => controller.abort(), IO_TIMEOUT_MS);
  if (init?.signal?.aborted) controller.abort();
  else init?.signal?.addEventListener("abort", abortFromCaller, { once: true });
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    init?.signal?.removeEventListener("abort", abortFromCaller);
  }
};

function configuredValue(key: string): string {
  const processValue = typeof process !== "undefined"
    ? key === "EXPO_PUBLIC_SUPABASE_URL" ? process.env.EXPO_PUBLIC_SUPABASE_URL : process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
    : undefined;
  const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
  const extraKey = key.endsWith("_URL") ? "supabaseUrl" : "supabaseAnonKey";
  const extraValue = extra?.[extraKey];
  const raw = processValue || (typeof extraValue === "string" ? extraValue : "");
  const trimmed = raw.trim();
  if (/URL$/.test(key)) {
    const markdownUrl = trimmed.match(/https?:\/\/[^\s\])}>]+/i)?.[0];
    return (markdownUrl ?? trimmed.replace(/^[\s\[({<"'`]+|[\s\])}>"'`]+$/g, "")).replace(/[),.;]+$/g, "").trim();
  }
  return trimmed.replace(/^[\s\[({<"'`]+|[\s\])}>"'`]+$/g, "").trim();
}

function isSupportedPublicKey(value: string): boolean {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  return value.length >= 20 && !value.startsWith("sb_secret_") && !value.startsWith("sb_publishable_");
}

export function getSupabaseClient(): SupabaseClient | null { return supabase; }
export function getBackendStatus(): BackendStatus { return status; }

export function initializeSupabaseSafely(): Promise<BackendStatus> {
  if (initialization) return initialization;
  initialization = (async () => {
    try {
      const url = configuredValue("EXPO_PUBLIC_SUPABASE_URL");
      const anonKey = configuredValue("EXPO_PUBLIC_SUPABASE_ANON_KEY");
      if (!url || !anonKey) throw new Error("إعدادات Supabase غير متاحة؛ سيعمل التطبيق محلياً.");
      const parsed = new URL(url);
      if (!/^https?:$/.test(parsed.protocol) || parsed.hostname.length < 3 || !isSupportedPublicKey(anonKey)) {
        throw new Error("إعدادات Supabase غير صالحة.");
      }
      supabase = createClient(url, anonKey, {
        auth: { storage: boundedAuthStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
        global: { fetch: fetchWithTimeout },
        realtime: { params: { eventsPerSecond: 5 }, heartbeatIntervalMs: 25000, reconnectAfterMs: (tries) => Math.min(tries * 1000, 10000) },
      });
      status = { mode: "ready", message: "تم إعداد Supabase؛ جارٍ التحقق من الجلسة.", authReady: false };
      return status;
    } catch (error) {
      supabase = null;
      const reason = error instanceof Error ? error.message : "تعذر تهيئة المزامنة.";
      status = { mode: "demo", message: `وضع التجربة: ${reason}` };
      return status;
    }
  })();
  return initialization;
}

export async function ensureAnonymousSession(): Promise<string | null> {
  try {
    const userId = await withTimeout(async () => {
      const client = getSupabaseClient();
      if (!client) return null;
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      let resolvedId = sessionData.session?.user.id;
      if (!resolvedId) {
        const { data, error } = await client.auth.signInAnonymously();
        if (error) throw error;
        resolvedId = data.user?.id;
      }
      return resolvedId ?? null;
    }, "انتهت مهلة التحقق من الجلسة؛ سيُستخدم الوضع المحلي.");
    status = userId
      ? { mode: "ready", message: "المزامنة اللحظية مفعّلة.", authReady: true }
      : { mode: "ready", message: "Supabase متصل، لكن تسجيل الدخول المجهول غير مفعّل.", authReady: false };
    return userId ?? null;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذر فتح جلسة مزامنة.";
    status = { mode: "ready", message: `وضع محلي مؤقت: ${reason}`, authReady: false };
    return null;
  }
}

export async function saveUserProfile(input: { name: string; phone: string; role: "rider" | "driver"; avatarUri?: string }): Promise<void> {
  try {
    await withTimeout(async () => {
      const client = getSupabaseClient();
      if (!client) throw new Error("خدمة Supabase غير متاحة على هذا الجهاز.");
      const userId = await ensureAnonymousSession();
      if (!userId) throw new Error("تعذر إنشاء جلسة مستخدم حالياً.");
      let avatarUrl: string | null = input.avatarUri ?? null;
      if (input.avatarUri?.startsWith("file://") || input.avatarUri?.startsWith("content://")) {
        try {
          const response = await fetchWithTimeout(input.avatarUri);
          const file = await response.blob();
          const extension = input.avatarUri.toLowerCase().split("?")[0].split(".").pop() || "jpg";
          const contentType = file.type || (extension === "png" ? "image/png" : "image/jpeg");
          const objectPath = `${userId}/avatar.${extension}`;
          const { error: uploadError } = await client.storage.from("avatars").upload(objectPath, file, { contentType, upsert: true });
          if (uploadError) throw uploadError;
          avatarUrl = client.storage.from("avatars").getPublicUrl(objectPath).data.publicUrl;
        } catch (error) {
          const reason = error instanceof Error ? error.message : "تعذر رفع الصورة الشخصية.";
          status = { mode: "ready", message: `تعذر رفع الصورة للسحابة، وسيبقى الملف محلياً: ${reason}`, authReady: true };
          avatarUrl = null;
        }
      }
      const { error } = await client.from("users").upsert({
        id: userId,
        display_name: input.name.trim(),
        phone: input.phone,
        role: input.role,
        avatar_url: avatarUrl,
      }, { onConflict: "id" });
      if (error) throw error;
      status = { mode: "ready", message: "تم حفظ الملف الشخصي في Supabase.", authReady: true };
    }, "انتهت مهلة مزامنة الملف الشخصي؛ سيُحفظ الحساب محلياً.");
  } catch (error) {
    status = { mode: "ready", message: "تعذرت مزامنة الملف الشخصي الآن؛ سيبقى الحساب محفوظاً على الجهاز.", authReady: false };
    throw error;
  }
}

export async function createCloudRideRequest(input: {
  origin: string; destination: string; proposedPrice: number; service: string; vehicle: string; riderName: string; scheduledAt?: string;
}): Promise<string | null> {
  try {
    const client = getSupabaseClient();
    const riderId = await ensureAnonymousSession();
    if (!client || !riderId) return null;
    const { error: userError } = await client.from("users").upsert(
      { id: riderId, display_name: input.riderName, role: "rider" }, { onConflict: "id" },
    );
    if (userError) throw userError;
    const { data, error } = await client.from("ride_requests").insert({
      rider_id: riderId,
      pickup_label: input.origin,
      destination_label: input.destination,
      proposed_price: input.proposedPrice,
      service_type: input.service,
      vehicle_type: input.vehicle,
      scheduled_at: input.scheduledAt ?? null,
      status: "searching",
    }).select("id").single();
    if (error) throw error;
    return data.id as string;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر إرسال الطلب إلى Supabase.";
    status = { mode: "ready", message: `المزامنة غير متاحة الآن: ${reason}`, authReady: false };
    return null;
  }
}

export async function submitRiderCounterOffer(requestId: string, price: number): Promise<boolean> {
  try {
    const client = getSupabaseClient();
    const riderId = await ensureAnonymousSession();
    if (!client || !riderId) return false;
    const { data, error } = await client.from("ride_requests")
      .update({ proposed_price: price })
      .eq("id", requestId).eq("rider_id", riderId).eq("status", "searching")
      .select("id").maybeSingle();
    if (error) throw error;
    return !!data?.id;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر إرسال العرض المضاد.";
    status = { mode: "ready", message: `لم تتم مزامنة العرض المضاد: ${reason}`, authReady: false };
    return false;
  }
}

export function subscribeToRideOffers(
  requestId: string,
  onOffer: (offer: { id: string; driverName: string; price: number; etaMinutes: number; rating: number; vehicle: string }) => void,
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => undefined;
  try {
    const channel = client.channel(`ride-offers-${requestId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "ride_offers", filter: `ride_request_id=eq.${requestId}` },
      ({ new: row }) => {
        try {
          const item = row as Record<string, unknown>;
          onOffer({ id: String(item.id), driverName: String(item.driver_name ?? "سائق قريب"), price: Number(item.offered_price ?? 0), etaMinutes: Number(item.eta_minutes ?? 5), rating: Number(item.driver_rating ?? 5), vehicle: String(item.vehicle_type ?? "car") });
        } catch { /* Ignore malformed realtime payloads. */ }
      },
    ).subscribe();
    return () => { try { void client.removeChannel(channel).catch(() => undefined); } catch { /* Best effort cleanup. */ } };
  } catch { return () => undefined; }
}

export function subscribeToRideState(requestId: string, onStatus: (status: string, rideId: string) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => undefined;
  try {
    const channel = client.channel(`ride-state-${requestId}`).on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "rides", filter: `ride_request_id=eq.${requestId}` },
      ({ new: row }) => {
        try { const item = row as Record<string, unknown>; if (typeof item.status === "string") onStatus(item.status, String(item.id ?? "")); }
        catch { /* Ignore malformed realtime payloads. */ }
      },
    ).subscribe();
    return () => { try { void client.removeChannel(channel).catch(() => undefined); } catch { /* Best effort cleanup. */ } };
  } catch { return () => undefined; }
}

export async function fetchOpenRideRequests(displayName: string, vehicle: string): Promise<CloudRideRequest[]> {
  try {
    const client = getSupabaseClient();
    const userId = await ensureAnonymousSession();
    if (!client || !userId) return [];
    const { error: profileError } = await client.from("users").upsert(
      { id: userId, display_name: displayName || "سائق مشوارك", role: "driver", vehicle_type: vehicle },
      { onConflict: "id" },
    );
    if (profileError) throw profileError;
    const { data, error } = await client.from("ride_requests")
      .select("id,rider_id,pickup_label,destination_label,proposed_price,service_type,vehicle_type,scheduled_at")
      .eq("status", "searching").order("created_at", { ascending: false }).limit(10);
    if (error) throw error;
    return (data ?? []) as CloudRideRequest[];
  } catch {
    return [];
  }
}

export function subscribeToOpenRideRequests(onRequest: (request: CloudRideRequest) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => undefined;
  try {
  const channel = client.channel("open-ride-requests").on(
    "postgres_changes", { event: "*", schema: "public", table: "ride_requests" }, ({ new: row }) => {
      const item = row as Record<string, unknown>;
      if (item.status !== "searching") return;
      try { onRequest({
        id: String(item.id), rider_id: String(item.rider_id), pickup_label: String(item.pickup_label ?? ""),
        destination_label: String(item.destination_label ?? ""), proposed_price: Number(item.proposed_price ?? 0),
            service_type: String(item.service_type ?? "city"), vehicle_type: String(item.vehicle_type ?? "car"),
            scheduled_at: typeof item.scheduled_at === "string" ? item.scheduled_at : null,
      }); } catch { /* Ignore malformed realtime payloads. */ }
    },
  ).subscribe();
  return () => { try { void client.removeChannel(channel).catch(() => undefined); } catch { /* Best effort cleanup. */ } };
  } catch { return () => undefined; }
}

export async function submitDriverOffer(input: { requestId: string; displayName: string; vehicle: string; price: number }): Promise<string | null> {
  try {
    const client = getSupabaseClient();
    const driverId = await ensureAnonymousSession();
    if (!client || !driverId) return null;
    const { error: profileError } = await client.from("users").upsert(
      { id: driverId, display_name: input.displayName || "سائق مشوارك", role: "driver", vehicle_type: input.vehicle },
      { onConflict: "id" },
    );
    if (profileError) throw profileError;
    const { data: profile } = await client.from("users").select("rating").eq("id", driverId).maybeSingle();
    const { data, error } = await client.from("ride_offers").upsert({
      ride_request_id: input.requestId, driver_id: driverId,
      driver_name: input.displayName || "سائق مشوارك", driver_rating: Number(profile?.rating ?? 5),
      vehicle_type: input.vehicle, offered_price: input.price, eta_minutes: 5, status: "offered",
    }, { onConflict: "ride_request_id,driver_id" }).select("id").single();
    if (error) throw error;
    return data.id as string;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر إرسال عرض السائق.";
    status = { mode: "ready", message: `تعذّر إرسال العرض: ${reason}`, authReady: false };
    return null;
  }
}

export async function acceptCloudRideOffer(input: { requestId: string; offerId: string; price: number }): Promise<string | null> {
  try {
    const client = getSupabaseClient();
    const riderId = await ensureAnonymousSession();
    if (!client || !riderId) return null;
    const { data: offer, error: offerError } = await client.from("ride_offers").select("driver_id").eq("id", input.offerId).single();
    if (offerError) throw offerError;
    const { error: acceptedError } = await client.from("ride_offers").update({ status: "accepted" }).eq("id", input.offerId);
    if (acceptedError) throw acceptedError;
    const { data: ride, error } = await client.from("rides").insert({
      ride_request_id: input.requestId, rider_id: riderId, driver_id: offer.driver_id,
      final_price: input.price, status: "driver_en_route",
    }).select("id").single();
    if (error) throw error;
    await client.from("ride_requests").update({ status: "accepted" }).eq("id", input.requestId);
    return ride.id as string;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر تأكيد الرحلة.";
    status = { mode: "ready", message: `تعذّر حفظ القبول في Supabase: ${reason}`, authReady: false };
    return null;
  }
}

export async function acceptCloudRideRequest(input: {
  request: CloudRideRequest; displayName: string; vehicle: string; price: number;
}): Promise<{ rideId: string; driverId: string } | null> {
  try {
    const client = getSupabaseClient();
    const driverId = await ensureAnonymousSession();
    if (!client || !driverId) return null;
    const { error: profileError } = await client.from("users").upsert(
      { id: driverId, display_name: input.displayName || "سائق مشوارك", role: "driver", vehicle_type: input.vehicle },
      { onConflict: "id" },
    );
    if (profileError) throw profileError;
    const { error: offerError } = await client.from("ride_offers").upsert({
      ride_request_id: input.request.id, driver_id: driverId,
      driver_name: input.displayName || "سائق مشوارك", driver_rating: 5,
      vehicle_type: input.vehicle, offered_price: input.price, eta_minutes: 3, status: "accepted",
    }, { onConflict: "ride_request_id,driver_id" });
    if (offerError) throw offerError;
    const { data: ride, error } = await client.from("rides").insert({
      ride_request_id: input.request.id, rider_id: input.request.rider_id,
      driver_id: driverId, final_price: input.price, status: "driver_en_route",
    }).select("id").single();
    if (error) throw error;
    await client.from("ride_requests").update({ status: "accepted" }).eq("id", input.request.id);
    return { rideId: ride.id as string, driverId };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر قبول الطلب.";
    status = { mode: "ready", message: `تعذّر قبول الطلب في Supabase: ${reason}`, authReady: false };
    return null;
  }
}

export async function updateCloudRideStatus(rideId: string, nextStatus: string): Promise<void> {
  try {
    const client = getSupabaseClient();
    if (!client) return;
    const values: Record<string, unknown> = { status: nextStatus };
    if (nextStatus === "in_progress") values.started_at = new Date().toISOString();
    if (nextStatus === "completed") values.completed_at = new Date().toISOString();
    const { error } = await client.from("rides").update(values).eq("id", rideId);
    if (error) throw error;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "تعذّر تحديث حالة الرحلة.";
    status = { mode: "ready", message: `المزامنة غير متاحة الآن: ${reason}`, authReady: false };
  }
}

export async function cancelCloudRideRequest(requestId: string): Promise<void> {
  try {
    const client = getSupabaseClient();
    if (!client) return;
    const { error } = await client.from("ride_requests").update({ status: "cancelled" }).eq("id", requestId);
    if (error) throw error;
  } catch {
    status = { mode: "ready", message: "تعذّر مزامنة إلغاء الطلب؛ بقي محفوظًا على هذا الجهاز.", authReady: false };
  }
}
