import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { asyncHandler, ApiError } from "../lib/http.js";
import { requireUser } from "../lib/auth.js";
import { ensureReminders } from "../lib/notifications.js";

export const notificationsRouter = Router();

function recipientWhere(session: { id: string; role: "ADMIN" | "CUSTOMER" }) {
  if (session.role === "ADMIN") {
    return { recipientRole: "ADMIN" as const, userId: null };
  }
  return { recipientRole: "CUSTOMER" as const, userId: session.id };
}

notificationsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const session = await requireUser(req);
    await ensureReminders(session);
    const limit = z.coerce.number().int().min(1).max(50).default(20).parse(req.query.limit);
    const where = recipientWhere(session);
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.notification.count({ where: { ...where, isRead: false } }),
    ]);
    res.json({ notifications, unreadCount });
  }),
);

notificationsRouter.post(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const session = await requireUser(req);
    const where = recipientWhere(session);
    const notification = await prisma.notification.findFirst({
      where: { ...where, id: String(req.params.id) },
    });
    if (!notification) throw new ApiError(404, "Notifikasi tidak ditemukan.", "NOT_FOUND");
    const updated = await prisma.notification.update({
      where: { id: notification.id },
      data: { isRead: true },
    });
    res.json({ notification: updated });
  }),
);

notificationsRouter.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    const session = await requireUser(req);
    const where = recipientWhere(session);
    await prisma.notification.updateMany({ where: { ...where, isRead: false }, data: { isRead: true } });
    res.json({ ok: true });
  }),
);
