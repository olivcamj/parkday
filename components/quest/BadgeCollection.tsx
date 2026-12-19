"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type PointerEvent } from "react";
import { Comet, Sparkle } from "@/components/comet/Comet";
import { ComicLoader } from "@/components/comet/ComicLoader";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { ComicTitle } from "@/components/comic/ComicTitle";
import { cn } from "@/lib/cn";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import { badgeStatuses, describeBadgeEarned, type BadgeStatus } from "@/lib/quest";
import { FilledStar, QuestIcon } from "./QuestIcon";

interface Tilt {
  rotateX: number;  // degrees
  rotateY: number;
  glareX: number;   // 0-100, where the shine sits on the card
  glareY: number;
}

// iPhone Safari asks permission before a page can read the phone's tilt.
type OrientationEventWithPermission = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

/** Big shiny badge card that tilts with your finger (or the phone) and flips on tap, plus the 8 small cards. */
export function BadgeCollection() {
  const hasLoadedStore = useParkDayLoaded();
  const completedRides = useParkDay((state) => state.completedRides);
  const foundSideQuests = useParkDay((state) => state.foundSideQuests);
  const searchParams = useSearchParams();

  const badges = badgeStatuses({ completedRides, foundSideQuests });

  // Opened from a Quest badge tile (?card=wizard) or straight from the link: start on that card, else the first earned one.
  const requestedCardIndex = badges.findIndex((badge) => badge.id === searchParams.get("card"));
  const firstEarnedIndex = Math.max(0, badges.findIndex((badge) => badge.isEarned));
  const [pickedCardIndex, setPickedCardIndex] = useState<number | null>(null);
  const selectedIndex = pickedCardIndex ?? (requestedCardIndex >= 0 ? requestedCardIndex : firstEarnedIndex);

  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState<Tilt | null>(null); // null = nobody touching: the card sways by itself
  const [canAskForPhoneTilt, setCanAskForPhoneTilt] = useState(false);
  const [isUsingPhoneTilt, setIsUsingPhoneTilt] = useState(false);

  // Only iPhone Safari needs the "use phone tilt" button; on other phones tilt just works.
  useEffect(() => {
    const orientationEvent = (window as { DeviceOrientationEvent?: OrientationEventWithPermission }).DeviceOrientationEvent;
    const needsPermission = typeof orientationEvent?.requestPermission === "function";

    if (needsPermission) {
      setCanAskForPhoneTilt(true); // eslint-disable-line react-hooks/set-state-in-effect -- browser feature check after mount
    } else if (orientationEvent && window.matchMedia("(pointer: coarse)").matches) {
      setIsUsingPhoneTilt(true);
    }
  }, []);

  useEffect(() => {
    if (!isUsingPhoneTilt) return;

    function tiltWithPhone(event: DeviceOrientationEvent) {
      if (event.beta === null || event.gamma === null) return;

      // Holding the phone upright at about 45° counts as flat.
      const leftRight = Math.max(-1, Math.min(1, event.gamma / 30));
      const forwardBack = Math.max(-1, Math.min(1, (event.beta - 45) / 30));

      setTilt({
        rotateX: -forwardBack * 11,
        rotateY: leftRight * 13,
        glareX: Math.round(50 + leftRight * 50),
        glareY: Math.round(50 + forwardBack * 50),
      });
    }

    window.addEventListener("deviceorientation", tiltWithPhone);
    return () => window.removeEventListener("deviceorientation", tiltWithPhone);
  }, [isUsingPhoneTilt]);

  async function askForPhoneTilt() {
    const orientationEvent = window.DeviceOrientationEvent as OrientationEventWithPermission;

    try {
      const answer = await orientationEvent.requestPermission?.();
      if (answer === "granted") {
        setIsUsingPhoneTilt(true);
        setCanAskForPhoneTilt(false);
      }
    } catch {
      // Permission prompt failed (e.g. not on https): dragging still works.
    }
  }

  function tiltWithFinger(event: PointerEvent<HTMLButtonElement>) {
    const cardBox = event.currentTarget.getBoundingClientRect();
    const across = Math.min(1, Math.max(0, (event.clientX - cardBox.left) / cardBox.width));
    const down = Math.min(1, Math.max(0, (event.clientY - cardBox.top) / cardBox.height));

    setTilt({
      rotateX: (0.5 - down) * 22,
      rotateY: (across - 0.5) * 26,
      glareX: Math.round(across * 100),
      glareY: Math.round(down * 100),
    });
  }

  if (!hasLoadedStore) return <ComicLoader messages={["Comet is shining your cards", "Almost there"]} delayMilliseconds={300} />;

  const selectedBadge = badges[selectedIndex];
  const earnedCount = badges.filter((badge) => badge.isEarned).length;

  return (
    <main className="flex flex-1 flex-col overflow-y-auto bg-ink pb-4 text-white [&>*]:shrink-0" style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 0.08) 1.6px, transparent 1.8px)", backgroundSize: "10px 10px" }}>
      <header className="flex flex-col gap-1.5 px-[18px] pt-[18px] pb-1.5">
        <div className="flex items-start justify-between gap-2">
          <CaptionBox size="sm">YOUR HOLO CARDS</CaptionBox>
          <Link href="/quest" className="flex h-10 items-center rounded-lg bg-white px-3 font-display text-[17px] tracking-wider text-ink no-underline ink-border shadow-ink-sm press">
            BACK TO QUEST
          </Link>
        </div>
        <ComicTitle size="lg" className="text-[38px]">BADGE COLLECTION</ComicTitle>
        <p className="m-0 font-bubble text-[13px] font-semibold text-mist-text">
          {isUsingPhoneTilt ? "Tilt your phone" : "Drag across the card"} to make the foil shine. Tap the card to flip it.
        </p>
        {canAskForPhoneTilt && (
          <button type="button" onClick={askForPhoneTilt} className="self-start rounded-lg bg-sunshine px-3 py-1.5 font-display text-base tracking-wider text-ink ink-border shadow-ink-sm press">
            USE PHONE TILT
          </button>
        )}
      </header>

      <div className="flex justify-center px-4 pt-3.5 pb-2.5">
        <HoloCard
          badge={selectedBadge}
          cardNumber={selectedIndex + 1}
          totalCards={badges.length}
          isFlipped={isFlipped}
          tilt={tilt}
          onFlip={() => setIsFlipped((flipped) => !flipped)}
          onPointerMove={isUsingPhoneTilt ? undefined : tiltWithFinger}
          onPointerLeave={isUsingPhoneTilt ? undefined : () => setTilt(null)}
        />
      </div>

      <div className="flex items-baseline justify-between px-[18px] pt-2">
        <h2 className="m-0 text-2xl tracking-wider text-white">YOUR CARDS</h2>
        <span className="font-bubble text-[13px] font-extrabold text-mist-text">
          {earnedCount} OF {badges.length} COLLECTED
        </span>
      </div>

      <ul className="m-0 grid list-none grid-cols-4 gap-2.5 px-[18px] pt-2.5">
        {badges.map((badge, badgeIndex) => {
          const isSelected = badgeIndex === selectedIndex;

          return (
            <li key={badge.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-label={badge.isEarned ? `Show ${badge.name} card` : `${badge.name} card, not earned yet`}
                onClick={() => {
                  setPickedCardIndex(badgeIndex);
                  setIsFlipped(false);
                }}
                className={cn(
                  "flex h-[78px] w-full flex-col items-center justify-center gap-0.5 rounded-panel p-1",
                  badge.isEarned ? "border-[3px] text-white shadow-[3px_3px_0_#000]" : "border-[3px] border-dashed border-night-line bg-night text-mist-dim",
                  badge.isEarned && (isSelected ? "border-sunshine" : "border-black"),
                  isSelected && "-translate-y-[3px]",
                )}
                style={badge.isEarned ? { background: badge.color } : undefined}
              >
                {badge.isEarned ? (
                  <QuestIcon path={badge.icon} size={26} color="#fff" />
                ) : (
                  <span className="font-display text-[28px] text-locked-text">?</span>
                )}
                <span className="font-display text-xs leading-none tracking-wide">{badge.shortName}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

function HoloCard({
  badge,
  cardNumber,
  totalCards,
  isFlipped,
  tilt,
  onFlip,
  onPointerMove,
  onPointerLeave,
}: {
  badge: BadgeStatus;
  cardNumber: number;
  totalCards: number;
  isFlipped: boolean;
  tilt: Tilt | null;
  onFlip: () => void;
  onPointerMove?: (event: PointerEvent<HTMLButtonElement>) => void;
  onPointerLeave?: () => void;
}) {
  const glareX = tilt?.glareX ?? 50;
  const glareY = tilt?.glareY ?? 50;

  return (
    <button
      type="button"
      onClick={onFlip}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      aria-label={`${badge.name} badge card, ${badge.isEarned ? "earned" : "not earned yet"}. Tap to flip.`}
      className="relative h-[368px] w-[264px] touch-none rounded-[18px] border-4 border-sunshine p-0 text-left shadow-[0_0_0_3px_#000,8px_10px_0_#000] transition-transform duration-75"
      style={
        tilt
          ? { transform: `perspective(900px) rotateX(${tilt.rotateX.toFixed(1)}deg) rotateY(${tilt.rotateY.toFixed(1)}deg) scale(1.03)` }
          : { animation: "holo-idle 4s ease-in-out infinite" }
      }
    >
      {isFlipped ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 overflow-hidden rounded-[14px] bg-studio p-5 text-center halftone-light">
          <Comet mood="happy" size={70} />
          <div className="font-display text-[28px] tracking-wider text-sunshine" style={{ textShadow: "2px 2px 0 var(--color-ink)" }}>
            PARK DAY · CARD {cardNumber} OF {totalCards}
          </div>
          <div className="rounded-[18px] bg-white px-3.5 py-2.5 font-bubble text-sm font-extrabold uppercase leading-snug text-ink ink-border-thick">
            {badge.isEarned ? badge.quote : `Locked! ${badge.howToEarn} to unlock this card.`}
          </div>
          <div className="text-xs font-extrabold text-mist-text">Tap to flip back</div>
        </div>
      ) : (
        <>
          <div className={cn("absolute inset-0 flex flex-col overflow-hidden rounded-[14px] bg-cream text-ink", !badge.isEarned && "grayscale")}>
            <div
              className="flex items-center justify-between border-b-[3px] border-ink px-3 py-2 text-white"
              style={{ background: badge.color, textShadow: "2px 2px 0 var(--color-ink)" }}
            >
              <span className="font-display text-[26px] tracking-wider">{badge.name.toUpperCase()}</span>
              <span className="flex gap-0.5" aria-label={`Rarity ${badge.rarity} of 3`}>
                {Array.from({ length: badge.rarity }, (_, starIndex) => (
                  <FilledStar key={starIndex} size={15} color="var(--color-sunshine)" stroke="var(--color-ink)" />
                ))}
              </span>
            </div>

            <div
              className="relative flex flex-1 items-center justify-center"
              style={{
                backgroundColor: `color-mix(in srgb, ${badge.color} 13%, transparent)`,
                backgroundImage: `radial-gradient(color-mix(in srgb, ${badge.color} 33%, transparent) 2px, transparent 2.3px)`,
                backgroundSize: "10px 10px",
              }}
            >
              <div className="grid h-[132px] w-[132px] place-items-center rounded-full border-4 border-ink bg-white shadow-ink-xl">
                {badge.isEarned ? (
                  <QuestIcon path={badge.icon} size={76} color={badge.color} strokeWidth={2.2} />
                ) : (
                  <span className="font-display text-[72px] text-locked-text">?</span>
                )}
              </div>
              <div className="absolute right-3 top-3 rotate-6 bg-caption px-2 font-display text-base tracking-wider ink-border">
                {badge.isEarned ? badge.soundEffect : "LOCKED"}
              </div>
            </div>

            <div className="flex flex-col gap-0.5 border-t-[3px] border-ink px-3.5 pt-2.5 pb-3">
              <div className="font-bubble text-[13px] font-extrabold uppercase">{badge.howToEarn}</div>
              <div className="text-xs font-extrabold text-slate">{describeBadgeEarned(badge)}</div>
            </div>
          </div>

          {/* Rainbow foil and a glare spot that follow the tilt (decoration only) */}
          {badge.isEarned && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[14px] opacity-55 mix-blend-color-dodge"
                style={{
                  backgroundImage:
                    "linear-gradient(115deg, transparent 15%, rgb(255 80 180 / 0.75) 30%, rgb(80 240 255 / 0.75) 45%, rgb(255 240 90 / 0.75) 58%, rgb(140 255 140 / 0.7) 70%, transparent 85%)",
                  backgroundSize: "260% 260%",
                  backgroundPosition: `${glareX}% ${glareY}%`,
                  animation: tilt ? undefined : "foil-slide 4s ease-in-out infinite",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[14px] mix-blend-soft-light"
                style={{ background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.85), transparent 45%)` }}
              />
              {[
                { className: "left-[30px] top-[90px]", size: 16, delay: "0s" },
                { className: "right-[34px] top-[210px]", size: 12, delay: "0.8s" },
                { className: "left-[60px] top-[260px]", size: 14, delay: "1.5s" },
              ].map((twinkle) => (
                <span key={twinkle.className} aria-hidden="true" data-motion="decor" className={`absolute ${twinkle.className}`} style={{ animation: `twinkle 2.2s ease-in-out ${twinkle.delay} infinite` }}>
                  <Sparkle size={twinkle.size} color="#fff" />
                </span>
              ))}
            </>
          )}
        </>
      )}
    </button>
  );
}
