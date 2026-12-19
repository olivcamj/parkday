// Ride Quest rules: which rides are on the quest, the secret side quests, badges, stars and Comet's lines.
// Pure: no fetch, no React. Progress comes from the store (completedRides, foundSideQuests: id -> ISO time).

import rideData from "@/data/snapshots/universal-rides.json";
import { formatParkTime } from "./shows";

// ---------- Rides on the quest ----------

// Ten rides the whole party can do, in walking order: Islands of Adventure, the train, then Universal Studios.
export const QUEST_RIDE_IDS = [
  "kong",
  "hippogriff",
  "cat-in-hat",
  "spider-man",
  "popeye",
  "hogwarts-express",
  "gringotts",
  "mib",
  "simpsons",
  "transformers",
] as const;

export interface QuestRide {
  id: string;
  name: string;              // short name, e.g. "Reign of Kong"
  park: "IOA" | "USF" | "BOTH";
  screamLevel: number;       // 1-5 bolts, from the ride's thrill rating
  isWet: boolean;
}

export const QUEST_RIDES: QuestRide[] = QUEST_RIDE_IDS.map((rideId) => {
  const ride = rideData.rides.find((candidate) => candidate.id === rideId);
  if (!ride) throw new Error(`Quest ride "${rideId}" is missing from universal-rides.json`);

  return {
    id: ride.id,
    name: ride.shortName,
    park: ride.park as QuestRide["park"],
    screamLevel: ride.thrill,
    isWet: ride.wet,
  };
});

// ---------- Secret side quests ----------

export type SideQuestCategory = "holiday" | "character";

// Icon names are drawn by components/quest/QuestIcon.tsx.
export type QuestIconName = "wave" | "tree" | "snow" | "gift" | "star" | "eye" | "note" | "bus" | "fire";

export interface SideQuest {
  id: string;
  category: SideQuestCategory;
  text: string;
  where: string;
  points: 1 | 2;       // 2 = gold
  icon: QuestIconName;
  soundEffect: string; // shown in the celebration burst
}

export const SIDE_QUESTS: SideQuest[] = [
  { id: "grinch", category: "holiday", text: "Wave at the Grinch", where: "Seuss Landing · Islands", points: 2, icon: "wave", soundEffect: "HMPH!" },
  { id: "tree-lot", category: "holiday", text: "Find the silliest tree in the Who-ville Tree Lot", where: "Seuss Landing · Islands", points: 1, icon: "tree", soundEffect: "FOUND IT!" },
  { id: "castle", category: "holiday", text: "Watch Hogwarts Castle light up for Christmas", where: "Hogsmeade · Islands · after dark", points: 2, icon: "snow", soundEffect: "SHAZAM!" },
  { id: "balloon", category: "holiday", text: "Spot a giant parade balloon", where: "Holiday Parade · Studios · 5:30", points: 1, icon: "gift", soundEffect: "WHOA!" },
  { id: "santa", category: "holiday", text: "See Santa light the big tree", where: "Holiday Parade · Studios", points: 2, icon: "tree", soundEffect: "HO HO HO!" },
  { id: "earl", category: "holiday", text: "Meet Earl the Squirrel", where: "Studios", points: 2, icon: "star", soundEffect: "NICE!" },
  { id: "thing", category: "character", text: "Find the Cat in the Hat, or Thing One and Thing Two", where: "Seuss Landing · Islands", points: 1, icon: "eye", soundEffect: "SPOTTED!" },
  { id: "super-hero", category: "character", text: "High-five a Marvel Super Hero", where: "Marvel Super Hero Island · Islands", points: 1, icon: "wave", soundEffect: "THWACK!" },
  { id: "blue", category: "character", text: "Say hi to Blue the raptor", where: "Raptor Encounter · Islands", points: 1, icon: "eye", soundEffect: "RAWRR!" },
  { id: "frogs", category: "character", text: "Hear the Frog Choir sing", where: "Hogsmeade · Islands", points: 1, icon: "note", soundEffect: "RIBBIT!" },
  { id: "knight-bus", category: "character", text: "Talk to the Knight Bus", where: "London · Studios", points: 1, icon: "bus", soundEffect: "BANG!" },
  { id: "dragon", category: "character", text: "See the Gringotts dragon breathe fire", where: "Diagon Alley · Studios", points: 2, icon: "fire", soundEffect: "FWOOOSH!" },
];

