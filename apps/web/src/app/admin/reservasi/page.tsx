import type { Metadata } from "next";
import { ReservationsPage } from "@/components/admin/reservations-page";

export const metadata: Metadata = { title: "Reservasi" };

export default async function AdminReservationsRoute({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const params = await searchParams;
  return <ReservationsPage initialSearch={params.search ?? ""} />;
}
