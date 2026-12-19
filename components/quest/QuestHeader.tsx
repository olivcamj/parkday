import { Comet } from "@/components/comet/Comet";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { ComicTitle } from "@/components/comic/ComicTitle";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { cn } from "@/lib/cn";
import { QUEST_RIDES, questRidesDone, type DoneTimes } from "@/lib/quest";
import { FilledStar } from "./QuestIcon";

/**
 * The indigo comic panel at the top of Ride Quest: caption, Comet waving with a speech bubble,
 * the RIDE QUEST title with the stars count, and a trail with one dot per ride.
 */
export function QuestHeader({
  caption,
  cometSays,
  stars,
  completedRides,
}: {
  caption: string;
  cometSays: string;
  stars: number;
  completedRides: DoneTimes;
}) {
  const nextRideIndex = QUEST_RIDES.findIndex((ride) => !completedRides[ride.id]);

  return (
    <header className="relative mx-3 mt-3 flex shrink-0 flex-col gap-2.5 overflow-hidden rounded-lg bg-studio px-3 pt-3 pb-3.5 halftone-light ink-border-thick shadow-ink-lg">
      <CaptionBox>{caption}</CaptionBox>

      <div className="relative flex min-h-[104px] items-end gap-1">
        {/* Speed lines behind Comet */}
        <svg width="120" height="110" viewBox="0 0 120 110" aria-hidden="true" className="absolute -left-3 -top-1 opacity-45">
          <path d="M4 30h26M0 48h34M6 66h22M2 84h30" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
        </svg>
        <div className="relative h-[104px] w-[100px] shrink-0">
          <Comet mood="wave" size={100} label="Comet waving and winking" />
        </div>
        <SpeechBubble tail="left" className="mb-[22px] flex-1 [&>div]:px-3 [&>div]:py-2 [&>div]:text-sm">
          <span aria-live="polite">{cometSays}</span>
        </SpeechBubble>
      </div>

      <div className="flex items-center justify-between">
        <ComicTitle size="xl" className="text-[40px]">
          RIDE QUEST
        </ComicTitle>
        <div
          className="flex items-center gap-1.5 rounded-full bg-sunshine px-3 py-0.5 font-display text-[22px] tracking-wider text-ink ink-border-thick shadow-ink"
          aria-label={`${stars} stars`}
        >
          <FilledStar size={18} />
          {stars}
        </div>
      </div>

      {/* Trail: a big gold star for each ride done, a pulsing white dot for the next one */}
      <ol aria-label={`Quest trail: ${questRidesDone(completedRides)} of ${QUEST_RIDES.length} rides done`} className="relative m-0 flex list-none items-center justify-between p-0 px-0.5">
        <span aria-hidden="true" className="absolute inset-x-3 top-1/2 -mt-0.5 h-1 rounded-sm bg-ink" />
        {QUEST_RIDES.map((ride, rideIndex) => {
          const isDone = Boolean(completedRides[ride.id]);
          const isNext = rideIndex === nextRideIndex;

          return (
            <li
              key={ride.id}
              aria-label={`${ride.name}: ${isDone ? "done" : isNext ? "next" : "not yet"}`}
              className={cn(
                "relative grid place-items-center rounded-full border-[3px] border-ink",
                isDone ? "h-6 w-6 bg-sunshine" : "h-[18px] w-[18px]",
                !isDone && (isNext ? "animate-pulse-dot bg-white" : "bg-studio-light"),
              )}
            >
              {isDone && <FilledStar size={13} />}
            </li>
          );
        })}
      </ol>
    </header>
  );
}
