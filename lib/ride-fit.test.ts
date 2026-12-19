import { describe, expect, it } from "vitest";
import type { PartyMember } from "./park-day-store";
import { groupFit, type RideRules } from "./ride-fit";

const adults: PartyMember[] = [
  { id: "adult-1", name: "Adult 1", role: "adult", heightInches: null },
  { id: "adult-2", name: "Adult 2", role: "adult", heightInches: null },
];

function partyWithChild(heightInches: number | null): PartyMember[] {
  return [...adults, { id: "child-1", name: "Child", role: "child", heightInches }];
}

// Real rules from universal-rides.json
const kong: RideRules = { minHeightIn: 36, trioTogether: true, childSwap: true };
const forbiddenJourney: RideRules = { minHeightIn: 48, trioTogether: true, childSwap: true };
const velocicoaster: RideRules = { minHeightIn: 51, trioTogether: false, childSwap: true };
const hagrid: RideRules = { minHeightIn: 48, trioTogether: false, childSwap: true };
const seussTrolley: RideRules = { minHeightIn: 36, trioTogether: null, childSwap: true };
const hogwartsExpress: RideRules = { minHeightIn: null, trioTogether: true, childSwap: false };

describe("groupFit with a 48-inch child", () => {
  const party = partyWithChild(48);

  it("says all together when the child is well over the limit and 3 fit in a row", () => {
    expect(groupFit(kong, party)).toEqual({ status: "together" });
  });

  it("asks for a height check when the child is right at the limit", () => {
    expect(groupFit(forbiddenJourney, party)).toEqual({ status: "check", label: 'Check height · 48"' });
    expect(groupFit(hagrid, party).status).toBe("check");
  });

  it("suggests Child Swap when the child is too short and the ride offers it", () => {
    expect(groupFit(velocicoaster, party)).toEqual({ status: "swap", label: "Child Swap · take turns" });
  });

  it("says too short when the ride has no Child Swap", () => {
    const noSwapRide: RideRules = { minHeightIn: 54, trioTogether: true, childSwap: false };

    expect(groupFit(noSwapRide, party)).toEqual({ status: "short", label: 'Too short · 54"' });
  });

  it("says ask at the ride when seating isn't known", () => {
    expect(groupFit(seussTrolley, party)).toEqual({ status: "ask" });
  });

  it("ignores height for rides with no requirement", () => {
    expect(groupFit(hogwartsExpress, party)).toEqual({ status: "together" });
  });
});

describe("groupFit with other parties", () => {
  it("says split when the child is tall enough but 3 can't sit together", () => {
    expect(groupFit(hagrid, partyWithChild(50))).toEqual({ status: "split" });
  });

  it("asks for a height check when the child hasn't been measured", () => {
    expect(groupFit(kong, partyWithChild(null))).toEqual({ status: "check", label: 'Check height · 36"' });
  });

  it("goes by the shortest child", () => {
    const twoChildren: PartyMember[] = [
      ...partyWithChild(52),
      { id: "child-2", name: "Little one", role: "child", heightInches: 40 },
    ];

    expect(groupFit(forbiddenJourney, twoChildren).status).toBe("swap");
  });

  it("skips height checks for a party of adults", () => {
    expect(groupFit(velocicoaster, adults)).toEqual({ status: "split" });
  });
});
