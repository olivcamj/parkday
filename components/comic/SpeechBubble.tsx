import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tail = "left" | "up" | "down" | "none";

const tails: Record<Exclude<Tail, "none">, { box: string; path: string; mask: string; w: number; h: number }> = {
  // Points at a speaker to the left (Comet in the Quest header)
  left: { box: "absolute -left-5 bottom-1.5", path: "M24 2 L2 20 L24 14 Z", mask: "M25 3.5 L25 13", w: 26, h: 22 },
  // Points up at a speaker above (spinner, shake screen)
  up: { box: "absolute left-1/2 -top-[19px] -ml-2", path: "M2 22 L14 2 L22 22 Z", mask: "M4 23.5 H20", w: 30, h: 24 },
  // Points down at a speaker below (photo booth)
  down: { box: "absolute left-8 -bottom-[21px]", path: "M2 2 L26 2 L30 24 Z", mask: "M3 3.5 H25", w: 34, h: 26 },
};

/** Comic speech bubble with an inked tail. Lettering is uppercase Shantell Sans. */
export function SpeechBubble({ children, tail = "left", className }: { children: ReactNode; tail?: Tail; className?: string }) {
  const t = tail === "none" ? null : tails[tail];
  return (
    <div className={cn("relative", className)}>
      {t && (
        <svg width={t.w} height={t.h} viewBox={`0 0 ${t.w} ${t.h}`} aria-hidden="true" className={t.box}>
          <path d={t.path} fill="#fff" stroke="var(--color-ink)" strokeWidth={3} strokeLinejoin="round" />
          {/* Covers the bubble border where the tail joins, so it looks like one shape */}
          <path d={t.mask} stroke="#fff" strokeWidth={4} />
        </svg>
      )}
      <div className="rounded-bubble bg-white px-3.5 py-2.5 font-bubble text-[15px] font-extrabold uppercase leading-snug text-ink ink-border-thick">
        {children}
      </div>
    </div>
  );
}
