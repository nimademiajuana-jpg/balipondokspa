import { cookies } from "next/headers";
import type { AuthUser, Reservation, Service, Settings } from "./types";
import type { Lang } from "./i18n";

const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get("bps_lang")?.value === "en" ? "en" : "id";
}

async function serverFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cookieStore = await cookies();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      cookie: cookieStore.toString(),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`API ${response.status} pada ${path}`);
  }
  return (await response.json()) as T;
}

export async function getMe(): Promise<AuthUser | null> {
  try {
    const data = await serverFetch<{ user: AuthUser | null }>("/api/auth/me");
    return data.user;
  } catch {
    return null;
  }
}

export async function getServices(): Promise<Service[]> {
  const data = await serverFetch<{ services: Service[] }>("/api/services");
  return data.services;
}

export async function getPublicSettings(): Promise<Settings> {
  const data = await serverFetch<{ settings: Settings }>("/api/settings");
  return data.settings;
}

export async function getMyReservations(): Promise<Reservation[]> {
  const data = await serverFetch<{ reservations: Reservation[] }>("/api/my/reservations");
  return data.reservations;
}

export { serverFetch, API_URL };
