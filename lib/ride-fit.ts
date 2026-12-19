// Can the whole party ride this together? Pure: no fetch, no React.
// Uses the ride rules in data/snapshots/universal-rides.json and the party from the store.

import type { PartyMember } from "./park-day-store";

/** Every status has its own badge in components/ui/StatusBadge.tsx. */
export type FitStatus = "together" | "split" | "swap" | "check" | "short" | "ask";

// The ride fields used here (from universal-rides.json).
export interface RideRules {
  minHeightIn: number | null;     // null = no height requirement
  trioTogether: boolean | null;   // can 3 riders share one row or vehicle? null = not known
  childSwap: boolean;             // can adults take turns while one waits with the child?
}

export interface RideFit {
  status: FitStatus;
  label?: string; // replaces the badge's default words when there's something more specific to say
}

// A child within this many inches of the limit should be measured at the ride:
// height in shoes, posture and the ride's own measuring stick can each change it.
const HEIGHT_MARGIN_INCHES = 1;

/**
 * Works out the badge for a ride, checking in this order:
 * 1. Height: can every child ride? (too short -> Child Swap or Too short; close to the limit or not measured -> Check height)
 * 2. Seating: can the party sit together? (yes -> together, no -> split, unknown -> ask)
 */
export function groupFit(ride: RideRules, party: PartyMember[]): RideFit {
  const children = party.filter((member) => member.role === "child");

  if (ride.minHeightIn !== null && children.length > 0) {
    const minimumHeight = ride.minHeightIn;
    const heightLabel = `Check height · ${minimumHeight}"`;

    // Any child not measured yet: can't say, so ask for a check.
    if (children.some((child) => child.heightInches === null)) {
      return { status: "check", label: heightLabel };
    }

    const shortestChildHeight = Math.min(...children.map((child) => child.heightInches as number));

    if (shortestChildHeight < minimumHeight) {
      return ride.childSwap
        ? { status: "swap", label: "Child Swap · take turns" }
        : { status: "short", label: `Too short · ${minimumHeight}"` };
    }

    if (shortestChildHeight < minimumHeight + HEIGHT_MARGIN_INCHES) {
      return { status: "check", label: heightLabel };
    }
  }

  if (ride.trioTogether === true) return { status: "together" };
  if (ride.trioTogether === false) return { status: "split" };

  return { status: "ask" };
}
