import { describe, it, expect } from "vitest";
import { toParkEvents, landFor, formatParkTime } from "./shows";

// Trimmed from a real Islands of Adventure (IOA) /live response (Dec 11, 2026).
// Field names (liveData, entityType, showtimes, startTime, endTime) match the ThemeParks.wiki API.
const islandsOfAdventureLiveData = {
  liveData: [
    { id: "grinch", name: "The Grinchmas™ Who-liday Spectacular", entityType: "SHOW", status: "OPERATING",
      showtimes: [
        { type: "Performance Time", startTime: "2026-12-11T16:30:00-05:00", endTime: "2026-12-11T16:30:00-05:00" },
        { type: "Performance Time", startTime: "2026-12-11T17:30:00-05:00", endTime: "2026-12-11T17:30:00-05:00" },
        { type: "Performance Time", startTime: "2026-12-11T18:30:00-05:00", endTime: "2026-12-11T18:30:00-05:00" },
      ] },
    { id: "raptor", name: "Raptor Encounter", entityType: "SHOW", status: "OPERATING",
      showtimes: [{ type: "Performance Time", startTime: "2026-12-11T16:20:00-05:00" }] },
    { id: "castle", name: "The Magic of Christmas at Hogwarts™ Castle", entityType: "SHOW", status: "OPERATING" },
    { id: "velocicoaster", name: "Jurassic World VelociCoaster", entityType: "ATTRACTION", status: "OPERATING" },
  ],
};

describe("toParkEvents", () => {
  const now = new Date("2026-12-11T16:28:00-05:00"); // 4:28 PM park time
  const events = toParkEvents("IOA", islandsOfAdventureLiveData, now);

  it("keeps only shows", () => {
    expect(events.map((event) => event.id)).not.toContain("velocicoaster");
  });

  it("sorts soonest first, no-time shows last", () => {
    // Raptor's only time has passed, so it sorts with the no-time shows, alphabetically
    expect(events.map((event) => event.id)).toEqual(["grinch", "raptor", "castle"]);
  });

  it("drops past times beyond the grace window", () => {
    // Raptor at 4:20 PM is 8 minutes ago (more than the 5-minute grace window) -> no upcoming times
    expect(events.find((event) => event.id === "raptor")?.times).toEqual([]);
  });

  it("computes minutes until next show", () => {
    const grinch = events[0];
    expect(grinch.times[0].minutesFromNow).toBe(2);
    expect(grinch.goodBreak).toBe(true);
    expect(grinch.durationMinutes).toBe(30);
    expect(grinch.land).toBe("Seuss Landing");
  });
});

describe("helpers", () => {
  it("maps lands by name", () => {
    expect(landFor("Frog Choir")).toBe("Hogsmeade");
    expect(landFor("Some New Show")).toBeNull();
  });

  it("formats in park time", () => {
    // 21:30 UTC is 4:30 PM Eastern Time in December
    expect(formatParkTime("2026-12-11T21:30:00Z")).toBe("4:30 PM");
  });
});
