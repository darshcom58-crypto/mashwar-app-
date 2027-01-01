export const IO_TIMEOUT_MS = 3500;

export function withTimeout<T>(
  operation: () => T | PromiseLike<T>,
  message = "انتهت مهلة الاتصال.",
  timeoutMs = IO_TIMEOUT_MS,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(message));
    }, timeoutMs);

    Promise.resolve()
      .then(operation)
      .then(
        (value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(error);
        },
      );
  });
}

export async function withTimeoutFallback<T>(
  operation: () => T | PromiseLike<T>,
  fallback: T,
  timeoutMs = IO_TIMEOUT_MS,
): Promise<T> {
  try {
    return await withTimeout(operation, "انتهت مهلة العملية؛ استُخدم الوضع المحلي.", timeoutMs);
  } catch {
    return fallback;
  }
}
