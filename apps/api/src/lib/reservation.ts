import { prisma } from "./prisma.js";
import { ApiError } from "./http.js";
import {
  addDays,
  isValidDate,
  minutesToHHMM,
  overlaps,
  todayInZone,
  weekdayOf,
} from "./time.js";

export const BOOKING_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  RESCHEDULED: "RESCHEDULED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
  COMPLETED: "COMPLETED",
} as const;

export const PAYMENT_STATUS = { UNPAID: "UNPAID", PAID: "PAID" } as const;

/** Jeda tetap 30 menit setelah layanan selesai sebelum bed dianggap tersedia kembali. */
export const BED_SPARE_MINUTES = 30;

export const BLOCKING_STATUSES = [
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.RESCHEDULED,
  BOOKING_STATUS.COMPLETED,
];

export async function getSettings() {
  const existing = await prisma.setting.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.setting.create({ data: { id: 1 } });
}

export async function generateReservationCode(): Promise<string> {
  const now = new Date();
  const stamp = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .replaceAll("-", "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 8; attempt += 1) {
    let suffix = "";
    for (let i = 0; i < 4; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    const code = `BPS-${stamp}-${suffix}`;
    const exists = await prisma.reservation.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new ApiError(500, "Gagal membuat kode reservasi. Coba lagi.", "CODE_GENERATION_FAILED");
}

type SlotInput = {
  date: string;
  startMinute: number;
  endMinute: number;
  therapistIds?: string[];
  bedId?: string | null;
  excludeReservationId?: string;
  requiredTherapists?: number;
  enforceTherapistCount?: boolean;
  allowPast?: boolean;
};

export type SlotCheck = {
  ok: boolean;
  errors: { field: string; message: string }[];
};

export async function checkSlot(input: SlotInput): Promise<SlotCheck> {
  const settings = await getSettings();
  const errors: { field: string; message: string }[] = [];
  const { date, startMinute, endMinute } = input;
  const therapistIds = input.therapistIds ?? [];

  if (!isValidDate(date)) {
    return { ok: false, errors: [{ field: "date", message: "Tanggal tidak valid." }] };
  }
  if (!input.allowPast && date < todayInZone()) {
    errors.push({ field: "date", message: "Tanggal reservasi tidak boleh di masa lalu." });
  }
  if (startMinute < settings.openMinute) {
    errors.push({
      field: "startMinute",
      message: `Reservasi paling awal ${minutesToHHMM(settings.openMinute)} WITA.`,
    });
  }
  if (endMinute > settings.closeMinute) {
    errors.push({
      field: "startMinute",
      message: `Reservasi harus selesai sebelum ${minutesToHHMM(settings.closeMinute)} WITA.`,
    });
  }
  if (endMinute <= startMinute) {
    errors.push({ field: "startMinute", message: "Waktu selesai harus setelah waktu mulai." });
  }

  if (input.enforceTherapistCount && input.requiredTherapists) {
    if (therapistIds.length !== input.requiredTherapists) {
      errors.push({
        field: "therapistIds",
        message: `Treatment ini membutuhkan tepat ${input.requiredTherapists} terapis.`,
      });
    }
  }
  if (new Set(therapistIds).size !== therapistIds.length) {
    errors.push({ field: "therapistIds", message: "Terapis tidak boleh dipilih dua kali." });
  }

  const blocking = await prisma.reservation.findMany({
    where: {
      date,
      status: { in: BLOCKING_STATUSES },
      ...(input.excludeReservationId ? { id: { not: input.excludeReservationId } } : {}),
    },
    select: {
      id: true,
      code: true,
      startMinute: true,
      endMinute: true,
      bedId: true,
      therapists: { select: { therapistId: true } },
    },
  });

  const buffer = settings.bufferMinutes;
  const bufferedStart = Math.max(0, startMinute - buffer);
  const bufferedEnd = endMinute + buffer;

  if (therapistIds.length > 0) {
    const therapists = await prisma.therapist.findMany({
      where: { id: { in: therapistIds } },
      include: {
        schedules: { where: { dayOfWeek: weekdayOf(date) } },
        timeOffs: { where: { date } },
      },
    });
    if (therapists.length !== therapistIds.length) {
      errors.push({ field: "therapistIds", message: "Ada terapis yang tidak ditemukan." });
    }
    const day = weekdayOf(date);
    for (const therapist of therapists) {
      if (!therapist.isActive) {
        errors.push({
          field: "therapistIds",
          message: `${therapist.name} sedang tidak aktif.`,
        });
        continue;
      }
      const schedule = therapist.schedules.find(
        (s) => s.startMinute <= startMinute && s.endMinute >= endMinute,
      );
      if (!schedule) {
        errors.push({
          field: "therapistIds",
          message: `${therapist.name} tidak memiliki jam kerja yang mencakup ${minutesToHHMM(startMinute)}–${minutesToHHMM(endMinute)} pada hari ini.`,
        });
      }
      const off = therapist.timeOffs.find((o) => {
        if (o.startMinute == null || o.endMinute == null) return true;
        return overlaps(startMinute, endMinute, o.startMinute, o.endMinute);
      });
      if (off) {
        errors.push({
          field: "therapistIds",
          message: `${therapist.name} tidak tersedia pada tanggal ini${off.reason ? ` (${off.reason})` : ""}.`,
        });
      }
      const clash = blocking.find(
        (r) =>
          r.therapists.some((t) => t.therapistId === therapist.id) &&
          overlaps(bufferedStart, bufferedEnd, r.startMinute, r.endMinute + buffer),
      );
      if (clash) {
        errors.push({
          field: "therapistIds",
          message: `${therapist.name} sudah memiliki reservasi ${clash.code} pada ${minutesToHHMM(clash.startMinute)}–${minutesToHHMM(clash.endMinute)}.`,
        });
      }
    }
  }

  if (input.bedId) {
    const bed = await prisma.bed.findUnique({ where: { id: input.bedId } });
    if (!bed) {
      errors.push({ field: "bedId", message: "Bed tidak ditemukan." });
    } else {
      const clash = blocking.find(
        (r) =>
          r.bedId === bed.id &&
          overlaps(startMinute, endMinute, r.startMinute, r.endMinute + BED_SPARE_MINUTES),
      );
      if (clash) {
        errors.push({
          field: "bedId",
          message: `${bed.name} sudah dipakai reservasi ${clash.code} pada ${minutesToHHMM(clash.startMinute)}–${minutesToHHMM(clash.endMinute)} (termasuk jeda ${BED_SPARE_MINUTES} menit).`,
        });
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

export async function getAvailability(params: {
  date: string;
  startMinute: number;
  endMinute: number;
  excludeReservationId?: string;
}) {
  const { date, startMinute, endMinute } = params;
  const settings = await getSettings();
  const day = weekdayOf(date);
  const buffer = settings.bufferMinutes;

  const [therapists, beds, blocking] = await Promise.all([
    prisma.therapist.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        schedules: { where: { dayOfWeek: day } },
        timeOffs: { where: { date } },
      },
    }),
    prisma.bed.findMany({ orderBy: { name: "asc" } }),
    prisma.reservation.findMany({
      where: {
        date,
        status: { in: BLOCKING_STATUSES },
        ...(params.excludeReservationId ? { id: { not: params.excludeReservationId } } : {}),
      },
      select: {
        id: true,
        code: true,
        startMinute: true,
        endMinute: true,
        bedId: true,
        therapists: { select: { therapistId: true } },
      },
    }),
  ]);

  const bufferedStart = Math.max(0, startMinute - buffer);
  const bufferedEnd = endMinute + buffer;

  const therapistOptions = therapists.map((t) => {
    const schedule = t.schedules.find(
      (s) => s.startMinute <= startMinute && s.endMinute >= endMinute,
    );
    const off = t.timeOffs.find((o) => {
      if (o.startMinute == null || o.endMinute == null) return true;
      return overlaps(startMinute, endMinute, o.startMinute, o.endMinute);
    });
    const clash = blocking.find((r) => r.therapists.some((x) => x.therapistId === t.id));
    const conflict =
      !!clash && overlaps(bufferedStart, bufferedEnd, clash.startMinute, clash.endMinute + buffer);
    let reason: string | null = null;
    if (!schedule) reason = "Di luar jam kerja";
    else if (off) reason = "Cuti / tidak tersedia";
    else if (conflict && clash) {
      reason = `Bentrok ${clash.code} · ${minutesToHHMM(clash.startMinute)}–${minutesToHHMM(clash.endMinute)}`;
    }
    return { id: t.id, name: t.name, available: reason === null, reason };
  });

  const bedOptions = beds.map((b) => {
    const clash = blocking.find(
      (r) =>
        r.bedId === b.id &&
        overlaps(startMinute, endMinute, r.startMinute, r.endMinute + BED_SPARE_MINUTES),
    );
    return {
      id: b.id,
      name: b.name,
      area: b.area,
      available: !clash,
      reason: clash
        ? `Dipakai ${clash.code} · ${minutesToHHMM(clash.startMinute)}–${minutesToHHMM(clash.endMinute)} + jeda ${BED_SPARE_MINUTES} menit`
        : null,
    };
  });

  return {
    therapists: therapistOptions,
    beds: bedOptions,
    settings: {
      openMinute: settings.openMinute,
      closeMinute: settings.closeMinute,
      bufferMinutes: settings.bufferMinutes,
    },
  };
}

export function assertSlot(check: SlotCheck) {
  if (!check.ok) {
    throw new ApiError(
      409,
      check.errors[0]?.message ?? "Jadwal tidak tersedia.",
      "SCHEDULE_CONFLICT",
      check.errors,
    );
  }
}

export function dateWindow(range: string, value: string): { from: string; to: string } {
  if (range === "week") {
    return { from: addDays(value, -6), to: value };
  }
  if (range === "month") {
    const from = `${value.slice(0, 8)}01`;
    const [y, m] = value.split("-").map(Number);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { from, to: `${value.slice(0, 8)}${String(last).padStart(2, "0")}` };
  }
  return { from: value, to: value };
}
