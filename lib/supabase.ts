import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const publicKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

function isValidProjectUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.endsWith("supabase.co");
  } catch {
    return false;
  }
}

export const supabaseConfigured = Boolean(projectUrl && publicKey && isValidProjectUrl(projectUrl));
export const supabaseConfigMessage = !projectUrl || !publicKey
  ? "أضف عنوان Supabase ومفتاح العميل العام إلى إعدادات البناء."
  : !isValidProjectUrl(projectUrl)
    ? "عنوان مشروع Supabase غير صالح."
    : "";

async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const parentSignal = init?.signal;
  const abortFromParent = () => controller.abort(parentSignal?.reason);
  if (parentSignal?.aborted) abortFromParent();
  else parentSignal?.addEventListener("abort", abortFromParent, { once: true });
  const timer = setTimeout(() => controller.abort(new Error("انتهت مهلة الاتصال")), 10_000);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener("abort", abortFromParent);
  }
}

let client: any = null;
if (supabaseConfigured) {
  try {
    client = createClient(projectUrl, publicKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      global: { fetch: fetchWithTimeout },
    });
  } catch {
    client = null;
  }
}

export const supabase: any = client;

export async function withTimeout<T>(promise: PromiseLike<T>, milliseconds = 8_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("تأخر الاتصال بالخدمة. حاول مرة أخرى.")), milliseconds);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
