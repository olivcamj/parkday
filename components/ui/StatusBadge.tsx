import { cn } from "@/lib/cn";
import type { FitStatus } from "@/lib/ride-fit";

/** Matches groupFit() results in lib/ride-fit.ts. Every badge has words, never color alone. */
export type Status = FitStatus;

const config: Record<Status, { label: string; className: string; icon: string }> = {
  together: { label: "All 3 together", className: "text-together bg-together-bg", icon: "M5 12l5 5 9-10" },
  split: { label: "Split 2 + 1", className: "text-split bg-split-bg", icon: "M8 5v14M16 5v14" },
  swap: { label: "Child Swap", className: "text-swap bg-swap-bg", icon: "M7 7h11l-3-3M17 17H6l3 3" },
  // Outlined so it never reads as a "yes"
  check: { label: "Check height", className: "text-check bg-white border-2 border-check-ring", icon: "M12 8v5M12 17h.01" },
  short: { label: "Too short", className: "text-short bg-short-bg", icon: "M6 6l12 12M18 6L6 18" },
  ask: { label: "Ask at ride", className: "text-ask bg-ask-bg", icon: "M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01" },
};

export function StatusBadge({ status, label, className }: { status: Status; label?: string; className?: string }) {
  const c = config[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold", c.className, className)}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={c.icon} />
      </svg>
      {label ?? c.label}
    </span>
  );
}
