import { describe, expect, it } from "vitest";
import type { PartyMember } from "./park-day-store";
import { buildRideList, filterRideList, waitBoxText, type RideListSource } from "./ride-list";
import type { RideWait } from "./waits";

const PARTY: PartyMember[] = [
  { id: "adult-1", name: "Adult 1", role: "adult", heightInches: null },
  { id: "child-1", name: "Child", role: "child", heightInches: 48 },
];

const RIDES: RideListSource[] = [
  { id: "kong", shortName: "Reign of Kong", park: "IOA", land: "Skull Island", minHeightIn: 36, trioTogether: true, childSwap: true },
  { id: "hulk", shortName: "Hulk Coaster", park: "IOA", land: "Marvel", minHeightIn: 54, trioTogether: false, childSwap: true },
  { id: "popeye", shortName: "Popeye Barges", park: "IOA", land: "Toon Lagoon", minHeightIn: 42, trioTogether: true, childSwap: true },
  { id: "train", shortName: "Hogwarts Express", park: "BOTH", land: "Diagon Alley / Hogsmeade", minHeightIn: null, trioTogether: true, childSwap: false },
  { id: "mib", shortName: "Men in Black", park: "USF", land: "World Expo", minHeightIn: 42, trioTogether: true, childSwap: true },
];

function liveWait(id: string, waitMinutes: number | null, isOpen = true, land = "Somewhere"): RideWait {
  return { id, name: id, park: "IOA", land, isOpen, waitMinutes, usualMinutes: null, lastUpdated: "2026-12-19T15:00:00.000Z" };
}

describe("buildRideList", () => {
  it("lists the park's rides plus rides in both parks, in data order", () => {
    const items = buildRideList("IOA", RIDES, null, PARTY);

    expect(items.map((item) => item.id)).toEqual(["kong", "hulk", "popeye", "train"]);
    expect(items.every((item) => item.isOpen === null && item.waitMinutes === null)).toBe(true);
  });

  it("merges in live waits and uses the live land for the train", () => {
    const items = buildRideList("IOA", RIDES, [liveWait("kong", 20), liveWait("train", 15, true, "Hogsmeade"), liveWait("popeye", 30, false)], PARTY);

    expect(items.find((item) => item.id === "kong")?.waitMinutes).toBe(20);
    expect(items.find((item) => item.id === "train")?.land).toBe("Hogsmeade");
    expect(items.find((item) => item.id === "popeye")).toMatchObject({ isOpen: false, waitMinutes: null });
  });

  it("gives each ride the party badge", () => {
    const items = buildRideList("IOA", RIDES, null, PARTY);

    expect(items.find((item) => item.id === "kong")?.fit.status).toBe("together");
    expect(items.find((item) => item.id === "hulk")?.fit.status).toBe("swap");
  });
});

describe("filterRideList", () => {
  const items = buildRideList("IOA", RIDES, [liveWait("kong", 40), liveWait("hulk", 10), liveWait("popeye", 25, false), liveWait("train", 15)], PARTY);

  it("filters by badge", () => {
    expect(filterRideList(items, "together").map((item) => item.id)).toEqual(["kong", "popeye", "train"]);
    expect(filterRideList(items, "swap").map((item) => item.id)).toEqual(["hulk"]);
    expect(filterRideList(items, "all")).toHaveLength(4);
  });

  it("sorts shortest wait first, with closed rides last", () => {
    expect(filterRideList(items, "shortest").map((item) => item.id)).toEqual(["hulk", "train", "kong", "popeye"]);
  });
});

describe("waitBoxText", () => {
  it("shows minutes, SHUT when closed, and a dash with no data", () => {
    const [kong, hulk, popeye] = buildRideList("IOA", RIDES, [liveWait("kong", 20), liveWait("popeye", null, false)], PARTY);

    expect(waitBoxText(kong)).toBe("20");
    expect(waitBoxText(hulk)).toBe("—");
    expect(waitBoxText(popeye)).toBe("SHUT");
  });
});
