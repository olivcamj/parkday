// The Rides screen's list: every ride in the selected park with its live wait and party badge,
// plus the filter pills. Pure: no fetch, no React.

import type { PartyMember } from "./park-day-store";
import { groupFit, type RideFit, type RideRules } from "./ride-fit";
import type { ParkCode } from "./shows";
import type { RideWait } from "./waits";

// The ride fields used here (from universal-rides.json).
export interface RideListSource extends RideRules {
  id: string;
  shortName: string;
  park: string; // "IOA", "USF" or "BOTH"
  land: string;
}

export interface RideListItem {
  id: string;
  name: string;
  land: string;
  isOpen: boolean | null;     // null = no live data for this ride
  waitMinutes: number | null; // null = closed or no posted wait
  fit: RideFit;
}

export type RideFilter = "all" | "together" | "swap" | "shortest";

export const RIDE_FILTERS: { id: RideFilter; label: string }[] = [
  { id: "all", label: "ALL" },
  { id: "together", label: "All 3 together" },
  { id: "swap", label: "Child Swap" },
  { id: "shortest", label: "Shortest wait" },
];

// Waits this long or longer get the hot (red) box.
export const HOT_WAIT_MINUTES = 45;

/**
 * Every ride in the park, in the data file's order (grouped by land), with live waits merged in.
 * Rides with no live data are still listed, so the screen works offline before the first fetch.
 */
export function buildRideList(
  park: ParkCode,
  rides: RideListSource[],
  rideWaits: RideWait[] | null,
  party: PartyMember[],
): RideListItem[] {
  const waitsById = new Map((rideWaits ?? []).map((rideWait) => [rideWait.id, rideWait]));

  return rides
    .filter((ride) => ride.park === park || ride.park === "BOTH")
    .map((ride) => {
      const liveWait = waitsById.get(ride.id);

      return {
        id: ride.id,
        name: ride.shortName,
        // Hogwarts Express has "Diagon Alley / Hogsmeade"; the live data knows which station this park has.
        land: liveWait?.land ?? ride.land,
        isOpen: liveWait ? liveWait.isOpen : null,
        waitMinutes: liveWait?.isOpen ? liveWait.waitMinutes : null,
        fit: groupFit(ride, party),
      };
    });
}

function hasPostedWait(item: RideListItem): boolean {
  return item.isOpen === true && item.waitMinutes !== null;
}

/**
 * Applies a filter pill.
 * - together / swap: only rides with that party badge
 * - shortest: everything, open rides with a posted wait first (shortest first), then the rest in park order
 */
export function filterRideList(items: RideListItem[], filter: RideFilter): RideListItem[] {
  if (filter === "together") return items.filter((item) => item.fit.status === "together");
  if (filter === "swap") return items.filter((item) => item.fit.status === "swap");

  if (filter === "shortest") {
    const withWaits = items.filter(hasPostedWait).sort((first, second) => (first.waitMinutes ?? 0) - (second.waitMinutes ?? 0));
    const withoutWaits = items.filter((item) => !hasPostedWait(item));

    return [...withWaits, ...withoutWaits];
  }

  return items;
}

/** What goes in the wait box: the minutes, "—" with no data, or "SHUT" when closed. */
export function waitBoxText(item: RideListItem): string {
  if (item.isOpen === false) return "SHUT";
  if (item.waitMinutes === null) return "—";

  return String(item.waitMinutes);
}
