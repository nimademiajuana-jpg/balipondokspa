import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

/**
 * Bootstrap data produksi (tanpa data demo).
 *
 * Aman dijalankan berulang:
 * - Setting dibuat hanya jika belum ada (nilai dapat diatur lewat env).
 * - Admin dibuat jika belum ada; password hanya di-reset bila
 *   RESET_ADMIN_PASSWORD=true.
 * - Layanan dibuat jika slug belum ada (harga yang sudah diubah admin
 *   tidak ditimpa).
 * - Terapis dan bed hanya dibuat saat tabel masih kosong.
 *
 * Wajib diisi: ADMIN_EMAIL, ADMIN_PASSWORD.
 * Opsional: SPA_NAME, SPA_ADDRESS, SPA_PHONE, SPA_EMAIL, SPA_MAPS_URL,
 *           BUFFER_MINUTES, RESET_ADMIN_PASSWORD.
 */

const prisma = new PrismaClient();

const services = [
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

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-");
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi untuk bootstrap produksi.");
  }
  if (adminPassword.length < 10) {
    throw new Error("ADMIN_PASSWORD minimal 10 karakter.");
  }

  // --- Pengaturan spa -------------------------------------------------
  const existingSetting = await prisma.setting.findUnique({ where: { id: 1 } });
  if (!existingSetting) {
    await prisma.setting.create({
      data: {
        id: 1,
        spaName: process.env.SPA_NAME ?? "Bali Pondok Spa Ubud",
        address: process.env.SPA_ADDRESS ?? "Ubud, Gianyar, Bali",
        phone: process.env.SPA_PHONE ?? "",
        email: process.env.SPA_EMAIL ?? "",
        mapsUrl: process.env.SPA_MAPS_URL ?? "",
        bufferMinutes: Number(process.env.BUFFER_MINUTES ?? 15),
        demoMode: false,
      },
    });
    console.log("Setting dibuat (mode demo nonaktif).");
  } else {
    console.log("Setting sudah ada, dilewati.");
  }

  // --- Admin -----------------------------------------------------------
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        name: process.env.ADMIN_NAME ?? "Admin Bali Pondok Spa",
        role: "ADMIN",
      },
    });
    console.log(`Admin dibuat: ${adminEmail}`);
  } else if (existingAdmin.role !== "ADMIN") {
    throw new Error(`Email ${adminEmail} sudah dipakai akun non-admin. Gunakan email lain.`);
  } else if (process.env.RESET_ADMIN_PASSWORD === "true") {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { passwordHash: await bcrypt.hash(adminPassword, 12), role: "ADMIN", isActive: true },
    });
    console.log(`Password admin di-reset: ${adminEmail}`);
  } else {
    console.log(`Admin sudah ada, dilewati: ${adminEmail}`);
  }

  // --- Layanan ---------------------------------------------------------
  let serviceCreated = 0;
  for (const [name, description, descriptionEn, price, duration, therapists, category] of services) {
    const slug = slugify(name);
    const existing = await prisma.service.findUnique({ where: { slug } });
    if (existing) continue;
    await prisma.service.create({
      data: {
        name,
        slug,
        description,
        descriptionEn,
        price,
        durationMinutes: duration,
        requiredTherapists: therapists,
        category,
      },
    });
    serviceCreated += 1;
  }
  console.log(`Layanan baru: ${serviceCreated} (dilewati: ${services.length - serviceCreated}).`);

  // --- Terapis & jadwal ------------------------------------------------
  const therapistCount = await prisma.therapist.count();
  if (therapistCount === 0) {
    const rows = [
      ["Terapis 1", 8, 20],
      ["Terapis 2", 8, 20],
      ["Terapis 3", 10, 22],
    ] as const;
    for (const [name, start, end] of rows) {
      await prisma.therapist.create({
        data: {
          name,
          isActive: true,
          schedules: {
            create: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
              dayOfWeek: day,
              startMinute: start * 60,
              endMinute: end * 60,
            })),
          },
        },
      });
    }
    console.log(`Terapis dibuat: ${rows.length}. Ganti nama & jadwal lewat menu admin.`);
  } else {
    console.log(`Terapis sudah ada (${therapistCount}), dilewati.`);
  }

  // --- Bed -------------------------------------------------------------
  const bedCount = await prisma.bed.count();
  if (bedCount === 0) {
    const rows = [
      ["Bed 1", "Garden"],
      ["Bed 2", "Garden"],
      ["Bed 3", "Private"],
    ] as const;
    for (const [name, area] of rows) {
      await prisma.bed.create({ data: { name, area } });
    }
    console.log(`Bed dibuat: ${rows.length}.`);
  } else {
    console.log(`Bed sudah ada (${bedCount}), dilewati.`);
  }

  console.log("Bootstrap produksi selesai. Tidak ada data demo yang dibuat.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
