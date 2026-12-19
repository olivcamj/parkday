import { cn } from "@/lib/cn";
import { SIDE_QUESTS, type DoneTimes, type SideQuest, type SideQuestCategory } from "@/lib/quest";
import { QuestIcon } from "./QuestIcon";

const GROUPS: { category: SideQuestCategory; title: string; colorClass: string; tileColor: string }[] = [
  { category: "holiday", title: "HOLIDAY HUNT", colorClass: "text-holly-light", tileColor: "var(--color-holly-light)" },
  { category: "character", title: "CHARACTER SPOTTING", colorClass: "text-mint", tileColor: "var(--color-mint)" },
];

/** The dark "TOP SECRET SIDE QUESTS" panel: holiday finds and character spotting, tap to mark found. */
export function SideQuests({
  foundSideQuests,
  onToggle,
}: {
  foundSideQuests: DoneTimes;
  onToggle: (sideQuest: SideQuest) => void;
}) {
  return (
    <section className="relative mt-2 flex flex-col gap-3 overflow-hidden rounded-lg bg-ink px-3 pt-3.5 pb-4 text-white ink-border-thick shadow-coral">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[28px] tracking-wider text-sunshine">TOP SECRET SIDE QUESTS</h2>
        <p className="m-0 font-bubble text-[13px] font-semibold text-mist-text">Find them all for bonus stars. Gold ones are worth 2!</p>
      </div>

      {GROUPS.map((group) => {
        const sideQuests = SIDE_QUESTS.filter((sideQuest) => sideQuest.category === group.category);
        const foundCount = sideQuests.filter((sideQuest) => foundSideQuests[sideQuest.id]).length;

        return (
          <div key={group.category} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className={cn("m-0 text-[21px] tracking-wider", group.colorClass)}>{group.title}</h3>
              <span className="font-bubble text-xs font-extrabold text-mist-text">
                {foundCount} OF {sideQuests.length} FOUND
              </span>
            </div>

            {sideQuests.map((sideQuest) => (
              <SideQuestRow
                key={sideQuest.id}
                sideQuest={sideQuest}
                isFound={Boolean(foundSideQuests[sideQuest.id])}
                tileColor={group.tileColor}
                onToggle={() => onToggle(sideQuest)}
              />
            ))}
          </div>
        );
      })}
    </section>
  );
}

function SideQuestRow({
  sideQuest,
  isFound,
  tileColor,
  onToggle,
}: {
  sideQuest: SideQuest;
  isFound: boolean;
  tileColor: string;
  onToggle: () => void;
}) {
  const isGold = sideQuest.points > 1;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isFound}
      aria-label={`${isFound ? "Undo" : "Found"}: ${sideQuest.text}, ${sideQuest.points} ${sideQuest.points === 1 ? "star" : "stars"}`}
      className={cn(
        "flex min-h-[52px] items-center gap-2.5 rounded-lg border-2 px-2.5 py-2 text-left text-white",
        isFound ? "border-done-line bg-done-panel" : isGold ? "border-sunshine bg-night" : "border-night-line bg-night",
      )}
    >
      <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg" style={{ background: isFound ? "var(--color-done)" : tileColor }}>
        {isFound ? (
          <QuestIcon path="M5 12l5 5 9-10" color="#fff" strokeWidth={3.4} />
        ) : (
          <QuestIcon name={sideQuest.icon} color={isGold ? "var(--color-sunshine)" : "#fff"} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="text-sm font-extrabold leading-tight">{sideQuest.text}</span>
        <span className="text-[11.5px] font-extrabold text-mist-dim">{sideQuest.where}</span>
      </span>
      <span
        className={cn(
          "shrink-0 rounded-md px-2 py-px font-display text-[17px] tracking-wider",
          isGold ? "bg-sunshine text-ink" : "bg-night-line text-white",
        )}
      >
        +{sideQuest.points}
      </span>
    </button>
  );
}
