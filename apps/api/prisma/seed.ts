import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function todayInZone(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function at(date: string, hour: number, minute = 0): Date {
  return new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`);
}

async function main() {
  console.log("Membersihkan data demo lama...");
  await prisma.emailLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.customerNote.deleteMany();
  await prisma.reservationEvent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.reservationTherapist.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.therapistTimeOff.deleteMany();
  await prisma.therapistSchedule.deleteMany();
  await prisma.therapist.deleteMany();
  await prisma.service.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  const adminPassword = await bcrypt.hash("Admin123!", 12);
  const customerPassword = await bcrypt.hash("Customer123!", 12);

  const admin = await prisma.user.create({
    data: {
      email: "admin@balipondokspa.demo",
      passwordHash: adminPassword,
      name: "Pemilik Bali Pondok Spa",
      phone: "6281200000001",
      role: "ADMIN",
    },
  });

  const sarah = await prisma.user.create({
    data: {
      email: "sarah@demo.id",
      passwordHash: customerPassword,
      name: "Sarah Johnson",
      phone: "6281200001111",
      role: "CUSTOMER",
      profile: { create: { nationality: "Australia", gender: "PEREMPUAN" } },
    },
  });

  const budi = await prisma.user.create({
    data: {
      email: "budi@demo.id",
      passwordHash: customerPassword,
      name: "Budi Santoso",
      phone: "6281322223333",
      role: "CUSTOMER",
      profile: { create: { nationality: "Indonesia", gender: "LAKI_LAKI" } },
    },
  });

  const setting = await prisma.setting.create({
    data: {
      id: 1,
      spaName: "Bali Pondok Spa Ubud",
      address: "Ubud, Gianyar, Bali",
      phone: "+62 878-4836-2050",
      email: "pondokspaubud@gmail.com",
      mapsUrl: "https://maps.app.goo.gl/3J5A3t2VAdcQBvCf8",
      openMinute: 6 * 60,
      closeMinute: 23 * 60,
      bufferMinutes: 15,
      cancellationCutoffHours: null,
      demoMode: true,
    },
  });

  const serviceRows = [
    ["Balinese Massage", "Pijat Bali tradisional dengan tekanan lembut hingga sedang untuk melancarkan aliran darah dan meredakan ketegangan.", "Traditional Balinese massage with gentle to medium pressure to improve circulation and release tension.", 200000, 60, 1, "SERVICE"],
    ["Aromatherapy Massage", "Pijat relaksasi dengan minyak esensial pilihan untuk menenangkan pikiran dan tubuh.", "Relaxing massage with selected essential oils to calm the mind and body.", 200000, 60, 1, "SERVICE"],
    ["Deep Tissue Massage", "Pijat dengan tekanan dalam untuk meredakan ketegangan otot dan simpul nyeri.", "Deep-pressure massage to release muscle tension and painful knots.", 200000, 60, 1, "SERVICE"],
    ["Stone Massage", "Terapi batu panas untuk menghangatkan otot dan memperlancar sirkulasi.", "Hot stone therapy to warm muscles and improve circulation.", 350000, 60, 1, "SERVICE"],
    ["Foot Massage", "Refleksi kaki untuk meredakan lelah setelah perjalanan atau aktivitas panjang.", "Foot reflexology to relieve fatigue after travel or long activity.", 100000, 30, 1, "SERVICE"],
    ["Facial", "Perawatan wajah untuk membersihkan, menyegarkan, dan menutrisi kulit.", "Facial treatment to cleanse, refresh, and nourish the skin.", 100000, 30, 1, "SERVICE"],
    ["Scrub", "Lulur tubuh untuk mengangkat sel kulit mati dan menghaluskan kulit.", "Body scrub to remove dead skin cells and smooth the skin.", 100000, 30, 1, "SERVICE"],
    ["Four Hands", "Pijat empat tangan oleh dua terapis secara bersamaan untuk relaksasi mendalam.", "Four-hand massage by two therapists at once for deep relaxation.", 400000, 60, 2, "SERVICE"],
    ["Ear Candle", "Terapi lilin telinga untuk sensasi hangat dan relaksasi.", "Ear candle therapy for a warm, relaxing sensation.", 100000, 30, 1, "SERVICE"],
    ["Scalp", "Pijat kulit kepala untuk meredakan ketegangan dan menyegarkan pikiran.", "Scalp massage to relieve tension and refresh the mind.", 100000, 30, 1, "SERVICE"],
    ["Balinese Massage, Facial, Scrub", "Paket lengkap pijat Bali, perawatan wajah, dan lulur tubuh.", "Complete package with Balinese massage, facial, and body scrub.", 400000, 120, 1, "PACKAGE"],
    ["Balinese Massage, Facial, Scalp", "Paket pijat Bali, perawatan wajah, dan pijat kulit kepala.", "Balinese massage, facial, and scalp massage package.", 400000, 120, 1, "PACKAGE"],
    ["Balinese Massage, Facial, Ear Candle", "Paket pijat Bali, perawatan wajah, dan terapi lilin telinga.", "Balinese massage, facial, and ear candle package.", 400000, 120, 1, "PACKAGE"],
  ] as const;

  const serviceMap: Record<string, { id: string; duration: number; price: number; therapists: number }> = {};
  for (const [name, description, descriptionEn, price, duration, therapists, category] of serviceRows) {
    const service = await prisma.service.create({
      data: {
        name,
        description,
        descriptionEn,
        price,
        durationMinutes: duration,
        requiredTherapists: therapists,
        category,
        slug: name
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/[\s_]+/g, "-"),
      },
    });
    serviceMap[name] = { id: service.id, duration, price, therapists };
  }

  const therapistRows = [
    ["Ni Made Ayu", "6281200000101", true, 8, 20],
    ["Ni Kadek Sari", "6281200000102", true, 8, 20],
    ["I Wayan Putra", "6281200000103", true, 10, 22],
    ["Ni Luh Dewi", "6281200000104", false, 8, 16],
  ] as const;

  const therapistMap: Record<string, string> = {};
  for (const [name, phone, active, start, end] of therapistRows) {
    const therapist = await prisma.therapist.create({
      data: {
        name,
        phone,
        isActive: active,
        schedules: {
          create: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
            dayOfWeek: day,
            startMinute: start * 60,
            endMinute: end * 60,
          })),
        },
      },
    });
    therapistMap[name] = therapist.id;
  }

  const bedRows = [
    ["Bed 1", "Garden"],
    ["Bed 2", "Garden"],
    ["Bed 3", "Private"],
  ] as const;
  const bedMap: Record<string, string> = {};
  for (const [name, area] of bedRows) {
    const bed = await prisma.bed.create({ data: { name, area } });
    bedMap[name] = bed.id;
  }

  const today = todayInZone();
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);

  type SeedReservation = {
    code: string;
    name: string;
    phone: string;
    customerId?: string;
    service: string;
    date: string;
    hour: number;
    minute?: number;
    guests: number;
    status: string;
    therapists?: string[];
    bed?: string;
    payment?: { method: "CASH" | "DEBIT" | "CREDIT"; paidAt: Date };
    notes?: string;
  };

  const reservations: SeedReservation[] = [
    {
      code: "BPS-DEMO-0001",
      name: "Sarah Johnson",
      phone: "6281200001111",
      customerId: sarah.id,
      service: "Balinese Massage",
      date: today,
      hour: 9,
      guests: 1,
      status: "CONFIRMED",
      therapists: ["Ni Made Ayu"],
      bed: "Bed 1",
      notes: "Tamu returning, preferensi tekanan lembut.",
    },
    {
      code: "BPS-DEMO-0002",
      name: "Budi Santoso",
      phone: "6281322223333",
      customerId: budi.id,
      service: "Aromatherapy Massage",
      date: today,
      hour: 11,
      guests: 2,
      status: "PENDING",
      notes: "Menunggu konfirmasi admin dan penentuan terapis.",
    },
    {
      code: "BPS-DEMO-0003",
      name: "Marco Rossi",
      phone: "39333000111",
      service: "Four Hands",
      date: today,
      hour: 13,
      guests: 1,
      status: "CONFIRMED",
      therapists: ["I Wayan Putra", "Ni Made Ayu"],
      bed: "Bed 3",
      notes: "Four Hands membutuhkan 2 terapis.",
    },
    {
      code: "BPS-DEMO-0004",
      name: "Tamu Lokal",
      phone: "6281200002222",
      service: "Scrub",
      date: today,
      hour: 15,
      guests: 1,
      status: "CONFIRMED",
      therapists: ["Ni Kadek Sari"],
      bed: "Bed 2",
    },
    {
      code: "BPS-DEMO-0005",
      name: "Tamu Lokal",
      phone: "6281200003333",
      service: "Balinese Massage",
      date: yesterday,
      hour: 10,
      guests: 1,
      status: "COMPLETED",
      therapists: ["Ni Made Ayu"],
      bed: "Bed 1",
      payment: { method: "CASH", paidAt: at(yesterday, 11, 5) },
    },
    {
      code: "BPS-DEMO-0006",
      name: "Emma Wilson",
      phone: "447700900123",
      service: "Stone Massage",
      date: tomorrow,
      hour: 10,
      guests: 1,
      status: "CONFIRMED",
      therapists: ["Ni Kadek Sari"],
      bed: "Bed 2",
      notes: "Tamu hotel sekitar Ubud.",
    },
  ];

  for (const r of reservations) {
    const service = serviceMap[r.service];
    const startMinute = r.hour * 60 + (r.minute ?? 0);
    const created = await prisma.reservation.create({
      data: {
        code: r.code,
        customerId: r.customerId ?? null,
        guestName: r.name,
        guestPhone: r.phone,
        serviceId: service.id,
        date: r.date,
        startMinute,
        endMinute: startMinute + service.duration,
        guests: r.guests,
        notes: r.notes ?? null,
        status: r.status,
        paymentStatus: r.payment ? "PAID" : "UNPAID",
        totalAmount: service.price * r.guests,
        requiredTherapists: service.therapists,
        bedId: r.bed ? bedMap[r.bed] : null,
        confirmedAt: ["CONFIRMED", "RESCHEDULED", "COMPLETED"].includes(r.status) ? at(today, 8) : null,
        completedAt: r.status === "COMPLETED" ? at(r.date, 12) : null,
        therapists: r.therapists
          ? { create: r.therapists.map((name) => ({ therapistId: therapistMap[name] })) }
          : undefined,
      },
    });
    await prisma.reservationEvent.create({
      data: {
        reservationId: created.id,
        type: "CREATED",
        note: "Reservasi demo dibuat untuk data awal.",
        actorRole: "SYSTEM",
        createdAt: at(r.date, 7),
      },
    });
    if (r.payment) {
      await prisma.payment.create({
        data: {
          reservationId: created.id,
          amount: service.price * r.guests,
          method: r.payment.method,
          paidAt: r.payment.paidAt,
          recordedByUserId: admin.id,
        },
      });
      await prisma.reservationEvent.create({
        data: {
          reservationId: created.id,
          type: "PAYMENT",
          note: `Pembayaran ${r.payment.method} dicatat lunas.`,
          actorRole: "ADMIN",
          createdAt: r.payment.paidAt,
        },
      });
    }
  }

  // Riwayat bulan ini untuk laporan
  const historyServices = ["Balinese Massage", "Foot Massage", "Facial", "Aromatherapy Massage", "Scrub"];
  for (let i = 1; i <= 9; i += 1) {
    const date = addDays(today, -(i * 2 + 2));
    const service = serviceMap[historyServices[i % historyServices.length]];
    const startMinute = 10 * 60 + (i % 3) * 120;
    const created = await prisma.reservation.create({
      data: {
        code: `BPS-DEMO-10${String(i).padStart(2, "0")}`,
        guestName: i % 2 === 0 ? "Tamu Bule" : "Tamu Lokal",
        guestPhone: "6281200009999",
        serviceId: service.id,
        date,
        startMinute,
        endMinute: startMinute + service.duration,
        guests: 1,
        status: "COMPLETED",
        paymentStatus: "PAID",
        totalAmount: service.price,
        requiredTherapists: service.therapists,
        therapists: { create: [{ therapistId: therapistMap["Ni Kadek Sari"] }] },
        bedId: bedMap["Bed 2"],
        confirmedAt: at(date, 8),
        completedAt: at(date, 15),
      },
    });
    await prisma.payment.create({
      data: {
        reservationId: created.id,
        amount: service.price,
        method: i % 2 === 0 ? "DEBIT" : "CASH",
        paidAt: at(date, 16),
        recordedByUserId: admin.id,
      },
    });
    await prisma.reservationEvent.create({
      data: {
        reservationId: created.id,
        type: "COMPLETED",
        note: "Layanan ditandai selesai.",
        actorRole: "ADMIN",
        createdAt: at(date, 15),
      },
    });
  }

  // CRM notes and in-app notification examples
  await prisma.customerNote.createMany({
    data: [
      {
        phone: "6281200001111",
        body: "Preferensi tekanan lembut. Hindari minyak dengan aroma kuat.",
        authorName: admin.name,
      },
      {
        phone: "6281200009999",
        body: "Tamu reguler; biasanya memesan slot pagi dan sering membawa dua orang.",
        authorName: admin.name,
      },
    ],
  });

  const budiReservation = await prisma.reservation.findUnique({ where: { code: "BPS-DEMO-0002" } });
  const sarahReservation = await prisma.reservation.findUnique({ where: { code: "BPS-DEMO-0001" } });
  if (budiReservation) {
    await prisma.notification.create({
      data: {
        recipientRole: "ADMIN",
        reservationId: budiReservation.id,
        reservationCode: budiReservation.code,
        type: "NEW_RESERVATION",
        title: "Reservasi baru menunggu konfirmasi",
        message: "Budi Santoso · Aromatherapy Massage · hari ini 11:00 WITA.",
      },
    });
  }
  if (sarahReservation) {
    await prisma.notification.create({
      data: {
        recipientRole: "CUSTOMER",
        userId: sarah.id,
        reservationId: sarahReservation.id,
        reservationCode: sarahReservation.code,
        type: "CONFIRMED",
        title: "Reservasi dikonfirmasi",
        message: "Reservasi BPS-DEMO-0001 telah dikonfirmasi. Terapis dan bed sudah ditetapkan.",
        isRead: true,
      },
    });
  }

  console.log("Seed selesai.");
  console.log(`Admin   : ${admin.email} / Admin123!`);
  console.log(`Customer: ${sarah.email} / Customer123!`);
  console.log(`Settings: buka ${setting.openMinute / 60}:00, tutup ${setting.closeMinute / 60}:00, cutoff pembatalan = TBD`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
