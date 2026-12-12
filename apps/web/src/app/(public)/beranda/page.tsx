import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CalendarCheck, Check, Clock, Mail, MapPin, Phone, ShieldCheck, Sparkles, UserRoundCheck } from "lucide-react";
import { BaliCorner, BaliDivider, OrnamentBand } from "@/components/ornament";
import { getPublicSettings, getServices } from "@/lib/server";
import { durationLabel, rupiah, serviceDescription } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Reservasi Online",
};

export default async function HomePage() {
  const [services, settings] = await Promise.all([getServices(), getPublicSettings()]);
  const featured = services.filter((s) => s.category === "SERVICE").slice(0, 6);
  const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}.${String(min % 60).padStart(2, "0")}`;

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-14 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16 lg:pb-20">
          <div className="relative z-10">
            <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              <span className="h-px w-6 bg-accent" aria-hidden />
              Ubud · Gianyar · Bali
            </p>
            <h1 className="max-w-xl text-balance font-serif text-[36px] leading-[1.12] text-fg sm:text-[46px] lg:text-[52px]">
              {t("Tenangnya ritual Bali, tertata dalam satu reservasi.")}
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
              {t("Pilih treatment, tanggal, dan waktu yang Anda inginkan. Admin Bali Pondok Spa memeriksa ketersediaan terapis dan bed, lalu mengonfirmasi jadwal Anda secara personal.")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/reservasi"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
              >
                <CalendarCheck className="h-4 w-4" />
                {t("Buat Reservasi")}
              </Link>
              <Link
                href="/layanan"
                className="inline-flex h-12 items-center gap-2 rounded-md border border-brand/35 px-5 text-sm font-semibold text-brand transition-colors hover:bg-brand/5"
              >
                {t("Lihat layanan")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-1 gap-x-6 gap-y-3 border-t border-line pt-5 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t("Jam operasional")}</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-fg">
                  <Clock className="h-3.5 w-3.5 text-brand" /> {hhmm(settings.openMinute)}–{hhmm(settings.closeMinute)} WITA
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t("Konfirmasi")}</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-fg">
                  <UserRoundCheck className="h-3.5 w-3.5 text-brand" /> {t("Oleh admin")}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t("Pembayaran")}</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-fg">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" /> {t("Di lokasi")}
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <div className="absolute -right-10 -top-10 h-40 w-40 text-accent/30" aria-hidden>
              <BaliCorner className="h-full w-full" />
            </div>
            <div className="relative overflow-hidden rounded-lg border border-line bg-surface shadow-[0_20px_60px_-35px_rgba(43,29,20,0.5)]">
              <div className="bali-pattern border-b border-line bg-accent-soft/50 px-6 py-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand">Cara reservasi</p>
                <p className="mt-1 font-serif text-xl text-fg">Tiga langkah, tanpa akun</p>
              </div>
              <ol className="divide-y divide-line">
                {[
                  ["Pilih treatment dan waktu", "Lihat harga, durasi, dan jumlah terapis pada tiap treatment."],
                  ["Kirim permintaan", "Reservasi masuk sebagai Request Received — belum menjadi jadwal pasti."],
                  ["Admin mengonfirmasi", "Admin menetapkan terapis dan bed, lalu jadwal Anda dikonfirmasi."],
                ].map(([title, body], index) => (
                  <li key={title} className="flex gap-4 px-6 py-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent-soft text-xs font-bold text-brand">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-fg">{title}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="flex items-center gap-2 border-t border-line bg-bg/70 px-6 py-3 text-[11px] text-muted">
                <Check className="h-3.5 w-3.5 text-success" aria-hidden />
                Penentuan terapis dilakukan admin setelah memeriksa ketersediaan.
              </div>
            </div>
          </div>
        </div>
      </section>

      <OrnamentBand />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">{t("Menu perawatan")}</p>
            <h2 className="mt-1 text-[28px] text-fg">{t("Layanan yang tersedia")}</h2>
          </div>
          <Link href="/layanan" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            {t("Semua layanan & paket")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="mt-8 rounded-md border border-line bg-surface px-4 py-6 text-sm text-muted">
            Belum ada layanan aktif. Admin dapat menambahkannya dari dashboard.
          </p>
        ) : (
          <div className="mt-7 border-t border-line">
            {featured.map((service) => (
              <Link
                key={service.id}
                href={`/reservasi?service=${service.id}`}
                className="group grid gap-3 border-b border-line py-4 transition-colors hover:bg-surface/70 sm:grid-cols-[1.4fr_0.9fr_auto] sm:items-center sm:gap-6 sm:px-2"
              >
                <div>
                  <p className="flex items-center gap-2 text-[15px] font-semibold text-fg group-hover:text-brand">
                    {service.name}
                    {service.requiredTherapists > 1 ? (
                      <span className="rounded border border-accent/30 bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                        {service.requiredTherapists} terapis
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 line-clamp-1 max-w-xl text-[13px] text-muted">{serviceDescription(service)}</p>
                </div>
                <p className="text-[12px] text-muted">
                  {durationLabel(service.durationMinutes)} · {service.requiredTherapists} terapis
                </p>
                <p className="tabular text-right text-[15px] font-semibold text-fg">{rupiah(service.price)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-3 lg:gap-12">
          {[
            {
              icon: ShieldCheck,
              title: "Tidak ada double booking",
              body: "Sistem memeriksa benturan jadwal terapis dan bed, termasuk jeda antar perawatan, sebelum admin mengonfirmasi.",
            },
            {
              icon: Sparkles,
              title: "Treatment dengan dua terapis",
              body: "Four Hands dan treatment lain yang membutuhkan lebih dari satu terapis ditugaskan secara terpisah per terapis.",
            },
            {
              icon: Clock,
              title: "Mengikuti jam operasional",
              body: `Reservasi dibatasi pada jam operasional ${hhmm(settings.openMinute)}–${hhmm(settings.closeMinute)} WITA dan durasi treatment yang dipilih.`,
            },
          ].map((item) => (
            <div key={item.title} className="border-t border-line pt-5">
              <item.icon className="h-5 w-5 text-brand" aria-hidden />
              <h3 className="mt-3 font-sans text-[15px] font-semibold text-fg">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Kunjungan</p>
          <h2 className="mt-1 text-[28px] text-fg">{t("Sebelum Anda datang")}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            Datang sekitar 10 menit sebelum jadwal agar Anda dapat beristirahat sejenak. Pembayaran
            dilakukan di lokasi setelah layanan, dan admin akan mencatatnya pada reservasi Anda.
          </p>
          <BaliDivider className="my-6 max-w-sm" />
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><span className="font-medium text-fg">Jam operasional</span><br /><span className="text-muted">Setiap hari {hhmm(settings.openMinute)}–{hhmm(settings.closeMinute)} WITA</span></span></li>
            <li className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><span className="font-medium text-fg">Lokasi</span><br /><span className="text-muted">{settings.address}</span>{settings.mapsUrl ? <><br /><a href={settings.mapsUrl} target="_blank" rel="noreferrer" className="text-[12px] font-semibold text-brand hover:underline">Buka di Google Maps</a></> : null}</span></li>
            <li className="flex gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><span className="font-medium text-fg">Kontak</span><br /><a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="text-muted hover:text-brand">{settings.phone}</a></span></li>
            <li className="flex gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" /><span><span className="font-medium text-fg">Email</span><br /><a href={`mailto:${settings.email}`} className="text-muted hover:text-brand">{settings.email}</a></span></li>
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-surface p-6 sm:p-7">
          <h3 className="font-serif text-xl text-fg">{t("Kebijakan pembatalan")}</h3>
          <div className="mt-3 flex gap-2 rounded-md border border-warning/30 bg-warning-soft px-3 py-2.5 text-[12px] leading-relaxed text-[#6f5310]">
            <span className="font-semibold">TBD.</span>
            <span>
              Batas waktu pembatalan (X jam sebelum jadwal) belum ditetapkan pemilik spa. Sistem tidak
              menerapkan angka kebijakan sendiri. Hubungi admin untuk perubahan atau pembatalan.
            </span>
          </div>
          <ul className="mt-5 space-y-2.5 text-sm text-muted">
            <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />Permintaan reservasi tidak langsung dikonfirmasi.</li>
            <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />Admin menentukan terapis dan bed sesuai ketersediaan.</li>
            <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />Anda dapat melacak status dengan kode reservasi dan nomor telepon.</li>
          </ul>
          <Link href="/lacak" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            Lacak reservasi Anda <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="relative overflow-hidden bg-brand text-white">
        <div className="bali-pattern absolute inset-0 opacity-20" aria-hidden />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Siap memulai?</p>
            <h2 className="mt-1 max-w-lg font-serif text-[26px] leading-snug text-white sm:text-[30px]">
              Pilih waktu Anda, kami urus ketersediaan terapis dan bed.
            </h2>
          </div>
          <Link
            href="/reservasi"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-accent px-6 text-sm font-semibold text-fg transition-colors hover:bg-[#b3832f]"
          >
            <CalendarCheck className="h-4 w-4" />
            Buat Reservasi
          </Link>
        </div>
      </section>
    </>
  );
}
