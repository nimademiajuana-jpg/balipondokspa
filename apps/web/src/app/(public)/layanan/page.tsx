import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Clock, Users } from "lucide-react";
import { BaliDivider } from "@/components/ornament";
import { ServicesAccordion } from "@/components/services-accordion";
import { getServices } from "@/lib/server";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: "Layanan & Paket" };

export default async function ServicesPage() {
  const services = await getServices();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
          {t("Menu perawatan")}
        </p>
        <h1 className="mt-1 text-[34px] leading-tight text-fg sm:text-[42px]">
          {t("Layanan & Paket")}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted">
          {t("Harga tertera per orang dan belum termasuk pembayaran di lokasi. Durasi menentukan panjang penggunaan terapis dan bed. Untuk treatment dengan dua terapis, keduanya ditugaskan oleh admin.")}
        </p>
      </div>

      <div className="mx-auto mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-x-5 gap-y-2 border-y border-line py-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-brand" />{t("Durasi tercantum per treatment")}</span>
        <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-brand" />{t("Jumlah terapis sesuai kebutuhan")}</span>
        <span>{t("Pembayaran di lokasi · Cash, debit, atau kredit")}</span>
      </div>

      <div className="mt-8">
        <ServicesAccordion services={services} />
      </div>

      <BaliDivider className="my-10" />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-serif text-xl text-fg">{t("Sudah menemukan perawatan yang cocok?")}</p>
          <p className="mt-1 text-sm text-muted">{t("Pilih tanggal dan waktu, lalu kirim permintaan reservasi.")}</p>
        </div>
        <Link
          href="/reservasi"
          className="inline-flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {t("Buat Reservasi")} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
