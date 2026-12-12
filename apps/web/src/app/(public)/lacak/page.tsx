import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackReservation } from "@/components/track-reservation";
import { getPublicSettings } from "@/lib/server";

export const metadata: Metadata = { title: "Lacak Reservasi" };

export default async function TrackPage() {
  const settings = await getPublicSettings();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Status reservasi</p>
        <h1 className="mt-1 text-[32px] leading-tight text-fg sm:text-[38px]">Lacak reservasi</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Masukkan kode reservasi dan nomor telepon yang digunakan saat memesan. Data reservasi hanya
          dapat dilihat oleh pemilik kode dan nomor tersebut.
        </p>
      </div>
      <div className="mt-8">
        <Suspense fallback={<div className="h-40 rounded-lg border border-line bg-surface" />}>
          <TrackReservation contact={{ phone: settings.phone, email: settings.email }} />
        </Suspense>
      </div>
    </div>
  );
}
