import type { Metadata } from "next";
import { ReportsPage } from "@/components/admin/reports-page";

export const metadata: Metadata = { title: "Laporan" };

export default function AdminReportsRoute() {
  return <ReportsPage />;
}
