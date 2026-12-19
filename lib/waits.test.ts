import { describe, expect, it } from "vitest";
import rideData from "@/data/snapshots/universal-rides.json";
import {
  averageWaitFor,
  landInPark,
  parkHour,
  usualWaitFor,
  landsByParkFromGraph,
  queueTimesIdFor,
  toRideWaits,
  type LandsByPark,
  type QueueTimesResponse,
  type RideInfo,
} from "./waits";

const RIDES = rideData.rides as unknown as RideInfo[];

const LANDS_BY_PARK: LandsByPark = {
  IOA: ["Seuss Landing", "Hogsmeade", "Jurassic Park"],
  USF: ["Diagon Alley", "New York"],
};

// Trimmed from a real Islands of Adventure (IOA) Queue-Times response (Dec 18, 2026).
// Field names (is_open, wait_time, last_updated) match the Queue-Times API.
const islandsOfAdventureQueueTimes: QueueTimesResponse = {
  lands: [
    {
      name: "Jurassic Park",
      rides: [
        { id: 8721, name: "Jurassic World VelociCoaster", is_open: true, wait_time: 45, last_updated: "2026-12-19T00:06:27.000Z" },
        { id: 5994, name: "Jurassic Park River Adventure", is_open: false, wait_time: 0, last_updated: "2026-12-19T00:06:27.000Z" },
      ],
    },
    {
      name: "The Wizarding World of Harry Potter - Hogsmeade",
      rides: [
        { id: 6682, name: "Hagrid's Magical Creatures Motorbike Adventure™", is_open: true, wait_time: 90, last_updated: "2026-12-19T00:06:27.000Z" },
        { id: 16652, name: "Hagrid's Magical Creatures Motorbike Adventure™ Single Rider", is_open: true, wait_time: 0, last_updated: "2026-12-19T00:06:27.000Z" },
        { id: 6015, name: "Hogwarts Express™ - Hogsmeade™ Station", is_open: true, wait_time: 20, last_updated: "2026-12-19T00:06:27.000Z" },
      ],
    },
  ],
  // Queue-Times puts some rides outside any land.
  rides: [
    { id: 5986, name: "Caro-Seuss-el™", is_open: false, wait_time: 0, last_updated: "2026-12-19T00:06:27.000Z" },
  ],
};

const testRides: RideInfo[] = [
  { id: "velocicoaster", name: "Jurassic World VelociCoaster", park: "IOA", land: "Jurassic Park", queueTimesRideId: 8721 },
  { id: "jp-river", name: "Jurassic Park River Adventure", park: "IOA", land: "Jurassic Park", queueTimesRideId: 5994 },
  { id: "hagrid", name: "Hagrid's Magical Creatures Motorbike Adventure", park: "IOA", land: "Hogsmeade", queueTimesRideId: 6682 },
  { id: "hogwarts-express", name: "Hogwarts Express (both stations)", park: "BOTH", land: "Diagon Alley / Hogsmeade", queueTimesRideId: { IOA: 6015, USF: 6016 } },
  { id: "caro-seuss-el", name: "Caro-Seuss-el", park: "IOA", land: "Seuss Landing", queueTimesRideId: 5986 },
  { id: "kong", name: "Skull Island: Reign of Kong", park: "IOA", land: "Skull Island", queueTimesRideId: 6017 }, // missing from the response
  { id: "mummy", name: "Revenge of the Mummy", park: "USF", land: "New York", queueTimesRideId: 6000 },           // other park
];

describe("toRideWaits", () => {
  const rideWaits = toRideWaits("IOA", islandsOfAdventureQueueTimes, testRides, LANDS_BY_PARK);
  const findWait = (rideId: string) => rideWaits.find((rideWait) => rideWait.id === rideId);

  it("returns only our rides in this park that Queue-Times reported", () => {
    expect(rideWaits.map((rideWait) => rideWait.id).sort()).toEqual(
      ["caro-seuss-el", "hagrid", "hogwarts-express", "jp-river", "velocicoaster"],
    );
  });

  it("skips Queue-Times extras like single rider lines", () => {
    expect(rideWaits).toHaveLength(5);
  });

  it("leaves out a ride Queue-Times didn't report, instead of calling it closed", () => {
    expect(findWait("kong")).toBeUndefined();
  });

  it("uses our ride names and lands, not Queue-Times' names", () => {
    expect(findWait("hagrid")).toMatchObject({
      name: "Hagrid's Magical Creatures Motorbike Adventure",
      land: "Hogsmeade",
      park: "IOA",
    });
  });

  it("gives the wait for open rides and null for closed ones", () => {
    expect(findWait("velocicoaster")).toMatchObject({ isOpen: true, waitMinutes: 45 });
    expect(findWait("jp-river")).toMatchObject({ isOpen: false, waitMinutes: null });
  });

  it("finds rides Queue-Times lists outside any land", () => {
    expect(findWait("caro-seuss-el")).toMatchObject({ isOpen: false, land: "Seuss Landing" });
  });

  it("uses the Hogsmeade station's own wait and land for Hogwarts Express in IOA", () => {
    expect(findWait("hogwarts-express")).toMatchObject({ waitMinutes: 20, land: "Hogsmeade" });
  });

  it("sorts open rides by shortest wait, then closed rides alphabetically", () => {
    expect(rideWaits.map((rideWait) => rideWait.id)).toEqual(
      ["hogwarts-express", "velocicoaster", "hagrid", "caro-seuss-el", "jp-river"],
    );
  });

  it("handles an empty response", () => {
    expect(toRideWaits("IOA", {}, testRides, LANDS_BY_PARK)).toEqual([]);
  });
});