// ---------- Progress ----------

/** Ride id or side quest id -> ISO time it was done (same shape as the store). */
export type DoneTimes = Record<string, string>;

export interface QuestProgress {
  completedRides: DoneTimes;
  foundSideQuests: DoneTimes;
}

// The rides that count toward the Wizard badge.
const WIZARD_RIDE_IDS = ["hippogriff", "hogwarts-express", "gringotts"];

const BADGE_SIDE_QUEST_GOAL = 4; // Holiday hero and Super spotter each need 4 finds

export function questRidesDone(completedRides: DoneTimes): number {
  return QUEST_RIDES.filter((ride) => completedRides[ride.id]).length;
}

export function sideQuestPoints(foundSideQuests: DoneTimes): number {
  return SIDE_QUESTS.filter((sideQuest) => foundSideQuests[sideQuest.id]).reduce((total, sideQuest) => total + sideQuest.points, 0);
}

/** One star per quest ride, plus side quest points (gold side quests are worth 2). */
export function totalStars({ completedRides, foundSideQuests }: QuestProgress): number {
  return questRidesDone(completedRides) + sideQuestPoints(foundSideQuests);
}

/** The first quest ride not done yet, in list order; null when the quest is finished. */
export function nextQuestRide(completedRides: DoneTimes): QuestRide | null {
  return QUEST_RIDES.find((ride) => !completedRides[ride.id]) ?? null;
}

// ---------- Badges ----------

export type BadgeId = "first" | "wizard" | "soaked" | "hopper" | "holiday" | "spotter" | "half" | "legend";

export interface BadgeDefinition {
  id: BadgeId;
  name: string;       // "Park hopper"
  shortName: string;  // fits the small tiles: "HOPPER"
  mark: string;       // letter on the Quest screen's badge tile
  color: string;      // CSS color (a theme variable)
  icon: string;       // SVG path, 24x24, for the holo cards
  rarity: 1 | 2 | 3;  // stars on the holo card
  soundEffect: string;
  howToEarn: string;
  quote: string;      // back of the holo card
}

