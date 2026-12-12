import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma.js";
import { addDays, minutesToHHMM, nowMinutesInZone, todayInZone } from "./time.js";

type Client = Prisma.TransactionClient | typeof prisma;

export type NotificationInput = {
  recipientRole: "ADMIN" | "CUSTOMER";
  userId?: string | null;
  reservationId?: string | null;
  reservationCode?: string | null;
  type: string;
  title: string;
  message: string;
  dedupeKey?: string | null;
};

export async function createNotification(client: Client, data: NotificationInput) {
  try {
    await client.notification.create({
      data: {
        recipientRole: data.recipientRole,
        userId: data.userId ?? null,
        reservationId: data.reservationId ?? null,
        reservationCode: data.reservationCode ?? null,
        type: data.type,
        title: data.title,
        message: data.message,
        dedupeKey: data.dedupeKey ?? null,
      },
    });
  } catch (error) {
    // A duplicate dedupeKey must never break the business transaction.
    if (error instanceof Error && error.message.includes("Unique constraint")) return;
    throw error;
  }
}

type ReservationLike = {
  id: string;
  code: string;
  customerId: string | null;
  guestName: string;
  date: string;
  startMinute: number;
  endMinute: number;
};

/** Creates an admin notification and, when the booking belongs to a member, a customer notification. */
export async function notifyReservation(
  client: Client,
  reservation: ReservationLike,
  type: string,
  title: string,
  adminMessage: string,
  customerMessage?: string,
) {
  await createNotification(client, {
    recipientRole: "ADMIN",
    reservationId: reservation.id,
    reservationCode: reservation.code,
    type,
    title,
    message: adminMessage,
  });
  if (reservation.customerId) {
    await createNotification(client, {
      recipientRole: "CUSTOMER",
      userId: reservation.customerId,
      reservationId: reservation.id,
      reservationCode: reservation.code,
      type,
      title,
      message: customerMessage ?? adminMessage,
    });
  }
}

/**
 * Creates in-app reminders that are due. Uses a unique dedupe key so repeated
 * polling does not create duplicates. No external messaging is attempted.
 */
export async function ensureReminders(session: { id: string; role: "ADMIN" | "CUSTOMER" }) {
  const today = todayInZone();
  const tomorrow = addDays(today, 1);
  const now = nowMinutesInZone();

  if (session.role === "ADMIN") {
    const reservations = await prisma.reservation.findMany({
      where: {
        OR: [
          { date: tomorrow, status: { in: ["CONFIRMED", "RESCHEDULED", "PENDING"] } },
          {
            date: today,
            status: { in: ["CONFIRMED", "RESCHEDULED"] },
            startMinute: { gt: now, lte: now + 180 },
          },
        ],
      },
      select: {
        id: true,
        code: true,
        guestName: true,
        date: true,
        startMinute: true,
        endMinute: true,
        status: true,
        service: { select: { name: true } },
      },
      take: 40,
    });

    const rows = reservations.map((r) => {
      const pending = r.status === "PENDING";
      const when = r.date === today ? "hari ini" : "besok";
      return {
        recipientRole: "ADMIN",
        userId: null,
        reservationId: r.id,
        reservationCode: r.code,
        type: "REMINDER",
        title: pending ? `Konfirmasi dibutuhkan ${when}` : `Pengingat jadwal ${when}`,
        message: pending
          ? `${r.guestName} · ${r.service.name} · ${minutesToHHMM(r.startMinute)} WITA masih menunggu konfirmasi terapis dan bed.`
          : `${r.guestName} · ${r.service.name} · ${minutesToHHMM(r.startMinute)}–${minutesToHHMM(r.endMinute)} WITA.`,
        dedupeKey: `reminder:admin:${r.id}:${r.date}`,
        isRead: false,
      };
    });

    if (rows.length > 0) {
      await prisma.notification.createMany({ data: rows, skipDuplicates: true });
    }
    return;
  }

  const reservations = await prisma.reservation.findMany({
    where: {
      customerId: session.id,
      OR: [
        { date: tomorrow, status: { in: ["CONFIRMED", "RESCHEDULED"] } },
        {
          date: today,
          status: { in: ["CONFIRMED", "RESCHEDULED"] },
          startMinute: { gt: now, lte: now + 180 },
        },
      ],
    },
    select: {
      id: true,
      code: true,
      guestName: true,
      date: true,
      startMinute: true,
      endMinute: true,
      service: { select: { name: true } },
    },
    take: 20,
  });

  const rows = reservations.map((r) => ({
    recipientRole: "CUSTOMER",
    userId: session.id,
    reservationId: r.id,
    reservationCode: r.code,
    type: "REMINDER",
    title: r.date === today ? "Jadwal Anda hari ini" : "Pengingat jadwal besok",
    message: `${r.service.name} · ${minutesToHHMM(r.startMinute)}–${minutesToHHMM(r.endMinute)} WITA. Datang 10 menit sebelum jadwal.`,
    dedupeKey: `reminder:customer:${session.id}:${r.id}:${r.date}`,
    isRead: false,
  }));

  if (rows.length > 0) {
    await prisma.notification.createMany({ data: rows, skipDuplicates: true });
  }
}
