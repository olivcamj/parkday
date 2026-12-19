import { describe, expect, it } from "vitest";
import {
  BADGES,
  QUEST_RIDES,
  SIDE_QUESTS,
  badgeStatuses,
  cometLine,
  describeBadgeEarned,
  newlyEarnedBadge,
  nextQuestRide,
  questCaption,
  rideSoundEffect,
  ridesLeftLine,
  totalStars,
  type DoneTimes,
} from "./quest";

// 9:00 AM park time (Eastern, UTC-5 in December) plus some minutes.
function atMinute(minutesAfterNine: number): string {
  return new Date(Date.UTC(2026, 11, 19, 14, minutesAfterNine)).toISOString();
}

function ridesDoneInOrder(rideIds: string[]): DoneTimes {
  return Object.fromEntries(rideIds.map((rideId, index) => [rideId, atMinute(index * 10)]));
}

const NOTHING_DONE = { completedRides: {}, foundSideQuests: {} };

function badge(progress: { completedRides: DoneTimes; foundSideQuests: DoneTimes }, badgeId: string) {
  const found = badgeStatuses(progress).find((status) => status.id === badgeId);
  if (!found) throw new Error(`no badge ${badgeId}`);
  return found;
}

describe("quest data", () => {
  it("has 10 rides with names and 1-5 scream levels, all found in the ride data", () => {
    expect(QUEST_RIDES).toHaveLength(10);

    for (const ride of QUEST_RIDES) {
      expect(ride.name.length).toBeGreaterThan(0);
      expect(ride.screamLevel).toBeGreaterThanOrEqual(1);
      expect(ride.screamLevel).toBeLessThanOrEqual(5);
    }
  });

  it("has unique side quest ids and 8 badges", () => {
    expect(new Set(SIDE_QUESTS.map((sideQuest) => sideQuest.id)).size).toBe(SIDE_QUESTS.length);
    expect(BADGES).toHaveLength(8);
  });
});

describe("stars and next ride", () => {
  it("counts a star per ride plus side quest points", () => {
    const progress = {
      completedRides: ridesDoneInOrder(["kong", "hippogriff"]),
      foundSideQuests: { grinch: atMinute(5), blue: atMinute(6) }, // 2 + 1 points
    };

    expect(totalStars(progress)).toBe(5);
  });

  it("ignores rides that aren't on the quest", () => {
    expect(totalStars({ completedRides: { velocicoaster: atMinute(0) }, foundSideQuests: {} })).toBe(0);
  });

  it("finds the first ride not done, in list order", () => {
    expect(nextQuestRide({})?.id).toBe("kong");
    expect(nextQuestRide(ridesDoneInOrder(["kong", "cat-in-hat"]))?.id).toBe("hippogriff");
    expect(nextQuestRide(ridesDoneInOrder(QUEST_RIDES.map((ride) => ride.id)))).toBeNull();
  });
});

describe("badges", () => {
  it("earns nothing at the start", () => {
    expect(badgeStatuses(NOTHING_DONE).every((status) => !status.isEarned)).toBe(true);
  });

  it("earns First ride with the first ride's name and time", () => {
    const firstRide = badge({ completedRides: ridesDoneInOrder(["kong", "spider-man"]), foundSideQuests: {} }, "first");

    expect(firstRide.isEarned).toBe(true);
    expect(firstRide.earnedAt).toBe(atMinute(0));
    expect(describeBadgeEarned(firstRide)).toBe("Reign of Kong · 9:00 AM");
  });

  it("needs 2 Harry Potter rides for Wizard, timed at the second one", () => {
    const oneWizardRide = { completedRides: ridesDoneInOrder(["hippogriff"]), foundSideQuests: {} };
    const twoWizardRides = { completedRides: ridesDoneInOrder(["hippogriff", "kong", "gringotts"]), foundSideQuests: {} };

    expect(badge(oneWizardRide, "wizard").isEarned).toBe(false);
    expect(badge(twoWizardRides, "wizard").earnedAt).toBe(atMinute(20));
  });

  it("earns Soaked on Popeye and Park hopper on the train", () => {
    const progress = { completedRides: ridesDoneInOrder(["popeye", "hogwarts-express"]), foundSideQuests: {} };

    expect(badge(progress, "soaked").isEarned).toBe(true);
    expect(badge(progress, "hopper").earnedWith).toBe("Hogwarts Express");
  });

  it("needs 4 holiday finds for Holiday hero; character finds don't count", () => {
    const threeHoliday = { grinch: atMinute(1), "tree-lot": atMinute(2), castle: atMinute(3), blue: atMinute(4) };
    const fourHoliday = { ...threeHoliday, earl: atMinute(5) };

    expect(badge({ completedRides: {}, foundSideQuests: threeHoliday }, "holiday").isEarned).toBe(false);
    expect(badge({ completedRides: {}, foundSideQuests: fourHoliday }, "holiday").earnedWith).toBe("Studios");
  });

  it("earns Halfway at 5 rides and Legend at all 10", () => {
    const allRideIds = QUEST_RIDES.map((ride) => ride.id);
    const halfway = { completedRides: ridesDoneInOrder(allRideIds.slice(0, 5)), foundSideQuests: {} };
    const everything = { completedRides: ridesDoneInOrder(allRideIds), foundSideQuests: {} };

    expect(badge(halfway, "half").isEarned).toBe(true);
    expect(badge(halfway, "legend").isEarned).toBe(false);
    expect(badge(everything, "legend").isEarned).toBe(true);
  });

  it("reports the badge a new ride just earned", () => {
    const before = NOTHING_DONE;
    const after = { completedRides: ridesDoneInOrder(["kong"]), foundSideQuests: {} };

    expect(newlyEarnedBadge(before, after)?.id).toBe("first");
    expect(newlyEarnedBadge(after, after)).toBeNull();
  });
});

describe("Comet's words", () => {
  it("changes the caption and line as the quest goes", () => {
    expect(questCaption({})).toBe("CHAPTER 1 · THE QUEST CONTINUES");
    expect(cometLine({})).toContain("First ride");

    const threeDone = ridesDoneInOrder(["kong", "hippogriff", "cat-in-hat"]);
    expect(questCaption(threeDone)).toBe("CHAPTER 4 · THE QUEST CONTINUES");
    expect(cometLine(threeDone)).toBe("Nice moves! 7 to go. Next up: Spider-Man?");

    const allDone = ridesDoneInOrder(QUEST_RIDES.map((ride) => ride.id));
    expect(questCaption(allDone)).toBe("THE END... FOR NOW");
    expect(ridesLeftLine(allDone)).toBe("QUEST COMPLETE!");
  });

  it("says JUST 1 MORE RIDE with one left", () => {
    const nineDone = ridesDoneInOrder(QUEST_RIDES.slice(0, 9).map((ride) => ride.id));

    expect(ridesLeftLine(nineDone)).toBe("JUST 1 MORE RIDE!");
  });

  it("uses SPLASH! for wet rides", () => {
    const popeye = QUEST_RIDES.find((ride) => ride.id === "popeye");
    if (!popeye) throw new Error("popeye missing");

    expect(rideSoundEffect(popeye, 3)).toBe("SPLASH!");
  });
});
