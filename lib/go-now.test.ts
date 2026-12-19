import { describe, expect, it } from "vitest";
import { createDefaultData } from "./park-day-store";
import { pickGoNowRides } from "./go-now";
import type { RideRules } from "./ride-fit";
import type { RideWait } from "./waits";

const party = createDefaultData().party; // 2 adults + a 48-inch child

function rideWait(id: string, isOpen: boolean, waitMinutes: number | null): RideWait {
  return { id, name: id, park: "IOA", land: "Somewhere", isOpen, waitMinutes, usualMinutes: null, lastUpdated: "2026-12-19T00:00:00.000Z" };
}

const rulesByRideId: Record<string, RideRules> = {
  kong: { minHeightIn: 36, trioTogether: true, childSwap: true },
  velocicoaster: { minHeightIn: 51, trioTogether: false, childSwap: true },
  hagrid: { minHeightIn: 48, trioTogether: false, childSwap: true },
  "tall-no-swap": { minHeightIn: 54, trioTogether: true, childSwap: false },
  spider: { minHeightIn: 40, trioTogether: true, childSwap: true },
};

describe("pickGoNowRides", () => {
  it("lists open rides shortest wait first, with each ride's party badge", () => {
    const picked = pickGoNowRides(
      [rideWait("velocicoaster", true, 45), rideWait("kong", true, 20), rideWait("hagrid", true, 90)],
      rulesByRideId,
      party,
    );

    expect(picked.map((goNowRide) => goNowRide.wait.id)).toEqual(["kong", "velocicoaster", "hagrid"]);
    expect(picked.map((goNowRide) => goNowRide.fit.status)).toEqual(["together", "swap", "check"]);
  });

  it("skips closed rides and rides posted at 0 minutes", () => {
    const picked = pickGoNowRides(
      [rideWait("kong", false, null), rideWait("spider", true, 0), rideWait("hagrid", true, 30)],
      rulesByRideId,
      party,
    );

    expect(picked.map((goNowRide) => goNowRide.wait.id)).toEqual(["hagrid"]);
  });

  it("skips rides the child is too short for with no Child Swap", () => {
    const picked = pickGoNowRides([rideWait("tall-no-swap", true, 5), rideWait("kong", true, 20)], rulesByRideId, party);

    expect(picked.map((goNowRide) => goNowRide.wait.id)).toEqual(["kong"]);
  });

  it("skips rides with no rules in universal-rides.json", () => {
    expect(pickGoNowRides([rideWait("mystery-ride", true, 5)], rulesByRideId, party)).toEqual([]);
  });

  it("shows at most the limit", () => {
    const manyWaits = [10, 20, 30, 40, 50].map((minutes, index) =>
      rideWait(Object.keys(rulesByRideId).filter((rideId) => rideId !== "tall-no-swap")[index % 4], true, minutes),
    );

    expect(pickGoNowRides(manyWaits, rulesByRideId, party, 3)).toHaveLength(3);
  });
});
