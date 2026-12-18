import { Comet, Sparkle } from "./Comet";

const DUST = ["var(--color-sunshine)", "var(--color-blush)", "var(--color-mint)", "#fff"];

function ellipse(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`;
}

/**
 * Comet flies an invisible ellipse while the ellipse itself slowly rotates.
 * Lap (1.6s) and rotation (5.3s) don't line up, so the loop rarely repeats.
 * lg = full-screen loader, sm = inline (e.g. "Getting fresh wait times").
 */
export function CometSpinner({ size = "lg", label = "Loading" }: { size?: "lg" | "sm"; label?: string }) {
  const lg = size === "lg";
  const box = lg ? 230 : 44;
  const c = box / 2;
  const path = lg ? ellipse(c, c, 98, 46) : ellipse(c, c, 18, 9);
  const lap = 1.6;
  const count = lg ? 12 : 6;
  const trail = Array.from({ length: count }, (_, i) => ({
    size: Math.round((lg ? 16 : 7) - ((lg ? 10 : 3) * i) / (count - 1)),
    color: DUST[i % DUST.length],
    delay: -lap + (i + 1) * (lg ? 0.045 : 0.06),
    opacity: 1 - i / count,
  }));

  return (
    <div role="status" aria-label={label} className="relative shrink-0" style={{ width: box, height: box }}>
      {lg && (
        <div className="absolute left-1/2 top-1/2 -ml-[22px] -mt-[22px] grid h-11 w-11 place-items-center rounded-full bg-cream ink-border-thick">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-studio)" strokeWidth={2.6} strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </div>
      )}
      <div className="absolute inset-0" style={{ transformOrigin: `${c}px ${c}px`, animation: "spin-cw 5.3s linear infinite" }}>
        {trail.map((d, i) => (
          <div
            key={i}
            data-motion="decor"
            className="on-path"
            style={{ offsetPath: `path('${path}')`, animation: `path-travel ${lap}s linear infinite`, animationDelay: `${d.delay}s`, opacity: d.opacity }}
          >
            <Sparkle size={d.size} color={d.color} />
          </div>
        ))}
        <div className="on-path" style={{ offsetPath: `path('${path}')`, animation: `path-travel ${lap}s linear infinite` }}>
          {/* Counter-rotate so Comet stays upright while the path turns */}
          <div style={{ animation: "spin-ccw 5.3s linear infinite" }}>
            <Comet mood="calm" size={lg ? 52 : 18} />
          </div>
        </div>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