describe("helpers", () => {
  const hogwartsExpress = testRides[3];

  it("picks the right Queue-Times id for each park", () => {
    expect(queueTimesIdFor(hogwartsExpress, "IOA")).toBe(6015);
    expect(queueTimesIdFor(hogwartsExpress, "USF")).toBe(6016);
    expect(queueTimesIdFor(testRides[0], "IOA")).toBe(8721);
    expect(queueTimesIdFor(testRides[0], "USF")).toBeNull(); // VelociCoaster isn't in Universal Studios
  });

  it("picks the land in this park for a ride in both parks", () => {
    expect(landInPark(hogwartsExpress, "IOA", LANDS_BY_PARK)).toBe("Hogsmeade");
    expect(landInPark(hogwartsExpress, "USF", LANDS_BY_PARK)).toBe("Diagon Alley");
  });

  it("reads each park's lands from the walking graph", () => {
    const landsByPark = landsByParkFromGraph(
      rideData.lands as unknown as Parameters<typeof landsByParkFromGraph>[0],
    );

    expect(landsByPark.IOA).toContain("Hogsmeade");
    expect(landsByPark.USF).toContain("Diagon Alley");
    expect(landsByPark.IOA).not.toContain("Diagon Alley");
  });
});

describe("universal-rides.json", () => {
  it("gives every ride a Queue-Times id", () => {
    const ridesWithoutId = RIDES.filter((ride) => ride.queueTimesRideId === null).map((ride) => ride.id);

    expect(ridesWithoutId).toEqual([]);
  });

  it("gives a ride in both parks an id for each park", () => {
    for (const ride of RIDES.filter((ride) => ride.park === "BOTH")) {
      expect(queueTimesIdFor(ride, "IOA")).not.toBeNull();
      expect(queueTimesIdFor(ride, "USF")).not.toBeNull();
    }
  });

  it("never uses the same Queue-Times id for two rides", () => {
    const allIds = RIDES.flatMap((ride) => [queueTimesIdFor(ride, "IOA"), queueTimesIdFor(ride, "USF")])
      .filter((queueTimesId) => queueTimesId !== null);

    expect(new Set(allIds).size).toBe(allIds.length);
  });
});

describe("usual waits", () => {
  const velocicoaster: RideInfo = {
    id: "velocicoaster", name: "Jurassic World VelociCoaster", park: "IOA", land: "Jurassic Park",
    queueTimesRideId: 8721, averageWaitMinutes: 56,
  };
  const hogwartsExpress: RideInfo = {
    id: "hogwarts-express", name: "Hogwarts Express (both stations)", park: "BOTH", land: "Diagon Alley / Hogsmeade",
    queueTimesRideId: { IOA: 6015, USF: 6016 }, averageWaitMinutes: { IOA: 22, USF: 32 },
  };

  it("uses the all-time average when there's no logged data", () => {
    expect(usualWaitFor(velocicoaster, "IOA", {}, 14)).toBe(56);
  });

  it("uses each park's own average for a ride in both parks", () => {
    expect(usualWaitFor(hogwartsExpress, "IOA", {}, 14)).toBe(22);
    expect(usualWaitFor(hogwartsExpress, "USF", {}, 14)).toBe(32);
  });

  it("prefers the logged typical wait for this hour", () => {
    const hourlyBaseline = { "8721": { "14": 70, "20": 25 } };

    expect(usualWaitFor(velocicoaster, "IOA", hourlyBaseline, 14)).toBe(70);
    expect(usualWaitFor(velocicoaster, "IOA", hourlyBaseline, 20)).toBe(25);
    expect(usualWaitFor(velocicoaster, "IOA", hourlyBaseline, 9)).toBe(56); // no logged data for 9am
  });

  it("returns null when there's no data at all", () => {
    expect(usualWaitFor({ ...velocicoaster, averageWaitMinutes: null }, "IOA", {}, 14)).toBeNull();
  });

  it("adds the usual wait to each ride", () => {
    const rideWaits = toRideWaits("IOA", islandsOfAdventureQueueTimes, [velocicoaster], LANDS_BY_PARK, {
      hourlyBaseline: { "8721": { "19": 40 } },
      parkHour: 19,
    });

    expect(rideWaits[0]).toMatchObject({ waitMinutes: 45, usualMinutes: 40 });
  });

  it("reads the hour in park time, whatever the computer's time zone", () => {
    expect(parkHour(new Date("2026-12-19T00:30:00Z"))).toBe(19); // 7:30 PM Eastern
    expect(parkHour(new Date("2026-07-04T16:00:00Z"))).toBe(12); // noon Eastern in summer
  });
});

describe("universal-rides.json averages", () => {
  it("gives every ride an average wait in each of its parks", () => {
    for (const ride of RIDES) {
      const parks: ("IOA" | "USF")[] = ride.park === "BOTH" ? ["IOA", "USF"] : [ride.park];

      for (const park of parks) {
        expect(averageWaitFor(ride, park), `${ride.id} in ${park}`).toBeGreaterThan(0);
      }
    }
  });
});
