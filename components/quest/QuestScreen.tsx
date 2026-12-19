"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ComicLoader } from "@/components/comet/ComicLoader";
import { SectionHeading } from "@/components/comic/ComicTitle";
import { cn } from "@/lib/cn";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import {
  QUEST_RIDES,
  badgeStatuses,
  cometLine,
  newlyEarnedBadge,
  questCaption,
  rideSoundEffect,
  ridesLeftLine,
  totalStars,
  type BadgeStatus,
  type QuestProgress,
  type QuestRide,
  type SideQuest,
} from "@/lib/quest";
import { Celebration, type CelebrationDetails } from "./Celebration";
import { QuestHeader } from "./QuestHeader";
import { QuestIcon } from "./QuestIcon";
import { SideQuests } from "./SideQuests";

/** The whole Ride Quest screen: header panel, badges, the ride list, side quests and the celebration pop-up. */
export function QuestScreen() {
  const hasLoadedStore = useParkDayLoaded();
  const completedRides = useParkDay((state) => state.completedRides);
  const foundSideQuests = useParkDay((state) => state.foundSideQuests);
  const hasUnseenQuestProgress = useParkDay((state) => state.hasUnseenQuestProgress);
  const completeRide = useParkDay((state) => state.completeRide);
  const undoCompletedRide = useParkDay((state) => state.undoCompletedRide);
  const findSideQuest = useParkDay((state) => state.findSideQuest);
  const undoSideQuest = useParkDay((state) => state.undoSideQuest);
  const markQuestSeen = useParkDay((state) => state.markQuestSeen);

  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null);
  const [celebrationCount, setCelebrationCount] = useState(0);

  // Being on this screen means the progress has been seen: clear the dot on the Quest tab.
  useEffect(() => {
    if (hasLoadedStore && hasUnseenQuestProgress) markQuestSeen();
  }, [hasLoadedStore, hasUnseenQuestProgress, markQuestSeen]);

  const closeCelebration = useCallback(() => setCelebration(null), []);

  if (!hasLoadedStore) {
    return <ComicLoader messages={["Comet is counting your stars", "Almost there"]} delayMilliseconds={300} />;
  }

  const progress: QuestProgress = { completedRides, foundSideQuests };
  const badges = badgeStatuses(progress);

  function celebrate(after: QuestProgress, line: string, soundEffect: string) {
    const newBadge = newlyEarnedBadge(progress, after);

    setCelebration({
      soundEffect,
      line,
      newBadgeName: newBadge ? newBadge.name.toUpperCase() : null,
      ridesLeftLine: ridesLeftLine(after.completedRides),
      count: celebrationCount,
    });
    setCelebrationCount((count) => count + 1);
  }

  function toggleRide(ride: QuestRide) {
    if (completedRides[ride.id]) {
      undoCompletedRide(ride.id);
      return;
    }

    const after = { ...progress, completedRides: { ...completedRides, [ride.id]: new Date().toISOString() } };
    const isQuestFinished = QUEST_RIDES.every((questRide) => after.completedRides[questRide.id]);

    completeRide(ride.id);
    celebrate(after, `You rode ${ride.name}!`, isQuestFinished ? "LEGEND!" : rideSoundEffect(ride, celebrationCount));
  }

  function toggleSideQuest(sideQuest: SideQuest) {
    if (foundSideQuests[sideQuest.id]) {
      undoSideQuest(sideQuest.id);
      return;
    }

    const after = { ...progress, foundSideQuests: { ...foundSideQuests, [sideQuest.id]: new Date().toISOString() } };

    findSideQuest(sideQuest.id);
    celebrate(after, `Found it: ${sideQuest.text}!`, sideQuest.soundEffect);
  }

  return (
    <>
      <QuestHeader
        caption={questCaption(completedRides)}
        cometSays={cometLine(completedRides)}
        stars={totalStars(progress)}
        completedRides={completedRides}
      />

      <main className="flex flex-1 flex-col gap-3 overflow-y-auto px-3.5 pt-4 pb-3.5 [&>*]:shrink-0">
        <SectionHeading
          meta={
            <Link href="/quest/badges" className="text-ink underline">
              {badges.filter((badge) => badge.isEarned).length} OF {badges.length} · SEE CARDS
            </Link>
          }
        >
          BADGES
        </SectionHeading>
        <BadgeShelf badges={badges} />

        <ExtrasRow />

        <SectionHeading className="mt-1">RIDES</SectionHeading>
        {QUEST_RIDES.map((ride, rideIndex) => (
          <QuestRideCard
            key={ride.id}
            ride={ride}
            number={rideIndex + 1}
            isDone={Boolean(completedRides[ride.id])}
            onToggle={() => toggleRide(ride)}
          />
        ))}

        <SideQuests foundSideQuests={foundSideQuests} onToggle={toggleSideQuest} />
      </main>

      {celebration && <Celebration details={celebration} onClose={closeCelebration} />}
    </>
  );
}

