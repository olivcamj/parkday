// 404 page: Comet flew off the map. Shown for any address that isn't a screen in the app.

import type { Metadata } from "next";
import Link from "next/link";
import { Sparkle } from "@/components/comet/Comet";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { SfxBurst } from "@/components/comic/SfxBurst";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { buttonClasses } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found · Park Day" };

const STAR = "M46 14l10.6 21.8 24 2.9-17.6 16.5 4.7 23.7L46 67.2 24.3 78.9 29 55.2 11.4 38.7l24-2.9z";
// A small spiral, drawn once for each eye.
const DIZZY_EYE = "m-4 0 a4 4 0 1 1 8 0 a3 3 0 1 1 -6 0 a2 2 0 1 1 4 0";

export default function NotFound() {
  return (
    <main className="relative mx-3.5 mt-3.5 mb-2 flex flex-1 flex-col items-center overflow-y-auto rounded-lg [&>*]:shrink-0 bg-studio px-3.5 pt-3.5 pb-[18px] halftone-light ink-border-thick shadow-ink-lg">
      <CaptionBox>MEANWHILE, SOMEWHERE THAT ISN&apos;T A PAGE...</CaptionBox>

      <div className="relative mt-2.5 flex items-center justify-center" aria-hidden="true">
        <div
          className="-rotate-4 whitespace-nowrap font-display text-[150px] leading-[0.9] tracking-[4px] text-sunshine"
          style={{ textShadow: "6px 6px 0 var(--color-ink), -3px -3px 0 var(--color-ink), 3px -3px 0 var(--color-ink), -3px 3px 0 var(--color-ink)" }}
        >
          4<span className="inline-block w-[92px]" />4
        </div>

        {/* Dizzy Comet as the 0, with stars circling its head */}
        <div
          className="absolute left-1/2 top-1/2 -mt-16 -ml-[60px] h-[124px] w-[120px] origin-[50%_60%]"
          style={{ animation: "dizzy-wobble 2.4s ease-in-out infinite" }}
        >
          <svg width="120" height="124" viewBox="0 0 100 104">
            <path d={STAR} fill="var(--color-ink)" transform="translate(3 3)" />
            <path d={STAR} fill="var(--color-sunshine)" stroke="var(--color-ink)" strokeWidth={3.5} strokeLinejoin="round" />
            <path d={`M39 45 ${DIZZY_EYE}`} fill="none" stroke="var(--color-ink)" strokeWidth={2.2} strokeLinecap="round" />
            <path d={`M53 45 ${DIZZY_EYE}`} fill="none" stroke="var(--color-ink)" strokeWidth={2.2} strokeLinecap="round" />
            <path d="M39 57 q3.5 -4 7 0 q3.5 4 7 0" fill="none" stroke="var(--color-ink)" strokeWidth={3} strokeLinecap="round" />
            <circle cx="31.5" cy="53" r="3" fill="var(--color-blush)" />
            <circle cx="60.5" cy="53" r="3" fill="var(--color-blush)" />
          </svg>
          <div data-motion="decor" className="absolute left-[22px] -top-3.5 h-7 w-14" style={{ animation: "spin-cw 1.8s linear infinite" }}>
            <span className="absolute left-0 top-2">
              <Sparkle size={12} color="#fff" />
            </span>
            <span className="absolute right-0 top-1.5">
              <Sparkle size={14} color="var(--color-mint)" />
            </span>
            <span className="absolute left-[23px] top-0">
              <Sparkle size={10} color="var(--color-blush)" />
            </span>
          </div>
        </div>

        <div className="absolute -right-[18px] -top-4 rotate-[8deg]">
          <SfxBurst word="WHOOPS!" size="sm" />
        </div>
      </div>

      <SpeechBubble tail="up" className="mt-[26px] w-full text-center">
        Uh-oh, I zoomed so fast I flew right off the map! This page doesn&apos;t exist.
      </SpeechBubble>

      <h1 className="mt-[22px] text-center text-[34px] tracking-wider text-white" style={{ textShadow: "3px 3px 0 var(--color-ink)" }}>
        PAGE NOT FOUND
      </h1>

      <div className="mt-3.5 flex w-full items-center gap-2.5 rounded-lg border-[2.5px] border-dashed border-sunshine bg-night px-3 py-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sunshine font-display text-[22px] ink-border">?</span>
        <div className="flex flex-col gap-px">
          <span className="font-display text-[17px] tracking-wider text-sunshine">SECRET SIDE QUEST FOUND!</span>
          <span className="text-[13px] font-extrabold text-mist-text">The Lost Page. Worth 0 stars, but you get bragging rights.</span>
        </div>
      </div>

      <div className="mt-auto flex w-full flex-col gap-2.5 pt-4">
        <Link href="/" className={buttonClasses({ variant: "primary", size: "lg", fullWidth: true, className: "no-underline" })}>
          ZOOM BACK TO NOW
        </Link>
        <Link href="/quest" className={buttonClasses({ variant: "kid", size: "lg", fullWidth: true, className: "no-underline" })}>
          OPEN RIDE QUEST
        </Link>
      </div>

      <p className="m-0 mt-3 text-xs font-bold text-mist-text">Error 404</p>
    </main>
  );
}
