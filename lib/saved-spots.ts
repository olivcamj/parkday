// Helpers for the Saved screen: parking fields, locker timers and which rides have lockers. Pure: no React.

import rideData from "@/data/snapshots/universal-rides.json";
import type { ParkingFields } from "./park-day-store";
import type { ParkCode } from "./shows";

const PARK_TIME_ZONE = "America/New_York";

export const PARK_NAMES: Record<ParkCode, string> = {
  IOA: "Islands of Adventure",
  USF: "Universal Studios",
};

// ---------- Parking ----------

// The four parking tiles, left to right.
export const PARKING_FIELDS: { key: keyof ParkingFields; label: string; placeholder: string }[] = [
  { key: "garage", label: "Garage", placeholder: "North" },
  { key: "section", label: "Section", placeholder: "Minions" },
  { key: "level", label: "Level", placeholder: "4" },
  { key: "row", label: "Row", placeholder: "12" },
];

/** true if at least one parking field has something in it. */
export function hasParkingDetails(fields: ParkingFields): boolean {
  return PARKING_FIELDS.some((field) => fields[field.key].trim() !== "");
}

/** "Saved 9:12 AM" today, or "Saved Dec 18, 9:12 AM" on another day. Always in park time. */
export function formatSavedTime(savedAt: string, now: Date): string {
  const savedDate = new Date(savedAt);

  const dayKey = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: PARK_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

  const timeText = new Intl.DateTimeFormat("en-US", { timeZone: PARK_TIME_ZONE, hour: "numeric", minute: "2-digit" }).format(savedDate);

  if (dayKey(savedDate) === dayKey(now)) return `Saved ${timeText}`;

  const dateText = new Intl.DateTimeFormat("en-US", { timeZone: PARK_TIME_ZONE, month: "short", day: "numeric" }).format(savedDate);

  return `Saved ${dateText}, ${timeText}`;
}

// ---------- Lockers ----------

export type LockerKind = "free-while-riding" | "paid";

export interface LockerRide {
  rideId: string;
  name: string;
  park: ParkCode;
  lockerKind: LockerKind;
}

// Rides that need a locker for bags, from the "locker" field in universal-rides.json.
export const LOCKER_RIDES: LockerRide[] = rideData.rides
  .filter((ride) => ride.locker === "free-while-riding" || ride.locker === "paid")
  .map((ride) => ({
    rideId: ride.id,
    name: ride.name,
    park: ride.park as ParkCode,
    lockerKind: ride.locker as LockerKind,
  }));

export function lockerRidesInPark(park: ParkCode): LockerRide[] {
  return LOCKER_RIDES.filter((ride) => ride.park === park);
}

// Where the all-day rental lockers are, from the "locker" note in universal-rides.json. "" = not known yet.
export const ALL_DAY_LOCKER_NOTES: Record<ParkCode, string> = {
  IOA: "Inside the gate, far left by stroller rental",
  USF: "",
};

// Free-while-riding lockers are free for roughly the posted wait plus the ride itself.
// This is only a starting guess for the form; the locker screen shows the real time.
const RIDE_AND_WALK_MINUTES = 10;

/** A guess at a ride locker's free minutes from the ride's posted wait, or null if there's no posted wait. */
export function estimateFreeMinutes(postedWaitMinutes: number | null): number | null {
  if (postedWaitMinutes === null) return null;

  return postedWaitMinutes + RIDE_AND_WALK_MINUTES;
}

/** The time a locker's free period ends, from when it was rented and how many free minutes it has. */
export function freeUntilFrom(rentedAt: Date, freeMinutes: number): string {
  return new Date(rentedAt.getTime() + freeMinutes * 60_000).toISOString();
}

/** Whole minutes of free time left (never below 0), rounded up so "1 more min" shows until it's really up. */
export function freeMinutesLeft(freeUntil: string, now: Date): number {
  const millisecondsLeft = Date.parse(freeUntil) - now.getTime();

  return Math.max(0, Math.ceil(millisecondsLeft / 60_000));
}

/** "Free for about 22 more min", or a warning once the free time is up. */
export function describeFreeTime(freeUntil: string, now: Date): string {
  const minutesLeft = freeMinutesLeft(freeUntil, now);

  if (minutesLeft === 0) return "Free time is up. Fees may apply now";

  return `Free for about ${minutesLeft} more min`;
}
