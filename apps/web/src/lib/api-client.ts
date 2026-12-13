import { t } from "./i18n";
import { isDemoMode } from "./demo-mode";
import { DemoApiError, demoFetch } from "./demo-api";

export type ApiErrorDetail = { field?: string; path?: string; message: string };

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: ApiErrorDetail[];

  constructor(message: string, status = 500, code?: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  fieldError(field: string) {
    return this.details?.find((d) => (d.path ?? d.field) === field)?.message;
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isDemoMode()) {
    try {
      return await demoFetch<T>(path, options);
    } catch (error) {
      if (error instanceof DemoApiError) throw new ApiClientError(error.message, error.status);
      throw error;
    }
  }

  const response = await fetch(path, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const payload = (data ?? {}) as { error?: string; code?: string; details?: ApiErrorDetail[] };
    throw new ApiClientError(
      payload.error ?? "Permintaan gagal. Silakan coba lagi.",
      response.status,
      payload.code,
      payload.details,
    );
  }

  return data as T;
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiClientError) return t(error.message);
  if (error instanceof TypeError && /fetch failed|failed to fetch|networkerror|load failed/i.test(error.message)) {
    return t("Server reservasi tidak dapat dijangkau. Periksa koneksi Anda atau hubungi admin spa.");
  }
  if (error instanceof Error) return t(error.message);
  return t("Terjadi kesalahan. Silakan coba lagi.");
}
