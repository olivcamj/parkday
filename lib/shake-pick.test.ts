import { describe, expect, it } from "vitest";
import type { PartyMember } from "./park-day-store";
import { cometPickLine, findPickCandidates, pickOne, type PickRideSource } from "./shake-pick";
import type { RideWait } from "./waits";

const PARTY: PartyMember[] = [
  { id: "adult-1", name: "Adult 1", role: "adult", heightInches: null },
  { id: "child-1", name: "Child", role: "child", heightInches: 48 },
];

const RIDES_BY_ID: Record<string, PickRideSource> = {
  kong: { id: "kong", shortName: "Reign of Kong", wet: false, minHeightIn: 36, trioTogether: true, childSwap: true },
  "spider-man": { id: "spider-man", shortName: "Spider-Man", wet: false, minHeightIn: 40, trioTogether: true, childSwap: true },
  popeye: { id: "popeye", shortName: "Popeye Barges", wet: true, minHeightIn: 42, trioTogether: true, childSwap: true },
  hulk: { id: "hulk", shortName: "Hulk Coaster", wet: false, minHeightIn: 54, trioTogether: false, childSwap: true },
  hippogriff: { id: "hippogriff", shortName: "Flight of the Hippogriff", wet: false, minHeightIn: 36, trioTogether: false, childSwap: true },
};

function liveWait(id: string, waitMinutes: number | null, usualMinutes: number | null, isOpen = true): RideWait {
  return { id, name: id, park: "IOA", land: "Land", isOpen, waitMinutes, usualMinutes, lastUpdated: "2026-12-19T15:00:00.000Z" };
}

describe("findPickCandidates", () => {
  it("keeps open rides all 3 can ride together that are shorter than usual", () => {
    const result = findPickCandidates(
      [
        liveWait("kong", 20, 40),        // yes
        liveWait("spider-man", 50, 40),  // longer than usual
        liveWait("popeye", 30, 50, false), // closed
        liveWait("hulk", 10, 60),        // child too short
        liveWait("hippogriff", 5, 20),   // party split up
      ],
      RIDES_BY_ID,
      PARTY,
    );

    expect(result.isShorterThanUsual).toBe(true);
    expect(result.candidates.map((candidate) => candidate.id)).toEqual(["kong"]);
  });

  it("falls back to every together ride when none is shorter than usual", () => {
    const result = findPickCandidates([liveWait("kong", 45, 40), liveWait("spider-man", 30, null)], RIDES_BY_ID, PARTY);

    expect(result.isShorterThanUsual).toBe(false);
    expect(result.candidates.map((candidate) => candidate.id)).toEqual(["kong", "spider-man"]);
  });

  it("skips rides posted at 0 minutes", () => {
    expect(findPickCandidates([liveWait("kong", 0, 40)], RIDES_BY_ID, PARTY).candidates).toEqual([]);
  });
});

describe("pickOne", () => {
  it("uses the random number to choose, and handles an empty list", () => {
    const { candidates } = findPickCandidates([liveWait("kong", 20, 40), liveWait("spider-man", 25, 45)], RIDES_BY_ID, PARTY);

    expect(pickOne(candidates, 0)?.id).toBe("kong");
    expect(pickOne(candidates, 0.99)?.id).toBe("spider-man");
    expect(pickOne([], 0.5)).toBeNull();
  });
});

describe("cometPickLine", () => {
  const base = { id: "kong", name: "Reign of Kong", land: "Skull Island", isWet: false };

  it("talks about ponchos for wet rides and half waits for big savings", () => {
    expect(cometPickLine({ ...base, isWet: true, waitMinutes: 30, usualMinutes: 50 })).toContain("SOAKED");
    expect(cometPickLine({ ...base, waitMinutes: 20, usualMinutes: 40 })).toBe("Half the usual wait. Reign of Kong is calling your name!");
    expect(cometPickLine({ ...base, waitMinutes: 30, usualMinutes: 40 })).toContain("shorter than usual");
    expect(cometPickLine({ ...base, waitMinutes: 30, usualMinutes: null })).toContain("30 minutes");
  });
});
