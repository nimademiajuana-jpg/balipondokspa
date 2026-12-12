import type { Metadata } from "next";
import { PaymentsPage } from "@/components/admin/payments-page";

export const metadata: Metadata = { title: "Pembayaran" };

export default function AdminPaymentsRoute() {
  return <PaymentsPage />;
}
