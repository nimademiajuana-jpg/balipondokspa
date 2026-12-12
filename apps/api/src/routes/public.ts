import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { ApiError, asyncHandler } from "../lib/http.js";
import { currentUser } from "../lib/auth.js";
import { generateReservationCode, getSettings, checkSlot, assertSlot, BLOCKING_STATUSES, BED_SPARE_MINUTES } from "../lib/reservation.js";
import { reservationInclude } from "../lib/include.js";
import { isValidDate, minutesToHHMM, todayInZone, weekdayOf, overlaps } from "../lib/time.js";import { normalizePhone, phonesMatch } from "../lib/phone.js";
import { bookingLimiter } from "../lib/rate-limit.js";
import { withKeyLock } from "../lib/lock.js";
import { notifyReservation } from "../lib/notifications.js";

export const publicRouter = Router();

publicRouter.get(
  "/services",
  asyncHandler(async (_req, res) => {
    const services = await prisma.service.findMany({
      where: { isActive: true },
      orderBy: [{ category: "asc" }, { price: "asc" }],
    });
    res.json({ services });
  }),
);

publicRouter.get(
  "/settings",
  asyncHandler(async (_req, res) => {
    const s = await getSettings();
    res.json({
      settings: {
        spaName: s.spaName,
        address: s.address,
        phone: s.phone,
        email: s.email,
        mapsUrl: s.mapsUrl,
        openMinute: s.openMinute,
        closeMinute: s.closeMinute,
        bufferMinutes: s.bufferMinutes,
        cancellationCutoffHours: s.cancellationCutoffHours,
        demoMode: s.demoMode,
      },
    });
  }),
);

const createSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  phone: z.string().trim().min(8, "Nomor WhatsApp minimal 8 digit.").max(24),
  email: z.string().trim().email("Format email tidak valid.").max(120).optional().or(z.literal("")),
  serviceId: z.string().min(1, "Pilih treatment terlebih dahulu."),
  date: z.string().refine(isValidDate, "Tanggal tidak valid."),
  startMinute: z.number().int().min(0).max(1439),
  guests: z.number().int().min(1).max(10),
  nationality: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

publicRouter.post(
  "/reservations",
  bookingLimiter,
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
    if (!service || !service.isActive) {
      throw new ApiError(404, "Treatment tidak tersedia.", "SERVICE_NOT_FOUND");
    }
    const endMinute = data.startMinute + service.durationMinutes;
    const check = await checkSlot({
      date: data.date,
      startMinute: data.startMinute,
      endMinute,
    });
    assertSlot(check);

    const settings = await getSettings();
    const session = currentUser(req);
    const code = await generateReservationCode();
    const totalAmount = service.price * data.guests;
    let nationality = data.nationality?.trim() || null;
    if (!nationality && session?.role === "CUSTOMER") {
      const profile = await prisma.customerProfile.findUnique({ where: { userId: session.id } });
      nationality = profile?.nationality ?? null;
    }

    const reservation = await withKeyLock(`booking:${data.date}`, () =>
      prisma.$transaction(async (tx) => {
      const [beds, bedBlocks] = await Promise.all([
        tx.bed.findMany({ orderBy: { name: "asc" } }),
        tx.reservation.findMany({
          where: {
            date: data.date,
            status: { in: BLOCKING_STATUSES },
            bedId: { not: null },
          },
          select: { bedId: true, startMinute: true, endMinute: true },
        }),
      ]);
      const freeBed = beds.find(
        (bed) =>
          !bedBlocks.some(
            (r) =>
              r.bedId === bed.id &&
              overlaps(data.startMinute, endMinute, r.startMinute, r.endMinute + BED_SPARE_MINUTES),
          ),
      );
      if (!freeBed) {
        throw new ApiError(
          409,
          `Semua bed terpakai pada jadwal ini, termasuk jeda ${BED_SPARE_MINUTES} menit setelah layanan. Silakan pilih jam lain.`,
          "NO_BED",
        );
      }
      const created = await tx.reservation.create({
        data: {
          code,
          customerId: session?.role === "CUSTOMER" ? session.id : null,
          guestName: data.name,
          guestPhone: normalizePhone(data.phone),
          guestEmail: data.email ? data.email.toLowerCase() : null,
          nationality,
          serviceId: service.id,
          date: data.date,
          startMinute: data.startMinute,
          endMinute,
          guests: data.guests,
          notes: data.notes || null,
          status: "PENDING",
          paymentStatus: "UNPAID",
          totalAmount,
          requiredTherapists: service.requiredTherapists,
          bedId: freeBed.id,
        },
      });
      await tx.reservationEvent.create({
        data: {
          reservationId: created.id,
          type: "CREATED",
          note: `Permintaan reservasi dibuat untuk ${service.name}.`,
          actorRole: session?.role === "CUSTOMER" ? "CUSTOMER" : "GUEST",
        },
      });
      await notifyReservation(
        tx,
        created,
        "NEW_RESERVATION",
        "Reservasi baru menunggu konfirmasi",
        `${data.name} · ${service.name} · ${data.date} ${minutesToHHMM(data.startMinute)} WITA.`,
        "Permintaan reservasi Anda diterima dan sedang menunggu konfirmasi admin.",
      );
      return created;
    }, { isolationLevel: "Serializable" }),
    );

    res.status(201).json({
      reservation: {
        id: reservation.id,
        code: reservation.code,
        date: reservation.date,
        startMinute: reservation.startMinute,
        endMinute: reservation.endMinute,
        status: reservation.status,
        totalAmount: reservation.totalAmount,
        service: { name: service.name, durationMinutes: service.durationMinutes },
      },
      message: `Reservasi ${reservation.code} diterima. Status: Menunggu Konfirmasi.`,
      settings: { openMinute: settings.openMinute, closeMinute: settings.closeMinute },
    });
  }),
);

