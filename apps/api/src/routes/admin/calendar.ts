import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { asyncHandler } from "../../lib/http.js";
import { reservationInclude } from "../../lib/include.js";
import { getSettings } from "../../lib/reservation.js";
import { addDays, isValidDate, todayInZone } from "../../lib/time.js";

export const adminCalendarRouter = Router();

adminCalendarRouter.get(
  "/calendar",
  asyncHandler(async (req, res) => {
    const today = todayInZone();
    const q = z
      .object({
        from: z.string().refine(isValidDate).default(today),
        to: z.string().refine(isValidDate).default(today),
        therapistId: z.string().optional(),
        bedId: z.string().optional(),
        includeCancelled: z.enum(["true", "false"]).optional().default("false"),
      })
      .parse(req.query);

    if (q.from > q.to) {
      res.status(400).json({ error: "Rentang tanggal tidak valid.", code: "INVALID_RANGE" });
      return;
    }
    const maxTo = addDays(q.from, 62);
    const to = q.to > maxTo ? maxTo : q.to;

    const statusFilter =
      q.includeCancelled === "true"
        ? ["PENDING", "CONFIRMED", "RESCHEDULED", "COMPLETED", "REJECTED", "CANCELLED"]
        : ["PENDING", "CONFIRMED", "RESCHEDULED", "COMPLETED"];

    const [reservations, therapists, beds, settings] = await Promise.all([
      prisma.reservation.findMany({
        where: {
          date: { gte: q.from, lte: to },
          status: { in: statusFilter },
          ...(q.therapistId ? { therapists: { some: { therapistId: q.therapistId } } } : {}),
          ...(q.bedId ? { bedId: q.bedId } : {}),
        },
        include: reservationInclude,
        orderBy: [{ date: "asc" }, { startMinute: "asc" }],
        take: 600,
      }),
      prisma.therapist.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: { schedules: true, timeOffs: { where: { date: { gte: q.from, lte: to } } } },
      }),
      prisma.bed.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
      getSettings(),
    ]);

    res.json({
      from: q.from,
      to,
      reservations,
      therapists: therapists.map((t) => ({
        id: t.id,
        name: t.name,
        schedules: t.schedules.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startMinute: s.startMinute,
          endMinute: s.endMinute,
        })),
        timeOffs: t.timeOffs.map((t2) => ({
          date: t2.date,
          startMinute: t2.startMinute,
          endMinute: t2.endMinute,
          reason: t2.reason,
        })),
      })),
      beds,
      settings: {
        openMinute: settings.openMinute,
        closeMinute: settings.closeMinute,
        bufferMinutes: settings.bufferMinutes,
        demoMode: settings.demoMode,
      },
    });
  }),
);
