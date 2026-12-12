import type { Metadata } from "next";
import { BedsPage } from "@/components/admin/beds-page";

export const metadata: Metadata = { title: "Bed" };

export default function AdminBedsRoute() {
  return <BedsPage />;
}