const trackSchema = z.object({
  code: z.string().trim().min(4, "Kode reservasi wajib diisi."),
  phone: z.string().trim().min(8, "Nomor telepon wajib diisi."),
});

publicRouter.get(
  "/reservations/track",
  asyncHandler(async (req, res) => {
    const data = trackSchema.parse(req.query);
    const reservation = await prisma.reservation.findUnique({
      where: { code: data.code.toUpperCase() },
      include: reservationInclude,
    });
    if (!reservation || !phonesMatch(reservation.guestPhone, data.phone)) {
      throw new ApiError(
        404,
        "Reservasi tidak ditemukan. Periksa kembali kode dan nomor telepon.",
        "NOT_FOUND",
      );
    }
    res.json({ reservation });
  }),
);

publicRouter.get(
  "/therapists/availability",
  asyncHandler(async (req, res) => {
    const { date } = z
      .object({ date: z.string().refine(isValidDate) })
      .parse(req.query);
    const settings = await getSettings();
    const day = weekdayOf(date);
    const [therapists, blocking] = await Promise.all([
      prisma.therapist.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: {
          schedules: { where: { dayOfWeek: day } },
          timeOffs: { where: { date } },
        },
      }),
      prisma.reservation.findMany({
        where: { date, status: { in: ["CONFIRMED", "RESCHEDULED"] } },
        select: {
          startMinute: true,
          endMinute: true,
          therapists: { select: { therapistId: true } },
        },
      }),
    ]);

    const buffer = settings.bufferMinutes;
    const result = therapists.map((therapist) => {
      const schedule = therapist.schedules[0] ?? null;
      const off = therapist.timeOffs[0];
      const booked = blocking
        .filter((r) => r.therapists.some((t) => t.therapistId === therapist.id))
        .map((r) => ({ startMinute: r.startMinute, endMinute: r.endMinute }));

      if (!schedule) {
        return {
          id: therapist.id,
          name: therapist.name,
          schedule: null,
          timeOff: off
            ? { startMinute: off.startMinute, endMinute: off.endMinute, reason: off.reason }
            : null,
          booked,
          availableRanges: [],
        };
      }

      const blocked: { startMinute: number; endMinute: number }[] = booked.map((b) => ({
        startMinute: Math.max(schedule.startMinute, b.startMinute - buffer),
        endMinute: Math.min(schedule.endMinute, b.endMinute + buffer),
      }));
      if (off) {
        blocked.push({
          startMinute: off.startMinute ?? schedule.startMinute,
          endMinute: off.endMinute ?? schedule.endMinute,
        });
      }
      blocked.sort((a, b) => a.startMinute - b.startMinute);

      const availableRanges: { startMinute: number; endMinute: number }[] = [];
      let cursor = schedule.startMinute;
      for (const block of blocked) {
        if (block.startMinute > cursor) {
          availableRanges.push({ startMinute: cursor, endMinute: Math.min(block.startMinute, schedule.endMinute) });
        }
        cursor = Math.max(cursor, block.endMinute);
      }
      if (cursor < schedule.endMinute) {
        availableRanges.push({ startMinute: cursor, endMinute: schedule.endMinute });
      }

      return {
        id: therapist.id,
        name: therapist.name,
        schedule: { startMinute: schedule.startMinute, endMinute: schedule.endMinute },
        timeOff: off
          ? { startMinute: off.startMinute, endMinute: off.endMinute, reason: off.reason }
          : null,
        booked,
        availableRanges,
      };
    });

    res.json({ date, therapists: result });
  }),
);

