import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getMe } from "@/lib/server";

export const metadata: Metadata = { title: "Dashboard Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getMe();
  if (!user) redirect("/masuk?next=/admin");
  if (user.role !== "ADMIN") redirect("/akun");
  return <AdminShell user={user}>{children}</AdminShell>;
}
