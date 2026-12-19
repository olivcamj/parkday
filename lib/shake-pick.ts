// "Shake for a pick": Comet picks a ride the whole party can do together right now.
// Pure: no fetch, no React. The screen passes in a random number so tests can control the pick.

import type { PartyMember } from "./park-day-store";
import { groupFit, type RideRules } from "./ride-fit";
import type { RideWait } from "./waits";

// The ride fields used here (from universal-rides.json).
export interface PickRideSource extends RideRules {
  id: string;
  shortName: string;
  wet: boolean;
}

export interface PickCandidate {
  id: string;
  name: string;          // short name, e.g. "Spider-Man"
  land: string;
  waitMinutes: number;
  usualMinutes: number | null;
  isWet: boolean;
}

export interface PickCandidates {
  candidates: PickCandidate[];
  isShorterThanUsual: boolean; // false = nothing was shorter than usual, so these are just the open rides
}

/**
 * Open rides with a posted wait where all 3 can ride together.
 * Prefers the ones shorter than usual right now; if there are none, falls back to all of them.
 */
export function findPickCandidates(
  rideWaits: RideWait[],
  ridesById: Record<string, PickRideSource>,
  party: PartyMember[],
): PickCandidates {
  const together: PickCandidate[] = [];

  for (const rideWait of rideWaits) {
    if (!rideWait.isOpen || rideWait.waitMinutes === null || rideWait.waitMinutes <= 0) continue;

    const ride = ridesById[rideWait.id];
    if (!ride || groupFit(ride, party).status !== "together") continue;

    together.push({
      id: ride.id,
      name: ride.shortName,
      land: rideWait.land,
      waitMinutes: rideWait.waitMinutes,
      usualMinutes: rideWait.usualMinutes,
      isWet: ride.wet,
    });
  }

  const shorterThanUsual = together.filter(
    (candidate) => candidate.usualMinutes !== null && candidate.waitMinutes < candidate.usualMinutes,
  );

  return shorterThanUsual.length > 0
    ? { candidates: shorterThanUsual, isShorterThanUsual: true }
    : { candidates: together, isShorterThanUsual: false };
}

/** Picks one candidate. randomNumber is 0 (inclusive) to 1 (exclusive), like Math.random(). */
export function pickOne(candidates: PickCandidate[], randomNumber: number): PickCandidate | null {
  if (candidates.length === 0) return null;

  return candidates[Math.min(candidates.length - 1, Math.floor(randomNumber * candidates.length))];
}

/** What Comet says about the pick. */
export function cometPickLine(pick: PickCandidate): string {
  if (pick.isWet) return "Prepare to get SOAKED. Want a poncho first?";

  if (pick.usualMinutes !== null && pick.waitMinutes <= pick.usualMinutes / 2) {
    return `Half the usual wait. ${pick.name} is calling your name!`;
  }

  if (pick.usualMinutes !== null && pick.waitMinutes < pick.usualMinutes) {
    return "The line is shorter than usual. GO GO GO!";
  }

  return `${pick.waitMinutes} minutes and you all ride together. Let's do it!`;
}
