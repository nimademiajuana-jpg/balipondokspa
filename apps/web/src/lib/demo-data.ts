import type { AuthUser, Bed, Reservation, Service, Settings, Therapist } from "./types";

/** Data demo yang dipakai saat aplikasi berjalan tanpa API (mode Vercel statis). */
export const DEMO_SETTINGS: Settings = {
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
};

export type DemoUser = AuthUser & { password: string };

export const DEMO_USERS: DemoUser[] = [
  {
    id: "usr-admin",
    email: "admin@balipondokspa.demo",
    password: "Admin123!",
    name: "Pemilik Bali Pondok Spa",
    phone: "6281200000001",
    role: "ADMIN",
    profile: null,
  },
  {
    id: "usr-sarah",
    email: "sarah@demo.id",
    password: "Customer123!",
    name: "Sarah Johnson",
    phone: "6281200001111",
    role: "CUSTOMER",
    profile: { nationality: "Australia", dateOfBirth: null, gender: "PEREMPUAN" },
  },
  {
    id: "usr-budi",
    email: "budi@demo.id",
    password: "Customer123!",
    name: "Budi Santoso",
    phone: "6281322223333",
    role: "CUSTOMER",
    profile: { nationality: "Indonesia", dateOfBirth: null, gender: "LAKI_LAKI" },
  },
];

const SERVICE_ROWS: Array<[string, string, string, number, number, number, "SERVICE" | "PACKAGE"]> = [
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
];

export const DEMO_SERVICES: Service[] = SERVICE_ROWS.map(([name, description, descriptionEn, price, durationMinutes, requiredTherapists, category], index) => ({
  id: `svc-${index + 1}`,
  name,
  slug: name.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_]+/g, "-"),
  description,
  descriptionEn,
  price,
  durationMinutes,
  requiredTherapists,
  category,
  isActive: true,
  _count: { reservations: 0 },
}));

export const DEMO_THERAPISTS: Therapist[] = [
  { id: "th-1", name: "Ni Made Ayu", phone: "6281200000101", notes: null, isActive: true, schedules: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ dayOfWeek: day, startMinute: 8 * 60, endMinute: 20 * 60 })), timeOffs: [] },
  { id: "th-2", name: "Ni Kadek Sari", phone: "6281200000102", notes: null, isActive: true, schedules: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ dayOfWeek: day, startMinute: 8 * 60, endMinute: 20 * 60 })), timeOffs: [] },
  { id: "th-3", name: "I Wayan Putra", phone: "6281200000103", notes: null, isActive: true, schedules: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ dayOfWeek: day, startMinute: 10 * 60, endMinute: 22 * 60 })), timeOffs: [] },
  { id: "th-4", name: "Ni Luh Dewi", phone: "6281200000104", notes: null, isActive: false, schedules: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ dayOfWeek: day, startMinute: 8 * 60, endMinute: 16 * 60 })), timeOffs: [] },
];

export const DEMO_BEDS: Bed[] = [
  { id: "bed-1", name: "Bed 1", area: "Garden", isActive: true },
  { id: "bed-2", name: "Bed 2", area: "Garden", isActive: true },
  { id: "bed-3", name: "Bed 3", area: "Private", isActive: true },
];