export const BADGES: BadgeDefinition[] = [
  { id: "first", name: "First ride", shortName: "FIRST RIDE", mark: "1", color: "var(--color-coral)", icon: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z", rarity: 1, soundEffect: "BLAST OFF!", howToEarn: "Ride your very first ride", quote: "Every legend starts with ride number one!" },
  { id: "wizard", name: "Wizard", shortName: "WIZARD", mark: "W", color: "var(--color-studio)", icon: "M12 2l1.8 4.6L18 8l-4.2 1.4L12 14l-1.8-4.6L6 8l4.2-1.4zM5 21l7-7", rarity: 2, soundEffect: "SHAZAM!", howToEarn: "Ride 2 Harry Potter rides", quote: "Two wizard rides. The magic is strong with you!" },
  { id: "soaked", name: "Soaked", shortName: "SOAKED", mark: "S", color: "var(--color-splash)", icon: "M12 3c3 4.5 6 7.6 6 11a6 6 0 01-12 0c0-3.4 3-6.5 6-11z", rarity: 2, soundEffect: "SPLOOSH!", howToEarn: "Survive Popeye Barges", quote: "You got drenched and kept going. Respect!" },
  { id: "hopper", name: "Park hopper", shortName: "HOPPER", mark: "P", color: "var(--color-lagoon)", icon: "M5 3h14v15H5zM5 9h14M8 21v-3M16 21v-3", rarity: 2, soundEffect: "CHOO CHOO!", howToEarn: "Take the train between parks", quote: "Two parks, one train, zero walking!" },
  { id: "holiday", name: "Holiday hero", shortName: "HOLIDAY", mark: "H", color: "var(--color-holly)", icon: "M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5", rarity: 3, soundEffect: "HO HO HO!", howToEarn: "Find 4 holiday surprises", quote: "Even the Grinch was impressed. Maybe." },
  { id: "spotter", name: "Super spotter", shortName: "SPOTTER", mark: "C", color: "var(--color-gold)", icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z", rarity: 2, soundEffect: "SPOTTED!", howToEarn: "Find 4 characters", quote: "Nothing gets past those eagle eyes." },
  { id: "half", name: "Halfway", shortName: "HALFWAY", mark: "½", color: "var(--color-together)", icon: "M4 12h16M12 4v16", rarity: 1, soundEffect: "KEEP GOING!", howToEarn: "Finish half the rides", quote: "Halfway there. The best is still ahead!" },
  { id: "legend", name: "Legend", shortName: "LEGEND", mark: "L", color: "var(--color-swap)", icon: "M5 18h14l1-10-5 4-3-6-3 6-5-4z", rarity: 3, soundEffect: "LEGENDARY!", howToEarn: "Complete the whole quest", quote: "You beat the whole quest. Absolute legend." },
];

export interface BadgeStatus extends BadgeDefinition {
  isEarned: boolean;
  earnedAt: string | null;     // ISO time the goal was reached
  earnedWith: string | null;   // what earned it, e.g. "Reign of Kong"
}

interface DoneEntry {
  id: string;
  doneAt: string;
}

// Done items sorted oldest first.
function doneInOrder(doneTimes: DoneTimes, allowedIds: string[]): DoneEntry[] {
  return allowedIds
    .filter((itemId) => doneTimes[itemId])
    .map((itemId) => ({ id: itemId, doneAt: doneTimes[itemId] }))
    .sort((first, second) => first.doneAt.localeCompare(second.doneAt));
}

// The entry that reached a goal of `count` items (the count-th one done), or null if not reached yet.
function entryReachingGoal(entries: DoneEntry[], count: number): DoneEntry | null {
  return entries.length >= count ? entries[count - 1] : null;
}

const QUEST_RIDE_ID_LIST: string[] = [...QUEST_RIDE_IDS];

function rideName(rideId: string): string {
  return QUEST_RIDES.find((ride) => ride.id === rideId)?.name ?? rideId;
}

function sideQuestPlace(sideQuestId: string): string {
  const where = SIDE_QUESTS.find((sideQuest) => sideQuest.id === sideQuestId)?.where ?? "";
  return where.split(" · ")[0];
}

/**
 * Every badge with whether it's earned, when, and what earned it.
 * "When" is the moment the goal was reached, so badges keep their time even if more rides are added later.
 */
export function badgeStatuses({ completedRides, foundSideQuests }: QuestProgress): BadgeStatus[] {
  const ridesDone = doneInOrder(completedRides, QUEST_RIDE_ID_LIST);
  const wizardRidesDone = doneInOrder(completedRides, WIZARD_RIDE_IDS);
  const holidayFinds = doneInOrder(foundSideQuests, SIDE_QUESTS.filter((sideQuest) => sideQuest.category === "holiday").map((sideQuest) => sideQuest.id));
  const characterFinds = doneInOrder(foundSideQuests, SIDE_QUESTS.filter((sideQuest) => sideQuest.category === "character").map((sideQuest) => sideQuest.id));
  const halfOfRides = Math.ceil(QUEST_RIDES.length / 2);

  const reachedBy: Record<BadgeId, { entry: DoneEntry | null; describe: (entry: DoneEntry) => string }> = {
    first: { entry: entryReachingGoal(ridesDone, 1), describe: (entry) => rideName(entry.id) },
    wizard: { entry: entryReachingGoal(wizardRidesDone, 2), describe: (entry) => rideName(entry.id) },
    soaked: { entry: completedRides.popeye ? { id: "popeye", doneAt: completedRides.popeye } : null, describe: () => "Toon Lagoon" },
    hopper: { entry: completedRides["hogwarts-express"] ? { id: "hogwarts-express", doneAt: completedRides["hogwarts-express"] } : null, describe: () => "Hogwarts Express" },
    holiday: { entry: entryReachingGoal(holidayFinds, BADGE_SIDE_QUEST_GOAL), describe: (entry) => sideQuestPlace(entry.id) },
    spotter: { entry: entryReachingGoal(characterFinds, BADGE_SIDE_QUEST_GOAL), describe: (entry) => sideQuestPlace(entry.id) },
    half: { entry: entryReachingGoal(ridesDone, halfOfRides), describe: (entry) => rideName(entry.id) },
    legend: { entry: entryReachingGoal(ridesDone, QUEST_RIDES.length), describe: (entry) => rideName(entry.id) },
  };

  return BADGES.map((badge) => {
    const { entry, describe } = reachedBy[badge.id];

    return {
      ...badge,
      isEarned: entry !== null,
      earnedAt: entry?.doneAt ?? null,
      earnedWith: entry ? describe(entry) : null,
    };
  });
}

/** "Reign of Kong · 9:12 AM", or "Not yet earned". */
export function describeBadgeEarned(badge: BadgeStatus): string {
  if (!badge.isEarned || !badge.earnedAt) return "Not yet earned";

  return `${badge.earnedWith} · ${formatParkTime(badge.earnedAt)}`;
}

/** The first badge earned by going from `before` to `after`, or null. Used by the celebration pop-up. */
export function newlyEarnedBadge(before: QuestProgress, after: QuestProgress): BadgeStatus | null {
  const earnedBefore = new Set(badgeStatuses(before).filter((badge) => badge.isEarned).map((badge) => badge.id));

  return badgeStatuses(after).find((badge) => badge.isEarned && !earnedBefore.has(badge.id)) ?? null;
}

// ---------- Comet's words ----------

/** Narrator caption at the top of the Quest screen. */
export function questCaption(completedRides: DoneTimes): string {
  const ridesDone = questRidesDone(completedRides);

  return ridesDone === QUEST_RIDES.length ? "THE END... FOR NOW" : `CHAPTER ${ridesDone + 1} · THE QUEST CONTINUES`;
}

/** What Comet says in the Quest header. */
export function cometLine(completedRides: DoneTimes): string {
  const ridesDone = questRidesDone(completedRides);
  const ridesLeft = QUEST_RIDES.length - ridesDone;
  const nextRide = nextQuestRide(completedRides);

  if (ridesLeft === 0) return "You beat the whole quest. Legendary!";
  if (ridesDone === 0) return "Ready for an epic day? First ride earns your first star.";

  return `Nice moves! ${ridesLeft} to go. Next up: ${nextRide?.name}?`;
}

/** The yellow line under the celebration: "3 MORE RIDES TO GO!" */
export function ridesLeftLine(completedRides: DoneTimes): string {
  const ridesLeft = QUEST_RIDES.length - questRidesDone(completedRides);

  if (ridesLeft === 0) return "QUEST COMPLETE!";
  if (ridesLeft === 1) return "JUST 1 MORE RIDE!";

  return `${ridesLeft} MORE RIDES TO GO!`;
}

const RIDE_SOUND_EFFECTS = ["KA-POW!", "ZOOM!", "WHAM!", "BOOM!", "KRAKOOM!"];

/** Sound effect for finishing a ride: SPLASH! for wet rides, otherwise rotates through the list. */
export function rideSoundEffect(ride: QuestRide, celebrationCount: number): string {
  if (ride.isWet) return "SPLASH!";

  const rideIndex = QUEST_RIDES.findIndex((questRide) => questRide.id === ride.id);

  return RIDE_SOUND_EFFECTS[(rideIndex + celebrationCount) % RIDE_SOUND_EFFECTS.length];
}
