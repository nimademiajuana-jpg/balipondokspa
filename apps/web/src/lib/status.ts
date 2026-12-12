export type Tone = "neutral" | "success" | "warning" | "danger" | "info";

export const WORKFLOW_STATUS: Record<
  string,
  { label: string; tone: Tone; description: string }
> = {
  REQUEST_RECEIVED: {
    label: "Request Received",
    tone: "warning",
    description: "Permintaan diterima dan menunggu konfirmasi admin.",
  },
  PAYMENT_PENDING: {
    label: "Payment Pending",
    tone: "info",
    description: "Booking sudah dikonfirmasi admin dan menunggu pembayaran di lokasi.",
  },
  PAID: {
    label: "Paid",
    tone: "success",
    description: "Pembayaran sudah dicatat. Layanan siap diberikan.",
  },
  SERVICE_COMPLETE: {
    label: "Service Complete",
    tone: "success",
    description: "Layanan sudah selesai.",
  },
  REJECTED: {
    label: "Rejected",
    tone: "danger",
    description: "Permintaan booking ditolak admin.",
  },
  CANCELLED: {
    label: "Cancelled",
    tone: "danger",
    description: "Booking dibatalkan.",
  },
};

export const WORKFLOW_STEPS = [
  { key: "REQUEST_RECEIVED", label: "Request Received" },
  { key: "ADMIN_CONFIRMED", label: "Admin Confirmed" },
  { key: "PAYMENT", label: "Payment" },
  { key: "SERVICE_COMPLETE", label: "Service Complete" },
] as const;

export const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  UNPAID: { label: "Unpaid", tone: "warning" },
  PAID: { label: "Paid", tone: "success" },
};

export const PAYMENT_METHOD: Record<string, string> = {
  CASH: "Cash",
  DEBIT: "Debit",
  CREDIT: "Credit",
};

export const DAYS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
  { value: 0, label: "Minggu" },
];

export type WorkflowKey =
  | "REQUEST_RECEIVED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "SERVICE_COMPLETE"
  | "REJECTED"
  | "CANCELLED";

export function workflowStatus(reservation: {
  status: string;
  paymentStatus?: string;
}): { key: WorkflowKey; label: string; tone: Tone; description: string } {
  if (reservation.status === "REJECTED") {
    return { key: "REJECTED", ...WORKFLOW_STATUS.REJECTED };
  }
  if (reservation.status === "CANCELLED") {
    return { key: "CANCELLED", ...WORKFLOW_STATUS.CANCELLED };
  }
  if (reservation.status === "COMPLETED") {
    return { key: "SERVICE_COMPLETE", ...WORKFLOW_STATUS.SERVICE_COMPLETE };
  }
  if (reservation.status === "PENDING") {
    return { key: "REQUEST_RECEIVED", ...WORKFLOW_STATUS.REQUEST_RECEIVED };
  }
  if (reservation.paymentStatus === "PAID") {
    return { key: "PAID", ...WORKFLOW_STATUS.PAID };
  }
  return { key: "PAYMENT_PENDING", ...WORKFLOW_STATUS.PAYMENT_PENDING };
}

export function statusToneClass(tone: Tone) {
  switch (tone) {
    case "success":
      return "bg-success-soft text-success border-success/20";
    case "warning":
      return "bg-warning-soft text-[#7a5a12] border-warning/30";
    case "danger":
      return "bg-danger-soft text-danger border-danger/20";
    case "info":
      return "bg-[#eef2f7] text-[#3c536e] border-[#3c536e]/20";
    default:
      return "bg-bg text-muted border-line";
  }
}
