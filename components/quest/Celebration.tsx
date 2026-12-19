"use client";

import { useEffect, useRef } from "react";
import { FilledStar } from "./QuestIcon";

export interface CelebrationDetails {
  soundEffect: string;      // "KA-POW!"
  line: string;             // "You rode Reign of Kong!"
  newBadgeName: string | null;
  ridesLeftLine: string;    // "7 MORE RIDES TO GO!"
  count: number;            // how many celebrations so far: shuffles the confetti
}

const CONFETTI_COLORS = [
  "var(--color-coral)",
  "var(--color-sunshine)",
  "var(--color-lagoon)",
  "var(--color-studio)",
  "var(--color-blush)",
  "var(--color-mint)",
];

const CONFETTI_PIECES = 34;

const BIG_BURST =
  "M135 4 L154 38 L196 14 L190 52 L248 40 L214 70 L266 88 L212 98 L236 140 L184 118 L166 148 L140 116 L108 146 L98 112 L44 134 L64 98 L6 92 L54 70 L18 36 L78 50 L80 10 L116 36 Z";
const INNER_BURST =
  "M135 22 L150 48 L184 32 L178 60 L222 54 L196 76 L236 88 L196 94 L212 124 L174 108 L160 130 L140 106 L114 128 L106 104 L66 118 L82 92 L36 88 L74 74 L46 48 L90 58 L92 26 L118 46 Z";

/** Full-screen comic pop-up after marking a ride or side quest done. */
export function Celebration({ details, onClose }: { details: CelebrationDetails; onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Move focus into the pop-up, and let Escape close it.
  useEffect(() => {
    closeButtonRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={details.line}
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden bg-ink/85"
      style={{
        backgroundImage: "radial-gradient(rgb(255 201 60 / 0.18) 2px, transparent 2.2px)",
        backgroundSize: "12px 12px",
      }}
    >
      {Array.from({ length: CONFETTI_PIECES }, (_, pieceIndex) => {
        const isRound = pieceIndex % 3 === 0;

        return (
          <span
            key={`${details.count}-${pieceIndex}`}
            aria-hidden="true"
            data-motion="decor"
            className="absolute top-0 animate-confetti border-2 border-ink"
            style={{
              left: `${(pieceIndex * 37 + details.count * 11) % 100}%`,
              width: isRound ? 12 : 10,
              height: isRound ? 12 : 16,
              borderRadius: isRound ? "50%" : 2,
              background: CONFETTI_COLORS[pieceIndex % CONFETTI_COLORS.length],
              animationDelay: `${((pieceIndex % 9) * 0.07).toFixed(2)}s`,
            }}
          />
        );
      })}

      <div className="relative flex w-[316px] max-w-[calc(100%-32px)] animate-pop flex-col items-center gap-2.5 rounded-panel border-4 border-ink bg-cream px-5 pt-[18px] pb-5 text-center shadow-[6px_6px_0_var(--color-coral)]">
        <div aria-hidden="true" className="relative -mt-[86px] grid h-[150px] w-[270px] max-w-full animate-burst place-items-center">
          <svg width="270" height="150" viewBox="0 0 270 150" className="absolute inset-0 h-full w-full">
            <path d={BIG_BURST} fill="var(--color-caption)" stroke="var(--color-ink)" strokeWidth={4} strokeLinejoin="round" />
            <path d={INNER_BURST} fill="var(--color-coral)" />
          </svg>
          <span className="relative -rotate-6 font-display text-[44px] tracking-widest text-white comic-outline">{details.soundEffect}</span>
        </div>

        <p className="m-0 font-bubble text-lg font-extrabold uppercase leading-tight">{details.line}</p>

        {details.newBadgeName && (
          <div className="flex items-center gap-2 bg-studio px-3.5 py-1.5 font-display text-[19px] tracking-wider text-white ink-border-thick shadow-ink">
            <FilledStar size={18} color="var(--color-sunshine)" stroke="var(--color-ink)" />
            NEW BADGE: {details.newBadgeName}
          </div>
        )}

        <div className="bg-caption px-2.5 py-0.5 font-display text-[17px] tracking-wider ink-border">{details.ridesLeftLine}</div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="mt-1 h-[52px] w-full rounded-panel bg-coral font-display text-[26px] tracking-widest text-white ink-border-thick shadow-ink-lg press"
        >
          TO BE CONTINUED...
        </button>
      </div>
    </div>
  );
}
