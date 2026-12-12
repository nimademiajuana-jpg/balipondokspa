import type { Metadata } from "next";
import { SettingsPage } from "@/components/admin/settings-page";

export const metadata: Metadata = { title: "Pengaturan" };

export default function AdminSettingsRoute() {
  return <SettingsPage />;
}