publicRouter.get(
  "/beds/availability",
  asyncHandler(async (req, res) => {
    const q = z
      .object({
        date: z.string().refine(isValidDate),
        startMinute: z.coerce.number().int().min(0).max(1439),
        endMinute: z.coerce.number().int().min(1).max(1440),
      })
      .parse(req.query);
    const [beds, blocking] = await Promise.all([
      prisma.bed.findMany({ orderBy: { name: "asc" } }),
      prisma.reservation.findMany({
        where: {
          date: q.date,
          status: { in: BLOCKING_STATUSES },
          bedId: { not: null },
        },
        select: { bedId: true, startMinute: true, endMinute: true },
      }),
    ]);
    res.json({
      date: q.date,
      startMinute: q.startMinute,
      endMinute: q.endMinute,
      spareMinutes: BED_SPARE_MINUTES,
      beds: beds.map((bed) => {
        const busy = blocking.some(
          (r) =>
            r.bedId === bed.id &&
            overlaps(q.startMinute, q.endMinute, r.startMinute, r.endMinute + BED_SPARE_MINUTES),
        );
        return {
          id: bed.id,
          name: bed.name,
          area: bed.area,
          status: busy ? "UNAVAILABLE" : "AVAILABLE",
        };
      }),
    });
  }),
);

publicRouter.get(
  "/availability",
  asyncHandler(async (req, res) => {
    const { date, serviceId } = z
      .object({ date: z.string().refine(isValidDate), serviceId: z.string().min(1) })
      .parse(req.query);
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || !service.isActive) {
      throw new ApiError(404, "Treatment tidak tersedia.", "SERVICE_NOT_FOUND");
    }
    const settings = await getSettings();
    const day = weekdayOf(date);
    const [therapists, beds, blocking] = await Promise.all([
      prisma.therapist.findMany({
        where: { isActive: true },
        include: {
          schedules: { where: { dayOfWeek: day } },
          timeOffs: { where: { date } },
        },
      }),
      prisma.bed.findMany({ orderBy: { name: "asc" } }),
      prisma.reservation.findMany({
        where: { date, status: { in: BLOCKING_STATUSES } },
        select: {
          startMinute: true,
          endMinute: true,
          bedId: true,
          therapists: { select: { therapistId: true } },
        },
      }),
    ]);

    const slots: { startMinute: number; available: boolean; availableBeds: number }[] = [];
    const buffer = settings.bufferMinutes;
    for (
      let start = settings.openMinute;
      start + service.durationMinutes <= settings.closeMinute;
      start += 30
    ) {
      const end = start + service.durationMinutes;
      const bStart = Math.max(0, start - buffer);
      const bEnd = end + buffer;
      const freeTherapists = therapists.filter((t) => {
        const schedule = t.schedules.some(
          (s) => s.startMinute <= start && s.endMinute >= end,
        );
        if (!schedule) return false;
        const off = t.timeOffs.some(
          (o) =>
            o.startMinute == null ||
            o.endMinute == null ||
            overlaps(start, end, o.startMinute, o.endMinute),
        );
        if (off) return false;
        const clash = blocking.some(
          (r) =>
            r.therapists.some((x) => x.therapistId === t.id) &&
            overlaps(bStart, bEnd, r.startMinute, r.endMinute + buffer),
        );
        return !clash;
      });
      const freeBeds = beds.filter(
        (b) =>
          !blocking.some(
            (r) =>
              r.bedId === b.id &&
              overlaps(start, end, r.startMinute, r.endMinute + BED_SPARE_MINUTES),
          ),
      );
      slots.push({
        startMinute: start,
        available: freeTherapists.length >= service.requiredTherapists && freeBeds.length > 0,
        availableBeds: freeBeds.length,
      });
    }

    res.json({
      date,
      service: {
        id: service.id,
        name: service.name,
        durationMinutes: service.durationMinutes,
        requiredTherapists: service.requiredTherapists,
      },
      bedCount: beds.length,
      openMinute: settings.openMinute,
      closeMinute: settings.closeMinute,
      isPastDate: date < todayInZone(),
      slots,
      note: `Slot ditampilkan per 30 menit. Jam operasional ${minutesToHHMM(settings.openMinute)}–${minutesToHHMM(settings.closeMinute)} WITA.`,
    });
  }),
);
