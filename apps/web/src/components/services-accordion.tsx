"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Flower2,
  HandHeart,
  Leaf,
  Sparkles,
  Users,
} from "lucide-react";
import { cn, durationLabel, rupiah, serviceDescription } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { Service } from "@/lib/types";

type Group = {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof HandHeart;
  services: Service[];
};

function groupServices(services: Service[]): Group[] {
  const packages = services.filter((s) => s.category === "PACKAGE");
  const singles = services.filter((s) => s.category !== "PACKAGE");
  const massageNames = ["Balinese Massage", "Aromatherapy Massage", "Deep Tissue Massage", "Stone Massage", "Four Hands"];
  const massage = singles.filter((s) => massageNames.includes(s.name));
  const facial = singles.filter((s) => s.name === "Facial");
  const body = singles.filter(
    (s) => !massageNames.includes(s.name) && s.name !== "Facial",
  );

  return [
    {
      id: "massage",
      title: "Pijat & Massage",
      subtitle: "Pijat tradisional dan terapi tekanan",
      icon: HandHeart,
      services: massage,
    },
    {
      id: "facial",
      title: "Wajah & Kulit",
      subtitle: "Perawatan wajah dan kulit",
      icon: Sparkles,
      services: facial,
    },
    {
      id: "body",
      title: "Tubuh & Relaksasi",
      subtitle: "Lulur, refleksi, dan perawatan tubuh",
      icon: Leaf,
      services: body,
    },
    {
      id: "packages",
      title: "Paket Perawatan",
      subtitle: "Kombinasi treatment dalam satu sesi",
      icon: Flower2,
      services: packages,
    },
  ].filter((group) => group.services.length > 0);
}

export function ServicesAccordion({ services }: { services: Service[] }) {
  const groups = useMemo(() => groupServices(services), [services]);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="grid items-start gap-3 sm:grid-cols-2">
      {groups.map((group) => {
        const expanded = open === group.id;
        return (
          <section
            key={group.id}
            className={cn(
              "overflow-hidden rounded-lg border bg-surface transition-colors",
              expanded ? "border-brand/40 shadow-sm" : "border-line hover:border-line-strong",
            )}
          >
            <button
              type="button"
              onClick={() => setOpen(expanded ? null : group.id)}
              aria-expanded={expanded}
              className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
            >
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors",
                  expanded ? "border-accent/40 bg-accent-soft text-brand" : "border-line bg-bg text-brand",
                )}
              >
                <group.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-[17px] font-semibold leading-tight text-fg">
                  {t(group.title)}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted">
                  {t(group.subtitle)} · {`${group.services.length} ${t("layanan")}`}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted transition-transform duration-300",
                  expanded ? "rotate-180 text-brand" : "",
                )}
                aria-hidden
              />
            </button>

            <div
              className={cn(
                "grid transition-all duration-300 ease-out",
                expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <div className="border-t border-line">
                  {group.services.map((service) => (
                    <article key={service.id} className="border-b border-line last:border-b-0">
                      <div className="px-4 py-4 sm:px-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-sans text-[13px] font-semibold text-fg">{service.name}</h3>
                            <p className="mt-1 text-[11px] leading-relaxed text-muted">
                              {serviceDescription(service)}
                            </p>
                          </div>
                          <p className="tabular shrink-0 text-right text-[13px] font-semibold text-fg">
                            {rupiah(service.price)}
                            <span className="block text-[9px] font-normal text-muted">{t("per orang")}</span>
                          </p>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3 w-3" /> {durationLabel(service.durationMinutes)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3 w-3" /> {`${service.requiredTherapists} ${t("terapis")}`}
                          </span>
                          <Link
                            href={`/reservasi?service=${service.id}`}
                            className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-brand hover:underline"
                          >
                            {t("Pilih layanan")} <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
