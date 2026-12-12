import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountView } from "@/components/account-view";
import { getMe, getMyReservations } from "@/lib/server";

export const metadata: Metadata = { title: "Akun Saya" };

export default async function AccountPage() {
  const user = await getMe();
  if (!user) redirect("/masuk?next=/akun");
  const reservations = await getMyReservations().catch(() => []);
  return <AccountView user={user} initialReservations={reservations} />;
}
