import type { Metadata } from "next";
import { CustomersPage } from "@/components/admin/customers-page";

export const metadata: Metadata = { title: "Pelanggan" };

export default function AdminCustomersRoute() {
  return <CustomersPage />;
}
