export const therapistInclude = {
  orderBy: { therapist: { name: "asc" as const } },
  include: { therapist: { select: { id: true, name: true, isActive: true } } },
};

export const reservationInclude = {
  service: true,
  therapists: therapistInclude,
  bed: true,
  payment: true,
  customer: { select: { id: true, name: true, email: true } },
  events: { orderBy: { createdAt: "asc" as const } },
  emailLogs: { orderBy: { createdAt: "desc" as const }, take: 1 },
} as const;

export const bookingBlockingStatuses = ["PENDING", "CONFIRMED", "RESCHEDULED"] as const;
