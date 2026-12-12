"use client";

import { useMemo, useState } from "react";
import { cn, formatDateID, rupiah } from "@/lib/utils";
import { locale } from "@/lib/i18n";

export type ChartPoint = { date: string; value: number };

const PLOT_HEIGHT = 200;
const TOP_PAD = 22;

/** Build a "nice" axis scale (0 → max) with evenly spaced ticks. */
export function niceScale(maxValue: number, targetTicks = 4, integer = false) {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { max: integer ? targetTicks : 0, ticks: [0] };
  }
  const rough = maxValue / targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow;
  const factor = [1, 2, 2.5, 5, 10].find((f) => f >= norm) ?? 10;
  let step = factor * pow;
  if (integer) step = Math.max(1, Math.ceil(step));
  const max = Math.ceil(maxValue / step) * step;
  const count = Math.round(max / step);
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
  return { max, ticks };
}

/** Compact Rupiah for axis labels and bar captions. */
export function compactRupiah(value: number) {
  if (!value) return "Rp0";
  if (value >= 1_000_000_000) {
    return `Rp${(value / 1_000_000_000).toLocaleString(locale(), { maximumFractionDigits: 1 })} M`;
  }
  if (value >= 1_000_000) {
    return `Rp${(value / 1_000_000).toLocaleString(locale(), { maximumFractionDigits: 1 })} jt`;
  }
  if (value >= 10_000) {
    return `Rp${Math.round(value / 1_000).toLocaleString(locale())} rb`;
  }
  return `Rp${value.toLocaleString(locale())}`;
}

function axisDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function shortDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function DailyBarChart({
  points,
  kind,
  barClassName,
  highestClassName,
  accentTextClassName,
  emptyMessage,
  emptyHint,
  axisTitle,
}: {
  points: ChartPoint[];
  kind: "count" | "currency";
  barClassName: string;
  highestClassName: string;
  accentTextClassName: string;
  emptyMessage: string;
  emptyHint?: string;
  axisTitle: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);

  const total = points.reduce((sum, point) => sum + point.value, 0);
  const maxValue = points.reduce((best, point) => Math.max(best, point.value), 0);
  const { max, ticks } = useMemo(
    () => niceScale(maxValue, 4, kind === "count"),
    [maxValue, kind],
  );

  const highestValue = maxValue;
  const labelIndices = useMemo(() => {
    const count = points.length;
    if (count <= 12) return new Set(points.map((_, index) => index));
    const wanted = 10;
    const indexes = new Set<number>();
    for (let k = 0; k < wanted; k += 1) {
      indexes.add(Math.round((k * (count - 1)) / (wanted - 1)));
    }
    indexes.add(0);
    indexes.add(count - 1);
    return indexes;
  }, [points]);

  const showAllValues =
    kind === "count" ? points.length <= 31 : points.length <= 7;
  const active = hovered ?? pinned;
  const activePoint = active !== null ? points[active] : null;

  const axisLabel = (value: number) =>
    kind === "currency" ? compactRupiah(value) : String(value);
  const barLabel = (value: number) =>
    kind === "currency" ? compactRupiah(value) : String(value);
  const tooltipValue = (value: number) =>
    kind === "currency" ? rupiah(value) : `${value.toLocaleString(locale())} reservasi`;

  const axisWidth = kind === "currency" ? 64 : 34;
  const needsScroll = points.length > 90;
  const minWidth = needsScroll ? `${points.length * 10}px` : "100%";

  if (points.length === 0 || total === 0) {
    return (
      <div className="rounded-md border border-dashed border-line bg-bg/40 px-4 py-8 text-center">
        <p className="text-[12px] font-medium text-fg">{emptyMessage}</p>
        <p className="mt-1 text-[10px] text-muted">
          {emptyHint ?? "Data akan muncul otomatis setelah transaksi tercatat."}
        </p>
      </div>
    );
  }

  return (
    <div className="select-none">
      <div className="flex gap-1.5">
        {/* Y axis */}
        <div className="flex shrink-0 items-center gap-1">
          <div className="flex items-center justify-center" style={{ height: PLOT_HEIGHT }}>
            <span
              className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted"
              style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              {axisTitle}
            </span>
          </div>
          <div className="relative" style={{ width: axisWidth, height: PLOT_HEIGHT }}>
            <div
              className="absolute inset-x-0 bottom-0"
              style={{ height: PLOT_HEIGHT - TOP_PAD }}
            >
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="tabular absolute right-0 -translate-y-1/2 whitespace-nowrap pr-1 text-right text-[9px] leading-none text-muted"
                  style={{ bottom: `${max > 0 ? (tick / max) * 100 : 0}%` }}
                >
                  {axisLabel(tick)}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Plot */}
        <div className="min-w-0 flex-1">
          <div className="overflow-x-auto pb-1">
            <div style={{ minWidth }}>
              <div className="relative" style={{ height: PLOT_HEIGHT }}>
                <div
                  className="absolute inset-x-0 bottom-0"
                  style={{ top: TOP_PAD }}
                >
                  {/* horizontal grid lines */}
                  {ticks.map((tick) => (
                    <div
                      key={tick}
                      className={cn(
                        "absolute inset-x-0 border-t",
                        tick === 0 ? "border-line-strong" : "border-line/60",
                      )}
                      style={{ bottom: `${max > 0 ? (tick / max) * 100 : 0}%` }}
                    />
                  ))}

                  {/* bars */}
                  <div className="relative flex h-full items-end gap-[2px]">
                    {points.map((point, index) => {
                      const pct = max > 0 ? (point.value / max) * 100 : 0;
                      const isHighest = highestValue > 0 && point.value === highestValue;
                      const isActive = active === index;
                      const showLabel =
                        point.value > 0 && (showAllValues || isHighest);
                      return (
                        <button
                          key={point.date}
                          type="button"
                          onMouseEnter={() => setHovered(index)}
                          onMouseLeave={() => setHovered(null)}
                          onFocus={() => setHovered(index)}
                          onBlur={() => setHovered(null)}
                          onClick={() => setPinned((prev) => (prev === index ? null : index))}
                          className="group relative flex h-full flex-1 cursor-pointer flex-col justify-end outline-none"
                          aria-label={`${formatDateID(point.date)}: ${tooltipValue(point.value)}${
                            isHighest ? " (tertinggi)" : ""
                          }`}
                          aria-pressed={pinned === index}
                          title={`${shortDate(point.date)} · ${tooltipValue(point.value)}`}
                        >
                          {showLabel ? (
                            <span
                              className={cn(
                                "tabular absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[8px] font-semibold leading-none",
                                isHighest ? accentTextClassName : "text-muted",
                              )}
                              style={{ bottom: `calc(${pct}% + 4px)` }}
                            >
                              {barLabel(point.value)}
                            </span>
                          ) : null}
                          {point.value > 0 ? (
                            <span
                              className={cn(
                                "w-full rounded-t-[2px] transition-all",
                                isHighest ? highestClassName : barClassName,
                                isActive ? "opacity-100 ring-1 ring-brand/25" : "",
                              )}
                              style={{ height: `${Math.max(pct, 1.5)}%` }}
                            />
                          ) : (
                            <span
                              className={cn(
                                "w-full rounded-t-[1px] bg-line-strong/60 transition-colors",
                                isActive ? "bg-line-strong" : "",
                              )}
                              style={{ height: "3px" }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* tooltip */}
                {activePoint ? (
                  <div
                    className="pointer-events-none absolute top-0 z-20 -translate-x-1/2"
                    style={{
                      left: `${Math.min(88, Math.max(12, ((active! + 0.5) / points.length) * 100))}%`,
                    }}
                  >
                    <div className="whitespace-nowrap rounded-md border border-line bg-surface px-2.5 py-1.5 text-center shadow-sm">
                      <p className="text-[9px] leading-tight text-muted">{formatDateID(activePoint.date)}</p>
                      <p className="tabular mt-0.5 text-[11px] font-semibold leading-tight text-fg">
                        {tooltipValue(activePoint.value)}
                      </p>
                      {activePoint.value === highestValue && highestValue > 0 ? (
                        <p className={cn("mt-0.5 text-[8px] font-semibold uppercase tracking-wide", accentTextClassName)}>
                          Tertinggi
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* X axis labels */}
              <div className="relative mt-2 flex gap-[2px]">
                {points.map((point, index) => (
                  <div key={point.date} className="relative h-3 min-w-0 flex-1">
                    {labelIndices.has(index) ? (
                      <span
                        className={cn(
                          "absolute top-0 whitespace-nowrap text-[8px] leading-none text-muted",
                          index === 0
                            ? "left-0"
                            : index === points.length - 1
                              ? "right-0"
                              : "left-1/2 -translate-x-1/2",
                        )}
                      >
                        {axisDate(point.date)}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-center text-[9px] font-medium uppercase tracking-[0.08em] text-muted">
                Tanggal
              </p>
            </div>
          </div>
        </div>
      </div>

      {needsScroll ? (
        <p className="mt-1 text-right text-[9px] text-muted">Geser grafik ke samping untuk melihat seluruh tanggal →</p>
      ) : null}

      <p className="mt-1.5 text-[9px] leading-relaxed text-muted">
        Klik atau arahkan kursor pada batang untuk melihat angka. Batang bertanda{" "}
        <span className={cn("mx-0.5 inline-block h-2 w-2 rounded-sm align-middle", highestClassName)} />
        {" "}adalah nilai tertinggi pada rentang ini.
      </p>
    </div>
  );
}
