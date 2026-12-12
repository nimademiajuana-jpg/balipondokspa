"use client";

import { useEffect, useState } from "react";
import { Globe2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { t, type Lang } from "@/lib/i18n";

export function LanguageSwitcher({
  variant = "light",
  className,
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const [lang, setLang] = useState<Lang>("id");

  useEffect(() => {
    const cookieEn = document.cookie.split("; ").some((row) => row === "bps_lang=en");
    setLang(cookieEn ? "en" : "id");
  }, []);

  function change(next: Lang) {
    if (next === lang) return;
    document.cookie = `bps_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    setLang(next);
    document.documentElement.lang = next;
    window.location.reload();
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border p-0.5",
        variant === "dark" ? "border-white/20 bg-white/5" : "border-line bg-bg/70",
        className,
      )}
      role="group"
      aria-label={t("Pilih bahasa")}
    >
      <Globe2 className={cn("ml-1 h-3 w-3", variant === "dark" ? "text-white/60" : "text-muted")} aria-hidden />
      {(["id", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => change(code)}
          aria-pressed={lang === code}
          className={cn(
            "h-6 rounded px-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors",
            lang === code
              ? variant === "dark"
                ? "bg-accent text-fg"
                : "bg-brand text-white"
              : variant === "dark"
                ? "text-white/70 hover:text-white"
                : "text-muted hover:text-fg",
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
