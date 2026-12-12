import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-md border border-line bg-surface", className)}>
      {title || action ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-sans text-[13px] font-semibold text-fg">{title}</h2>
            {description ? <p className="mt-0.5 text-[11px] text-muted">{description}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      <div className={cn("px-4 py-4 sm:px-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: "default" | "warning" | "success" | "danger";
}) {
  const toneClass = {
    default: "text-brand bg-brand/5",
    warning: "text-[#8a6416] bg-warning-soft",
    success: "text-success bg-success-soft",
    danger: "text-danger bg-danger-soft",
  }[tone];

  return (
    <div className="rounded-md border border-line bg-surface px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
        <span className={cn("flex h-7 w-7 items-center justify-center rounded", toneClass)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="tabular mt-2 font-serif text-[26px] font-bold leading-none text-fg">{value}</p>
      {hint ? <p className="mt-1.5 text-[11px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

export function TableShell({
  children,
  className,
  tableClassName,
}: {
  children: React.ReactNode;
  className?: string;
  tableClassName?: string;
}) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className={cn("w-full min-w-[720px] border-collapse text-left text-[13px]", tableClassName)}>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-line px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("border-b border-line/70 px-3 py-3 align-middle", className)}>{children}</td>;
}

export function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
      <div className="mt-0.5 text-[13px] text-fg">{children}</div>
    </div>
  );
}
