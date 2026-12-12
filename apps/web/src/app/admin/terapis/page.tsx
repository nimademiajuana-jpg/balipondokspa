import type { Metadata } from "next";
import { TherapistsPage } from "@/components/admin/therapists-page";

export const metadata: Metadata = { title: "Terapis & Jadwal" };

export default function AdminTherapistsRoute() {
  return <TherapistsPage />;
}
