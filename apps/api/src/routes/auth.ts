import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { ApiError, asyncHandler } from "../lib/http.js";
import {
  clearSessionCookie,
  currentUser,
  optionalUser,
  requireUser,
  setSessionCookie,
} from "../lib/auth.js";
import { normalizePhone } from "../lib/phone.js";
import { authLimiter } from "../lib/rate-limit.js";

export const authRouter = Router();

const emailSchema = z.string().trim().toLowerCase().email("Format email tidak valid.");
const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  email: emailSchema,
  password: passwordSchema,
  phone: z
    .string()
    .trim()
    .min(8, "Nomor telepon minimal 8 digit.")
    .max(24, "Nomor telepon terlalu panjang."),
  nationality: z.string().trim().max(80).optional().or(z.literal("")),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password wajib diisi."),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(24),
  nationality: z.string().trim().max(80).optional().nullable(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal lahir harus YYYY-MM-DD.")
    .optional()
    .nullable()
    .or(z.literal("")),
  gender: z.enum(["LAKI_LAKI", "PEREMPUAN", "LAINNYA", ""]).optional().nullable(),
});

function publicUser(user: {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  profile?: {
    nationality: string | null;
    dateOfBirth: string | null;
    gender: string | null;
  } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    profile: user.profile
      ? {
          nationality: user.profile.nationality,
          dateOfBirth: user.profile.dateOfBirth,
          gender: user.profile.gender,
        }
      : null,
  };
}

authRouter.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new ApiError(409, "Email sudah terdaftar. Silakan masuk.", "EMAIL_TAKEN");
    }
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        phone: normalizePhone(data.phone),
        role: "CUSTOMER",
        profile: { create: { nationality: data.nationality?.trim() || null } },
      },
      include: { profile: true },
    });
    await setSessionCookie(res, {
      id: user.id,
      email: user.email,
      name: user.name,
      role: "CUSTOMER",
    });
    res.status(201).json({ user: publicUser(user) });
  }),
);

authRouter.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { profile: true },
    });
    if (!user || !user.isActive) {
      throw new ApiError(401, "Email atau password salah.", "INVALID_CREDENTIALS");
    }
    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new ApiError(401, "Email atau password salah.", "INVALID_CREDENTIALS");
    }
    const role = user.role === "ADMIN" ? "ADMIN" : "CUSTOMER";
    await setSessionCookie(res, {
      id: user.id,
      email: user.email,
      name: user.name,
      role,
    });
    res.json({ user: publicUser(user) });
  }),
);

authRouter.post(
  "/logout",
  asyncHandler(async (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  }),
);

authRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const session = await optionalUser(req);
    if (!session) {
      res.json({ user: null });
      return;
    }
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: { profile: true },
    });
    if (!user || !user.isActive) {
      clearSessionCookie(res);
      res.json({ user: null });
      return;
    }
    res.json({ user: publicUser(user) });
  }),
);

authRouter.patch(
  "/profile",
  asyncHandler(async (req, res) => {
    const session = await requireUser(req);
    const data = profileSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: session.id },
      data: {
        name: data.name,
        phone: normalizePhone(data.phone),
        profile: {
          upsert: {
            create: {
              nationality: data.nationality || null,
              dateOfBirth: data.dateOfBirth || null,
              gender: data.gender || null,
            },
            update: {
              nationality: data.nationality || null,
              dateOfBirth: data.dateOfBirth || null,
              gender: data.gender || null,
            },
          },
        },
      },
      include: { profile: true },
    });
    res.json({ user: publicUser(user) });
  }),
);

authRouter.post(
  "/change-password",
  asyncHandler(async (req, res) => {
    const session = await requireUser(req);
    const data = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: passwordSchema,
      })
      .parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: session.id } });
    if (!user) throw new ApiError(404, "Akun tidak ditemukan.", "NOT_FOUND");
    const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
    if (!valid) throw new ApiError(400, "Password saat ini salah.", "INVALID_PASSWORD");
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(data.newPassword, 12) },
    });
    res.json({ ok: true });
  }),
);

export function sessionDebug(req: Parameters<typeof currentUser>[0]) {
  return currentUser(req);
}
