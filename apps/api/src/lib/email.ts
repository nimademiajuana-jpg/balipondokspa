import nodemailer, { type Transporter } from "nodemailer";
import { prisma } from "./prisma.js";
import { getSettings } from "./reservation.js";
import { formatDateID, minutesToHHMM } from "./time.js";

type EmailStatus = "SENT" | "FAILED" | "NOT_CONFIGURED" | "NO_EMAIL" | "ALREADY_SENT";

export type EmailResult = {
  status: EmailStatus;
  recipient?: string | null;
  message: string;
};

let transporter: Transporter | null = null;

function isConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
  return transporter;
}

function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function money(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export async function sendBookingConfirmationEmail(reservationId: string): Promise<EmailResult> {
  const dedupeKey = `BOOKING_CONFIRMATION:${reservationId}`;
  const existing = await prisma.emailLog.findUnique({ where: { dedupeKey } });
  if (existing?.status === "SENT") {
    return {
      status: "ALREADY_SENT",
      recipient: existing.recipient,
      message: "Email konfirmasi sudah pernah dikirim untuk reservasi ini.",
    };
  }

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      service: true,
      therapists: { include: { therapist: true } },
      bed: true,
      customer: { select: { name: true, email: true } },
    },
  });

  if (!reservation) {
    return { status: "FAILED", message: "Reservasi tidak ditemukan." };
  }

  const settings = await getSettings();
  const recipient = reservation.guestEmail || reservation.customer?.email || null;

  if (!recipient) {
    const error = "Customer tidak memiliki alamat email.";
    await prisma.emailLog.upsert({
      where: { dedupeKey },
      create: {
        reservationId,
        type: "BOOKING_CONFIRMATION",
        recipient: null,
        status: "NO_EMAIL",
        error,
        dedupeKey,
      },
      update: { status: "NO_EMAIL", error, recipient: null },
    });
    return { status: "NO_EMAIL", message: error };
  }

  if (!isConfigured()) {
    const error =
      "SMTP belum dikonfigurasi. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, dan SMTP_FROM.";
    await prisma.emailLog.upsert({
      where: { dedupeKey },
      create: {
        reservationId,
        type: "BOOKING_CONFIRMATION",
        recipient,
        status: "NOT_CONFIGURED",
        error,
        dedupeKey,
      },
      update: { status: "NOT_CONFIGURED", error, recipient },
    });
    return { status: "NOT_CONFIGURED", recipient, message: error };
  }

  const therapistNames = reservation.therapists.map((row) => row.therapist.name).join(", ");
  const dateLabel = formatDateID(reservation.date);
  const timeLabel = `${minutesToHHMM(reservation.startMinute)}–${minutesToHHMM(reservation.endMinute)} WITA`;
  const trackUrl = `${appUrl()}/lacak?code=${encodeURIComponent(reservation.code)}&phone=${encodeURIComponent(
    reservation.guestPhone,
  )}`;
  const logoUrl = `${appUrl()}/brand/bali-pondok-spa.png`;

  const html = `
  <div style="margin:0;padding:0;background:#FAF6EF;font-family:Arial,Helvetica,sans-serif;color:#2B1D14">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6EF;padding:28px 12px">
      <tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #E5D9C5;border-radius:8px;overflow:hidden">
          <tr><td style="padding:22px 28px;border-bottom:1px solid #E5D9C5">
            <img src="${logoUrl}" alt="Bali Pondok Spa" width="230" style="display:block;height:auto;border:0" />
          </td></tr>
          <tr><td style="padding:26px 28px 8px">
            <p style="margin:0 0 6px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#A0522D">Booking Confirmed</p>
            <h1 style="margin:0;font-family:Georgia,"Times New Roman",serif;font-size:26px;line-height:1.25;color:#2B1D14">
              Your reservation is confirmed
            </h1>
            <p style="margin:12px 0 0;font-size:14px;line-height:1.6;color:#7A6A5C">
              Dear ${escapeHtml(reservation.guestName)}, your booking at Bali Pondok Spa Ubud has been confirmed by our admin team.
            </p>
          </td></tr>
          <tr><td style="padding:18px 28px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
              ${row("Booking ID", escapeHtml(reservation.code))}
              ${row("Service", escapeHtml(reservation.service.name))}
              ${row("Therapist", escapeHtml(therapistNames || "To be assigned"))}
              ${row("Date", escapeHtml(dateLabel))}
              ${row("Time", escapeHtml(timeLabel))}
              ${row("Guests", String(reservation.guests))}
              ${row("Bed", escapeHtml(reservation.bed?.name ?? "To be assigned"))}
              ${row("Status", "Confirmed")}
              ${row("Payment", `${money(reservation.totalAmount)} · pay on site`)}
            </table>
          </td></tr>
          <tr><td style="padding:4px 28px 22px">
            <div style="background:#F3E6CB;border:1px solid #E5D9C5;border-radius:6px;padding:14px 16px">
              <p style="margin:0;font-size:13px;line-height:1.6;color:#543723">
                <strong>Next step:</strong> please arrive about 10 minutes before your appointment.
                Payment is made at the spa by cash, debit, or credit card.
              </p>
            </div>
            <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#7A6A5C">
              <strong style="color:#2B1D14">Location:</strong> ${escapeHtml(settings.address)}<br/>
              <strong style="color:#2B1D14">Phone:</strong> ${escapeHtml(settings.phone)}<br/>
              <strong style="color:#2B1D14">Email:</strong> ${escapeHtml(settings.email)}
            </p>
            <p style="margin:20px 0 0">
              <a href="${trackUrl}" style="display:inline-block;background:#6B4226;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:bold;padding:11px 18px;border-radius:6px">
                View booking status
              </a>
            </p>
          </td></tr>
          <tr><td style="padding:14px 28px;background:#FAF6EF;border-top:1px solid #E5D9C5;font-size:11px;line-height:1.6;color:#7A6A5C">
            This is an automated confirmation from Bali Pondok Spa Ubud. Please keep your Booking ID for reference.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </div>`;

  const text = [
    "BALI PONDOK SPA UBUD",
    "Booking Confirmed",
    "",
    `Dear ${reservation.guestName},`,
    "Your booking has been confirmed by our admin team.",
    "",
    `Booking ID: ${reservation.code}`,
    `Service: ${reservation.service.name}`,
    `Therapist: ${therapistNames || "To be assigned"}`,
    `Date: ${dateLabel}`,
    `Time: ${timeLabel}`,
    `Guests: ${reservation.guests}`,
    `Bed: ${reservation.bed?.name ?? "To be assigned"}`,
    `Status: Confirmed`,
    `Payment: ${money(reservation.totalAmount)} (pay on site)`,
    "",
    "Please arrive about 10 minutes before your appointment.",
    `Location: ${settings.address}`,
    `Phone: ${settings.phone}`,
    `Email: ${settings.email}`,
    "",
    `View booking status: ${trackUrl}`,
  ].join("\n");

  try {
    const info = await getTransporter().sendMail({
      from: process.env.SMTP_FROM,
      to: recipient,
      subject: `Booking Confirmed · ${reservation.code} · Bali Pondok Spa`,
      text,
      html,
      replyTo: process.env.SMTP_REPLY_TO || settings.email || undefined,
    });
    await prisma.emailLog.upsert({
      where: { dedupeKey },
      create: {
        reservationId,
        type: "BOOKING_CONFIRMATION",
        recipient,
        status: "SENT",
        providerId: info.messageId,
        sentAt: new Date(),
        dedupeKey,
      },
      update: {
        status: "SENT",
        recipient,
        providerId: info.messageId,
        sentAt: new Date(),
        error: null,
      },
    });
    return { status: "SENT", recipient, message: `Email konfirmasi terkirim ke ${recipient}.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pengiriman email gagal.";
    await prisma.emailLog.upsert({
      where: { dedupeKey },
      create: {
        reservationId,
        type: "BOOKING_CONFIRMATION",
        recipient,
        status: "FAILED",
        error: message,
        dedupeKey,
      },
      update: { status: "FAILED", recipient, error: message },
    });
    return { status: "FAILED", recipient, message };
  }
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:8px 0;border-bottom:1px solid #E5D9C5;font-size:12px;color:#7A6A5C;width:38%;vertical-align:top">${escapeHtml(
      label,
    )}</td>
    <td style="padding:8px 0;border-bottom:1px solid #E5D9C5;font-size:13px;color:#2B1D14;font-weight:600;vertical-align:top">${value}</td>
  </tr>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
