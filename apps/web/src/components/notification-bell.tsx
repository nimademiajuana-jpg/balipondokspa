"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Ban,
  Bell,
  CalendarClock,
  CalendarPlus,
  CheckCheck,
  CheckCircle2,
  CreditCard,
  X,
  XCircle,
} from "lucide-react";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { NotificationItem } from "@/lib/types";
import { cn, formatDateTimeID } from "@/lib/utils";
import { toast } from "sonner";

const ICONS: Record<string, typeof Bell> = {
  NEW_RESERVATION: CalendarPlus,
  CONFIRMED: CheckCircle2,
  COMPLETED: CheckCircle2,
  RESCHEDULED: CalendarClock,
  REJECTED: XCircle,
  CANCELLED: Ban,
  PAYMENT: CreditCard,
  REMINDER: Bell,
};

export function NotificationBell({
  role,
  className,
}: {
  role: "ADMIN" | "CUSTOMER";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const loadedRef = useRef(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const data = await apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>(
        "/api/notifications?limit=20",
      );
      setItems(data.notifications);
      setUnread(data.unreadCount);
      loadedRef.current = true;
    } catch (error) {
      if (!quiet) toast.error(errorMessage(error));
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
    const timer = setInterval(() => void load(true), 60_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  async function markAll() {
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnread(0);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function markRead(item: NotificationItem) {
    if (item.isRead) return;
    try {
      await apiFetch(`/api/notifications/${item.id}/read`, { method: "POST" });
      setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)));
      setUnread((count) => Math.max(0, count - 1));
    } catch {
      /* non-blocking */
    }
  }

  const target = role === "ADMIN" ? "/admin/reservasi" : "/akun";

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-10 w-10 items-center justify-center rounded-md text-muted transition-colors hover:bg-bg hover:text-fg"
        aria-label={`Notifikasi${unread > 0 ? `, ${unread} belum dibaca` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 ? (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Tutup panel notifikasi"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <p className="text-[13px] font-semibold text-fg">Notifikasi</p>
                <p className="text-[10px] text-muted">
                  {role === "ADMIN" ? "Aktivitas reservasi & pengingat operasional" : "Perubahan pada reservasi Anda"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {unread > 0 ? (
                  <button
                    type="button"
                    onClick={markAll}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold text-brand hover:bg-bg"
                  >
                    <CheckCheck className="h-3 w-3" /> Tandai dibaca
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup notifikasi"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-bg hover:text-fg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto">
              {loading && items.length === 0 ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="skeleton h-14 rounded" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Bell className="mx-auto h-5 w-5 text-muted/50" />
                  <p className="mt-2 text-[12px] text-muted">Belum ada notifikasi.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {items.map((item) => {
                    const Icon = ICONS[item.type] ?? Bell;
                    return (
                      <li key={item.id}>
                        <Link
                          href={target}
                          onClick={() => {
                            void markRead(item);
                            setOpen(false);
                          }}
                          className={cn(
                            "flex gap-2.5 px-4 py-3 transition-colors hover:bg-bg/70",
                            !item.isRead ? "bg-accent-soft/25" : "",
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                              item.type === "CANCELLED" || item.type === "REJECTED"
                                ? "border-danger/20 bg-danger-soft text-danger"
                                : item.type === "REMINDER"
                                  ? "border-warning/30 bg-warning-soft text-[#7a5a12]"
                                  : "border-success/20 bg-success-soft text-success",
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-semibold text-fg">
                              {item.title}
                              {!item.isRead ? <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" /> : null}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">{item.message}</p>
                            <p className="mt-1 text-[10px] text-muted/80">
                              {item.reservationCode ? `${item.reservationCode} · ` : ""}
                              {formatDateTimeID(item.createdAt)} WITA
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-line bg-bg/60 px-4 py-2 text-[10px] leading-relaxed text-muted">
              Notifikasi dalam sistem. WhatsApp/SMS/email belum dikonfigurasi.
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
