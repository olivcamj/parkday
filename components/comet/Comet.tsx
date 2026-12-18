import { cn } from "@/lib/cn";

export type CometMood = "wave" | "happy" | "calm";

const STAR = "M46 14l10.6 21.8 24 2.9-17.6 16.5 4.7 23.7L46 67.2 24.3 78.9 29 55.2 11.4 38.7l24-2.9z";

/**
 * Comet, the quest buddy.
 * - wave:  arm waves + left eye winks (Quest header)
 * - happy: squinty grin (celebrations, zoom transitions)
 * - calm:  open eyes, small smile (spinner, shake screen)
 */
export function Comet({ mood = "calm", size = 100, label, className }: { mood?: CometMood; size?: number; label?: string; className?: string }) {
  const a11y = label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true as const };
  return (
    <svg width={size} height={size * 1.04} viewBox="0 0 100 104" className={cn("overflow-visible", className)} {...a11y}>
      {mood === "wave" && (
        <g className="animate-wave [transform-box:fill-box] origin-[10%_90%]" data-motion="decor">
          <path d="M70 50 C80 44, 84 34, 86 24" fill="none" stroke="var(--color-ink)" strokeWidth={9} strokeLinecap="round" />
          <path d="M70 50 C80 44, 84 34, 86 24" fill="none" stroke="var(--color-sunshine)" strokeWidth={5} strokeLinecap="round" />
          <path d="M86 11l3 6.4 7 .8-5.2 4.8 1.4 6.9L86 26.5l-6.2 3.4 1.4-6.9-5.2-4.8 7-.8z" fill="var(--color-sunshine)" stroke="var(--color-ink)" strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      )}
      <path d={STAR} fill="var(--color-sunshine)" stroke="var(--color-ink)" strokeWidth={3.5} strokeLinejoin="round" />

      {mood === "happy" ? (
        <>
          <path d="M33 44l4 3 4-3M47 44l4 3 4-3" fill="none" stroke="var(--color-ink)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M37 53c4 6 14 6 18 0z" fill="var(--color-ink)" />
        </>
      ) : (
        <>
          <g className={cn(mood === "wave" && "animate-wink [transform-box:fill-box] origin-center")}>
            <ellipse cx="39" cy="45" rx="4" ry="5" fill="var(--color-ink)" />
            <circle cx="40.4" cy="43.4" r="1.4" fill="#fff" />
          </g>
          <ellipse cx="53" cy="45" rx="4" ry="5" fill="var(--color-ink)" />
          <circle cx="54.4" cy="43.4" r="1.4" fill="#fff" />
          <path d="M38 55c4 5 12 5 16 0" fill="none" stroke="var(--color-ink)" strokeWidth={3} strokeLinecap="round" />
        </>
      )}
      {mood === "wave" && <path d="M40 38l-6-3M52 38l6-3" stroke="var(--color-ink)" strokeWidth={2.5} strokeLinecap="round" />}
      <circle cx="32" cy="53" r="3" fill="var(--color-blush)" />
      <circle cx="60" cy="53" r="3" fill="var(--color-blush)" />
    </svg>
  );
}

/** Four-point sparkle used for star dust. */
export function Sparkle({ size = 12, color = "var(--color-sunshine)" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" />
    </svg>
  );
}