export function todayISOInZone() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDaysISO(dateStr: string, days: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function demoPublicUser(user: DemoUser): AuthUser {
  const { password: _password, ...rest } = user;
  return rest;
}

type SeedReservation = {
  code: string;
  name: string;
  phone: string;
  customerId?: string;
  serviceName: string;
  date: string;
  hour: number;
  guests: number;
  status: Reservation["status"];
  therapists?: string[];
  bed?: string;
  payment?: { method: "CASH" | "DEBIT" | "CREDIT"; paidAt: string };
  notes?: string;
};

export function buildDemoReservations(): Reservation[] {
  const today = todayISOInZone();
  const yesterday = addDaysISO(today, -1);
  const tomorrow = addDaysISO(today, 1);
  const rows: SeedReservation[] = [
    { code: "BPS-DEMO-0001", name: "Sarah Johnson", phone: "6281200001111", customerId: "usr-sarah", serviceName: "Balinese Massage", date: today, hour: 9, guests: 1, status: "CONFIRMED", therapists: ["Ni Made Ayu"], bed: "Bed 1", notes: "Tamu returning, preferensi tekanan lembut." },
    { code: "BPS-DEMO-0002", name: "Budi Santoso", phone: "6281322223333", customerId: "usr-budi", serviceName: "Aromatherapy Massage", date: today, hour: 11, guests: 2, status: "PENDING", notes: "Menunggu konfirmasi admin dan penentuan terapis." },
    { code: "BPS-DEMO-0003", name: "Marco Rossi", phone: "39333000111", serviceName: "Four Hands", date: today, hour: 13, guests: 1, status: "CONFIRMED", therapists: ["I Wayan Putra", "Ni Made Ayu"], bed: "Bed 3", notes: "Four Hands membutuhkan 2 terapis." },
    { code: "BPS-DEMO-0004", name: "Tamu Lokal", phone: "6281200002222", serviceName: "Scrub", date: today, hour: 15, guests: 1, status: "CONFIRMED", therapists: ["Ni Kadek Sari"], bed: "Bed 2" },
    { code: "BPS-DEMO-0005", name: "Tamu Lokal", phone: "6281200003333", serviceName: "Balinese Massage", date: yesterday, hour: 10, guests: 1, status: "COMPLETED", therapists: ["Ni Made Ayu"], bed: "Bed 1", payment: { method: "CASH", paidAt: `${yesterday}T11:05:00+08:00` } },
    { code: "BPS-DEMO-0006", name: "Emma Wilson", phone: "447700900123", serviceName: "Stone Massage", date: tomorrow, hour: 10, guests: 1, status: "CONFIRMED", therapists: ["Ni Kadek Sari"], bed: "Bed 2", notes: "Tamu hotel sekitar Ubud." },
  ];

  return rows.map((row, index) => {
    const service = DEMO_SERVICES.find((s) => s.name === row.serviceName) ?? DEMO_SERVICES[0];
    const startMinute = row.hour * 60;
    const therapistRows = (row.therapists ?? []).map((name, i) => {
      const therapist = DEMO_THERAPISTS.find((t) => t.name === name);
      return { id: `rt-${index}-${i}`, therapist: { id: therapist?.id ?? `th-${i}`, name } };
    });
    const bed = DEMO_BEDS.find((b) => b.name === row.bed) ?? null;
    return {
      id: `res-${index + 1}`,
      code: row.code,
      customerId: row.customerId ?? null,
      guestName: row.name,
      guestPhone: row.phone,
      guestEmail: null,
      nationality: DEMO_USERS.find((u) => u.id === row.customerId)?.profile?.nationality ?? null,
      serviceId: service.id,
      date: row.date,
      startMinute,
      endMinute: startMinute + service.durationMinutes,
      guests: row.guests,
      notes: row.notes ?? null,
      status: row.status,
      paymentStatus: row.payment ? "PAID" : "UNPAID",
      totalAmount: service.price * row.guests,
      requiredTherapists: service.requiredTherapists,
      rejectionReason: null,
      cancelReason: null,
      confirmedAt: ["CONFIRMED", "RESCHEDULED", "COMPLETED"].includes(row.status) ? `${today}T08:00:00+08:00` : null,
      createdAt: `${row.date}T07:00:00+08:00`,
      service: { ...service },
      therapists: therapistRows,
      bed: bed ? { ...bed } : null,
      payment: row.payment ? { id: `pay-${index + 1}`, amount: service.price * row.guests, method: row.payment.method, paidAt: row.payment.paidAt } : null,
      customer: row.customerId ? { id: row.customerId, name: row.name, email: DEMO_USERS.find((u) => u.id === row.customerId)?.email ?? "" } : null,
      events: [{ id: `ev-${index}`, type: "CREATED", note: "Reservasi demo dibuat untuk data awal.", actorRole: "ADMIN", createdAt: `${row.date}T07:00:00+08:00` }],
      emailLogs: [],
    };
  });
}
