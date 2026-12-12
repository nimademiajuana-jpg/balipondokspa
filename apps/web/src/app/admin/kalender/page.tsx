import type { Metadata } from "next";
import { CalendarPage } from "@/components/admin/calendar-page";

export const metadata: Metadata = { title: "Kalender" };

export default async function AdminCalendarRoute({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  return <CalendarPage initialDate={params.date} />;
}
