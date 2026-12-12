import type { Metadata } from "next";
import { ServicesPage } from "@/components/admin/services-page";

export const metadata: Metadata = { title: "Layanan & Paket" };

export default function AdminServicesRoute() {
  return <ServicesPage />;
}
