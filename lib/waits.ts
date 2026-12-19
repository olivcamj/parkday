// Turns Queue-Times.com live wait times into RideWait[] for the app.
// Pure: no fetch, no React. Data credit required in UI: "Powered by Queue-Times.com" (linked).

import type { ParkCode } from "./shows";

// Park code -> Queue-Times park id (the same ids scripts/log-waits.mjs uses)
export const QUEUE_TIMES_PARK_IDS: Record<ParkCode, number> = {
  IOA: 64, // Universal's Islands of Adventure
  USF: 65, // Universal Studios Florida
};

// --- Queue-Times shapes (only the fields we use) ---
// Field names inside these types must match the Queue-Times API exactly; don't rename them.
export interface QueueTimesRide {
  id: number;
  name: string;
  is_open: boolean;
  wait_time: number;    // minutes; Queue-Times sends 0 when a ride is closed
  last_updated: string; // ISO 8601 time Queue-Times last checked this ride
}

export interface QueueTimesLand {
  name: string;
  rides: QueueTimesRide[];
}

export interface QueueTimesResponse {
  lands?: QueueTimesLand[];
  rides?: QueueTimesRide[]; // rides Queue-Times hasn't put in a land
}

// --- Our ride data (the fields we use from data/snapshots/universal-rides.json) ---
export interface RideInfo {
  id: string;
  name: string;
  park: ParkCode | "BOTH";
  land: string; // a ride in both parks lists both lands, e.g. "Diagon Alley / Hogsmeade"
  queueTimesRideId: number | Partial<Record<ParkCode, number>> | null;
  averageWaitMinutes?: number | Partial<Record<ParkCode, number>> | null; // all-time average from Queue-Times stats
}

// data/baseline.json from scripts/build-baseline.mjs: Queue-Times ride id -> park hour (0-23) -> typical wait in minutes.
export type HourlyBaseline = Record<string, Record<string, number>>;

// Which lands are in which park, from the "lands" walking graph in universal-rides.json.
export type LandsByPark = Record<ParkCode, string[]>;

// --- Our shape ---
export interface RideWait {
  id: string;                 // our ride id from universal-rides.json
  name: string;
  park: ParkCode;
  land: string;
  isOpen: boolean;
  waitMinutes: number | null; // null when the ride is closed
  usualMinutes: number | null; // typical wait at this hour if we have logged data, else the all-time average
  lastUpdated: string;        // ISO 8601 time Queue-Times last checked this ride
}

/** The Queue-Times ride id for this ride in this park, or null if it doesn't have one there. */
export function queueTimesIdFor(ride: RideInfo, park: ParkCode): number | null {
  if (ride.queueTimesRideId === null) return null;

  if (typeof ride.queueTimesRideId === "number") {
    return ride.park === park ? ride.queueTimesRideId : null;
  }

  return ride.queueTimesRideId[park] ?? null;
}

/** The all-time average wait for this ride in this park, or null if we don't have one. */
export function averageWaitFor(ride: RideInfo, park: ParkCode): number | null {
  const average = ride.averageWaitMinutes ?? null;

  if (average === null) return null;
  if (typeof average === "number") return average;

  return average[park] ?? null;
}

/**
 * The usual wait for this ride right now: the logged typical wait for this park hour if
 * data/baseline.json has one, otherwise the all-time average.
 */
export function usualWaitFor(
  ride: RideInfo,
  park: ParkCode,
  hourlyBaseline: HourlyBaseline,
  parkHour: number,
): number | null {
  const queueTimesId = queueTimesIdFor(ride, park);
  const loggedWait = queueTimesId === null ? undefined : hourlyBaseline[String(queueTimesId)]?.[String(parkHour)];

  return loggedWait ?? averageWaitFor(ride, park);
}

/** The hour (0-23) in the parks' time zone, whatever time zone the server or phone is in. */
export function parkHour(date: Date): number {
  const hourText = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    hourCycle: "h23",
  }).format(date);

  return Number(hourText);
}

/** A ride in both parks lists both lands ("Diagon Alley / Hogsmeade"); pick the one in this park. */
export function landInPark(ride: RideInfo, park: ParkCode, landsByPark: LandsByPark): string {
  if (ride.park !== "BOTH") return ride.land;

  const landNames = ride.land.split("/").map((landName) => landName.trim());

  return landNames.find((landName) => landsByPark[park].includes(landName)) ?? ride.land;
}

/**
 * Matches one park's Queue-Times response to our rides.
 * Only rides in universal-rides.json are returned; Queue-Times extras (single rider lines, Ollivanders) are skipped.
 * A ride Queue-Times didn't report this time is left out rather than guessed as closed.
 * Sorted: open rides shortest wait first, then closed rides alphabetically.
 */
export function toRideWaits(
  park: ParkCode,
  body: QueueTimesResponse,
  rides: RideInfo[],
  landsByPark: LandsByPark,
  usualWaits: { hourlyBaseline: HourlyBaseline; parkHour: number } = { hourlyBaseline: {}, parkHour: 12 },
): RideWait[] {
  const queueTimesRides = [
    ...(body.lands ?? []).flatMap((land) => land.rides),
    ...(body.rides ?? []),
  ];

  const queueTimesRidesById = new Map(queueTimesRides.map((queueTimesRide) => [queueTimesRide.id, queueTimesRide]));

  const rideWaits: RideWait[] = [];

  for (const ride of rides) {
    const queueTimesId = queueTimesIdFor(ride, park);
    if (queueTimesId === null) continue;

    const queueTimesRide = queueTimesRidesById.get(queueTimesId);
    if (!queueTimesRide) continue;

    rideWaits.push({
      id: ride.id,
      name: ride.name,
      park,
      land: landInPark(ride, park, landsByPark),
      isOpen: queueTimesRide.is_open,
      waitMinutes: queueTimesRide.is_open ? queueTimesRide.wait_time : null,
      usualMinutes: usualWaitFor(ride, park, usualWaits.hourlyBaseline, usualWaits.parkHour),
      lastUpdated: queueTimesRide.last_updated,
    });
  }

  return rideWaits.sort((first, second) => {
    if (first.isOpen !== second.isOpen) return first.isOpen ? -1 : 1;

    const firstWait = first.waitMinutes ?? 0;
    const secondWait = second.waitMinutes ?? 0;

    return firstWait - secondWait || first.name.localeCompare(second.name);
  });
}

/** Lands in each park, read from the "lands" walking graph's edges in universal-rides.json. */
export function landsByParkFromGraph(
  landsGraph: Record<ParkCode, { edges: [string, string, number][] }>,
): LandsByPark {
  const landsInPark = (park: ParkCode) => [
    ...new Set(landsGraph[park].edges.flatMap(([fromLand, toLand]) => [fromLand, toLand])),
  ];

  return { IOA: landsInPark("IOA"), USF: landsInPark("USF") };
}
