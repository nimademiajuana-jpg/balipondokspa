import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Daftar" };

export default async function RegisterPage() {
  const user = await getMe();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/akun");

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Akun pelanggan</p>
        <h1 className="mt-1 text-[32px] leading-tight text-fg">Buat akun</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Akun memudahkan Anda melihat riwayat reservasi dan status pembayaran. Reservasi tetap dapat
          dilakukan tanpa akun.
        </p>
      </div>
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
        <RegisterForm />
      </div>
    </div>
  );
}
