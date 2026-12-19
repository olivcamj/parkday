"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Comet, Sparkle } from "./Comet";
import { SfxBurst } from "@/components/comic/SfxBurst";
import { TAB_ORDER } from "@/components/layout/TabBar";

const FORWARD = "M -50 640 C 60 380, 200 780, 270 470 S 360 250, 450 200";
const BACKWARD = "M 440 640 C 330 380, 190 780, 120 470 S 30 250, -60 200";
const WORDS = ["WHOOSH!", "ZOOM!", "SHWOOP!", "ZIP!"];
const DUST = ["var(--color-sunshine)", "var(--color-blush)", "var(--color-mint)", "#fff", "var(--color-coral)"];
const DURATION = 0.75;

/** Default: always when entering the Quest tab, about 1 in 3 elsewhere (so it stays special). */
function defaultShouldPlay(_from: string, to: string) {
  return to.startsWith("/quest") || Math.random() < 0.34;
}

/**
 * Comet swoops across the screen on tab changes, leaving star dust.
 * Mount once in the root layout. Never blocks taps (pointer-events: none).
 * Skipped entirely when the user prefers reduced motion.
 */
export function CometZoom({ shouldPlay = defaultShouldPlay }: { shouldPlay?: (from: string, to: string) => boolean }) {
  const pathname = usePathname();
  const prev = useRef(pathname);
  const [run, setRun] = useState<{ key: number; forward: boolean } | null>(null);

  useEffect(() => {
    const from = prev.current;
    prev.current = pathname;
    if (from === pathname) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!shouldPlay(from, pathname)) return;

    const idx = (p: string) => TAB_ORDER.findIndex((t) => (t === "/" ? p === "/" : p.startsWith(t)));
    setRun({ key: Date.now(), forward: idx(pathname) >= idx(from) });
    const t = setTimeout(() => setRun(null), 1250);
    return () => clearTimeout(t);
  }, [pathname, shouldPlay]);

  if (!run) return null;
  const path = run.forward ? FORWARD : BACKWARD;
  const dust = Array.from({ length: 22 }, (_, i) => {
    const pct = 4 + (i * 92) / 21;
    return { pct, size: 10 + ((i * 7) % 4) * 4, color: DUST[i % DUST.length], jitter: ((i * 37) % 11) - 5 };
  });

  return (
    <div key={run.key} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 mx-auto max-w-[430px] overflow-hidden">
      {dust.map((d, i) => (
        <div
          key={i}
          className="on-path opacity-0"
          style={{
            offsetPath: `path('${path}')`,
            offsetDistance: `${d.pct}%`,
            marginTop: d.jitter,
            animation: `dust-pop 0.9s ease-out forwards`,
            animationDelay: `${((d.pct / 100) * DURATION * 0.83).toFixed(2)}s`,
          }}
        >
          <Sparkle size={d.size} color={d.color} />
        </div>
      ))}
      {/* SfxBurst sets position: relative itself, so a wrapper places it. */}
      <div className={run.forward ? "absolute left-[110px] top-[330px]" : "absolute left-[90px] top-[330px]"}>
        <SfxBurst word={WORDS[run.key % WORDS.length]} />
      </div>
      <div
        className="on-path"
        style={{ offsetPath: `path('${path}')`, animation: `path-travel ${DURATION}s cubic-bezier(.45,.05,.35,1) forwards` }}
      >
        <Comet mood="happy" size={58} />
      </div>
    </div>
  );
}
