import { cn } from "@/lib/utils";

export function BaliDivider({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-accent/70", className)} aria-hidden>
      <span className="h-px flex-1 bg-line" />
      <svg width="88" height="14" viewBox="0 0 88 14" fill="none">
        <path d="M1 7h20" stroke="currentColor" strokeWidth="1" />
        <path d="M67 7h20" stroke="currentColor" strokeWidth="1" />
        <path d="M44 1.5c3 2.4 5.5 4.2 5.5 5.5S47 10.1 44 12.5c-3-2.4-5.5-4.2-5.5-5.5S41 3.9 44 1.5Z" stroke="currentColor" strokeWidth="1" />
        <circle cx="44" cy="7" r="1.4" fill="currentColor" />
        <path d="M31 7c2.2-3 4.2-4 5.5-4S38.8 4 41 7c-2.2 3-4.2 4-5.5 4S33.2 10 31 7Z" stroke="currentColor" strokeWidth="1" />
        <path d="M57 7c-2.2-3-4.2-4-5.5-4S49.2 4 47 7c2.2 3 4.2 4 5.5 4S54.8 10 57 7Z" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LeafMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path
        d="M26 4C13 6 5 14 5 26c10 1 19-6 21-22Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M7 25c4-6 8-9 15-13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function BaliCorner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden>
      <path d="M2 2h58M2 2v58" stroke="currentColor" strokeWidth="1" />
      <path d="M2 22h38M22 2v38" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
      <path d="M12 44c12 0 20-8 20-20" stroke="currentColor" strokeWidth="1" opacity="0.8" />
      <circle cx="32" cy="12" r="1.6" fill="currentColor" />
      <path d="M46 2c0 12 6 20 16 24" stroke="currentColor" strokeWidth="0.8" opacity="0.5" />
    </svg>
  );
}

export function OrnamentBand({ className }: { className?: string }) {
  return (
    <div className={cn("overflow-hidden border-y border-line bg-accent-soft/40", className)} aria-hidden>
      <svg className="h-8 w-full" preserveAspectRatio="none" viewBox="0 0 800 32">
        <defs>
          <pattern id="bali-band" width="80" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 16h22" stroke="#C8963E" strokeWidth="0.8" opacity="0.55" />
            <path d="M58 16h22" stroke="#C8963E" strokeWidth="0.8" opacity="0.55" />
            <path d="M40 6c4 4 8 7 8 10s-4 6-8 10c-4-4-8-7-8-10s4-6 8-10Z" stroke="#C8963E" strokeWidth="0.9" fill="none" />
            <circle cx="40" cy="16" r="1.3" fill="#C8963E" />
          </pattern>
        </defs>
        <rect width="800" height="32" fill="url(#bali-band)" />
      </svg>
    </div>
  );
}
