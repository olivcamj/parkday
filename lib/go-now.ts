// Picks the rides for the Now screen's "Go now" list. Pure: no fetch, no React.

import type { PartyMember } from "./park-day-store";
import { groupFit, type RideFit, type RideRules } from "./ride-fit";
import type { RideWait } from "./waits";

export interface GoNowRide {
  wait: RideWait;
  fit: RideFit;
}

export const GO_NOW_LIMIT = 5;

/**
 * Open rides with a posted wait that the party can do, shortest wait first.
 * - Skips rides the child is too short for with no Child Swap (nobody wants to queue for a "no").
 * - Skips open rides posted at 0 minutes: Queue-Times often reports 0 when a ride simply has no posted wait,
 *   so it isn't a reliable "walk on".
 */
export function pickGoNowRides(
  rideWaits: RideWait[],
  rulesByRideId: Record<string, RideRules>,
  party: PartyMember[],
  limit = GO_NOW_LIMIT,
): GoNowRide[] {
  const goNowRides: GoNowRide[] = [];

  for (const wait of rideWaits) {
    if (!wait.isOpen || wait.waitMinutes === null || wait.waitMinutes <= 0) continue;

    const rules = rulesByRideId[wait.id];
    if (!rules) continue;

    const fit = groupFit(rules, party);
    if (fit.status === "short") continue;

    goNowRides.push({ wait, fit });
  }

  return goNowRides
    .sort((first, second) => (first.wait.waitMinutes ?? 0) - (second.wait.waitMinutes ?? 0))
    .slice(0, limit);
}
