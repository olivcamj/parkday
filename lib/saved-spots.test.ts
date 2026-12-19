import { describe, expect, it } from "vitest";
import {
  LOCKER_RIDES,
  describeFreeTime,
  estimateFreeMinutes,
  formatSavedTime,
  freeMinutesLeft,
  freeUntilFrom,
  hasParkingDetails,
  lockerRidesInPark,
} from "./saved-spots";

describe("hasParkingDetails", () => {
  it("needs at least one field filled in", () => {
    expect(hasParkingDetails({ garage: "", section: "", level: "", row: "" })).toBe(false);
    expect(hasParkingDetails({ garage: "  ", section: "", level: "", row: "" })).toBe(false);
    expect(hasParkingDetails({ garage: "", section: "", level: "4", row: "" })).toBe(true);
  });
});

describe("formatSavedTime", () => {
  const now = new Date("2026-12-19T20:00:00Z"); // 3:00 PM Eastern

  it("shows just the time for something saved today", () => {
    expect(formatSavedTime("2026-12-19T13:41:00Z", now)).toBe("Saved 8:41 AM");
  });

  it("adds the date for something saved on another day", () => {
    expect(formatSavedTime("2026-12-18T13:41:00Z", now)).toBe("Saved Dec 18, 8:41 AM");
  });

  it("goes by the park's day, not UTC", () => {
    // 11:30 PM Eastern on Dec 18 is already Dec 19 in UTC
    const lateNow = new Date("2026-12-19T04:45:00Z"); // 11:45 PM Eastern, Dec 18

    expect(formatSavedTime("2026-12-19T04:30:00Z", lateNow)).toBe("Saved 11:30 PM");
  });
});

describe("locker rides", () => {
  it("lists the rides with lockers in each park, from universal-rides.json", () => {
    const islandsRideIds = lockerRidesInPark("IOA").map((ride) => ride.rideId);

    expect(islandsRideIds).toContain("forbidden-journey");
    expect(islandsRideIds).toContain("dudley");
    expect(islandsRideIds).not.toContain("gringotts"); // that's in Universal Studios
  });

  it("knows which lockers are free while riding and which are paid", () => {
    const lockerKindFor = (rideId: string) => LOCKER_RIDES.find((ride) => ride.rideId === rideId)?.lockerKind;

    expect(lockerKindFor("forbidden-journey")).toBe("free-while-riding");
    expect(lockerKindFor("jp-river")).toBe("paid");
  });
});

describe("locker free time", () => {
  const rentedAt = new Date("2026-12-19T15:00:00Z");

  it("guesses free minutes from the posted wait plus the ride", () => {
    expect(estimateFreeMinutes(35)).toBe(45);
    expect(estimateFreeMinutes(null)).toBeNull();
  });

  it("works out when the free time ends", () => {
    expect(freeUntilFrom(rentedAt, 45)).toBe("2026-12-19T15:45:00.000Z");
  });

  it("counts down the minutes left, rounding up", () => {
    const freeUntil = "2026-12-19T15:45:00.000Z";

    expect(freeMinutesLeft(freeUntil, new Date("2026-12-19T15:23:00Z"))).toBe(22);
    expect(freeMinutesLeft(freeUntil, new Date("2026-12-19T15:44:30Z"))).toBe(1);
    expect(freeMinutesLeft(freeUntil, new Date("2026-12-19T16:00:00Z"))).toBe(0);
  });

  it("describes the time left, and warns once it's up", () => {
    const freeUntil = "2026-12-19T15:45:00.000Z";

    expect(describeFreeTime(freeUntil, new Date("2026-12-19T15:23:00Z"))).toBe("Free for about 22 more min");
    expect(describeFreeTime(freeUntil, new Date("2026-12-19T15:50:00Z"))).toBe("Free time is up. Fees may apply now");
  });
});