function BadgeShelf({ badges }: { badges: BadgeStatus[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-4 gap-x-1.5 gap-y-2.5 p-0">
      {badges.map((badge) => (
        <li key={badge.id}>
          <Link
            href={`/quest/badges?card=${badge.id}`}
            aria-label={`${badge.name} badge: ${badge.isEarned ? "earned" : `locked. ${badge.howToEarn}`}`}
            className="flex flex-col items-center gap-1 no-underline"
          >
            <span
              className={cn(
                "grid h-12 w-12 place-items-center rounded-panel",
                badge.isEarned ? "-rotate-3 ink-border-thick shadow-ink" : "border-[3px] border-dashed border-locked-line bg-locked-bg",
              )}
              style={badge.isEarned ? { background: badge.color } : undefined}
            >
              {badge.isEarned ? (
                <span className="font-display text-[22px] text-white" style={{ textShadow: "2px 2px 0 var(--color-ink)" }}>
                  {badge.mark}
                </span>
              ) : (
                <QuestIcon path="M5 11h14v10H5zM8 11V8a4 4 0 018 0v3" size={16} color="var(--color-locked-text)" strokeWidth={2.6} />
              )}
            </span>
            <span className={cn("text-center font-bubble text-[11px] font-extrabold leading-tight", badge.isEarned ? "text-ink" : "text-locked-text")}>
              {badge.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Shortcuts to the fun extras: Comet's ride pick and the comic photo booth. */
function ExtrasRow() {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Link
        href="/quest/shake"
        className="flex h-14 items-center justify-center gap-2 rounded-panel bg-studio font-display text-[19px] tracking-wider text-white no-underline halftone-light ink-border-thick shadow-ink press"
      >
        <QuestIcon path="M7 3h10v18H7zM11 18h2M3 9c-1 2-1 4 0 6M21 9c1 2 1 4 0 6" size={20} color="#fff" />
        SHAKE FOR A PICK
      </Link>
      <Link
        href="/quest/photo-booth"
        className="flex h-14 items-center justify-center gap-2 rounded-panel bg-coral font-display text-[19px] tracking-wider text-white no-underline ink-border-thick shadow-ink press"
      >
        <QuestIcon path="M4 8h3l2-3h6l2 3h3v11H4zM12 10.5a3 3 0 100 6 3 3 0 000-6z" size={20} color="#fff" />
        PHOTO BOOTH
      </Link>
    </div>
  );
}

function QuestRideCard({ ride, number, isDone, onToggle }: { ride: QuestRide; number: number; isDone: boolean; onToggle: () => void }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-panel p-2.5 ink-border-thick",
        isDone ? "bg-together-bg shadow-done" : "bg-white shadow-ink-lg",
      )}
    >
      <span
        className={cn("grid h-[46px] w-[46px] shrink-0 place-items-center rounded-lg ink-border-thick", number % 2 ? "-rotate-3" : "rotate-3")}
        style={{ background: isDone ? "var(--color-done)" : ride.park === "IOA" ? "var(--color-lagoon)" : ride.park === "USF" ? "var(--color-studio)" : "var(--color-coral)" }}
      >
        <span className="font-display text-xl tracking-wide text-white">#{number}</span>
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-extrabold leading-tight">{ride.name}</span>
        <span className="flex items-center gap-0.5" aria-label={`Scream level ${ride.screamLevel} of 5${ride.isWet ? ", you will get wet" : ""}`}>
          <span aria-hidden="true" className="mr-1 font-display text-[13px] tracking-wider text-slate">
            SCREAM
          </span>
          {[1, 2, 3, 4, 5].map((boltNumber) => (
            <svg key={boltNumber} width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" fill={boltNumber <= ride.screamLevel ? "var(--color-sunshine)" : "#fff"} stroke="var(--color-ink)" strokeWidth={1.6} strokeLinejoin="round">
              <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
            </svg>
          ))}
          {ride.isWet && (
            <span aria-hidden="true" className="ml-1.5 border-2 border-ink bg-sky px-1.5 font-display text-[13px] tracking-wider text-ink">
              SPLASH!
            </span>
          )}
        </span>
      </div>

      {isDone ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={`Undo ${ride.name}`}
          className="h-12 min-w-[92px] shrink-0 -rotate-[8deg] rounded-md border-[3px] border-together bg-transparent font-display text-lg tracking-wider text-together"
        >
          COMPLETE!
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-label={`Mark ${ride.name} as ridden`}
          className="h-12 min-w-[92px] shrink-0 rounded-panel bg-sunshine font-display text-[19px] tracking-wider text-ink ink-border-thick shadow-ink press"
        >
          RODE IT!
        </button>
      )}
    </div>
  );
}
