import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getMe, getPublicSettings } from "@/lib/server";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([getMe(), getPublicSettings()]);
  const hours = `${String(Math.floor(settings.openMinute / 60)).padStart(2, "0")}.${String(
    settings.openMinute % 60,
  ).padStart(2, "0")}–${String(Math.floor(settings.closeMinute / 60)).padStart(2, "0")}.${String(
    settings.closeMinute % 60,
  ).padStart(2, "0")}`;
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader user={user} hours={hours} email={settings.email} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
    </div>
  );
}
