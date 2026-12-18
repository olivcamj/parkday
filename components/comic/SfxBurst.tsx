import { cn } from "@/lib/cn";

const BURST =
  "M95 2 L110 26 L140 8 L136 34 L182 28 L152 50 L186 66 L144 68 L156 94 L120 78 L104 96 L90 76 L62 94 L64 70 L18 80 L40 56 L2 44 L44 36 L24 10 L64 24 L72 2 L86 22 Z";

/**
 * Jagged sound-effect burst: KA-POW!, SPLASH!, WHOOSH!
 * Decorative: the same message must also exist as real text nearby for screen readers.
 */
export function SfxBurst({
  word,
  size = "md",
  animate = true,
  className,
}: {
  word: string;
  size?: "sm" | "md" | "lg";
  animate?: boolean;
  className?: string;
}) {
  const dims = { sm: [120, 62, 20], md: [170, 100, 30], lg: [270, 150, 44] }[size];
  const [w, h, font] = dims;
  return (
    <div
      aria-hidden="true"
      className={cn("relative grid place-items-center", animate && "animate-burst", className)}
      style={{ width: w, height: h }}
    >
      <svg width={w} height={h} viewBox="0 0 190 96" preserveAspectRatio="none" className="absolute inset-0">
        <path d={BURST} fill="var(--color-caption)" stroke="var(--color-ink)" strokeWidth={3.5} strokeLinejoin="round" />
      </svg>
      <span
        className="relative -rotate-6 font-display tracking-widest text-coral"
        style={{ fontSize: font, textShadow: "2px 2px 0 var(--color-ink)" }}
      >
        {word}
      </span>
    </div>
  );
}
