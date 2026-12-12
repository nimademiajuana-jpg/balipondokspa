import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit.",
    code: "RATE_LIMIT",
  },
});

export const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Terlalu banyak pengajuan reservasi. Coba lagi nanti.",
    code: "RATE_LIMIT",
  },
});
