// GET /api/waits?park=IOA|USF|all
// Live ride wait times from Queue-Times.com, matched to our rides in universal-rides.json.
// UI must show "Powered by Queue-Times.com" with a link (their terms for free use).

import { cacheLife } from "next/cache";
import { NextResponse } from "next/server";
import baselineData from "@/data/baseline.json";
import rideData from "@/data/snapshots/universal-rides.json";
import type { ParkCode } from "@/lib/shows";
import {
  QUEUE_TIMES_PARK_IDS,
  landsByParkFromGraph,
  parkHour,
  toRideWaits,
  type HourlyBaseline,
  type QueueTimesResponse,
  type RideInfo,
  type RideWait,
} from "@/lib/waits";

const QUEUE_TIMES_PARKS_URL = "https://queue-times.com/parks";

// The JSON file's types are looser than ours (park is any string), so tell TypeScript its real shape.
const RIDES = rideData.rides as unknown as RideInfo[];
const LANDS_BY_PARK = landsByParkFromGraph(
  rideData.lands as unknown as Record<ParkCode, { edges: [string, string, number][] }>,
);

// Typical waits by park hour, rebuilt nightly by the "Build wait baseline" GitHub Action. Empty until there's logged data.
const HOURLY_BASELINE = baselineData.baseline as HourlyBaseline;

type QueueTimesResult =
  | { ok: true; body: QueueTimesResponse }
  | { ok: false; message: string };

// Fetch one park's raw Queue-Times data, cached on the server.
// Only the raw data is cached; matching and sorting happen per request in toRideWaits.
// Failures are returned instead of thrown: Next.js hides thrown error messages from cached functions in production.
async function fetchQueueTimes(park: ParkCode): Promise<QueueTimesResult> {
  "use cache";

  try {
    const response = await fetch(`${QUEUE_TIMES_PARKS_URL}/${QUEUE_TIMES_PARK_IDS[park]}/queue_times.json`, {
      headers: { Accept: "application/json", "User-Agent": "parkday-personal-app" },
    });

    if (!response.ok) {
      cacheLife("seconds"); // don't hold on to a failure; try again on the next request
      return { ok: false, message: `Queue-Times ${park}: HTTP ${response.status}` };
    }

    const body: QueueTimesResponse = await response.json();

    // Queue-Times refreshes about every 5 minutes, so refreshing ours every 2 keeps waits close
    // without calling them on every request.
    cacheLife({ stale: 60, revalidate: 2 * 60, expire: 10 * 60 });

    return { ok: true, body };
  } catch (error) {
    cacheLife("seconds");
    return { ok: false, message: `Queue-Times ${park}: ${(error as Error).message}` };
  }
}

export async function GET(request: Request) {
  // 1. Work out which park(s) were asked for. Anything other than USF or IOA means both.
  const searchParams = new URL(request.url).searchParams;
  const requestedPark = searchParams.get("park")?.toUpperCase() ?? "ALL";

  let parks: ParkCode[];

  if (requestedPark === "USF" || requestedPark === "IOA") {
    parks = [requestedPark];
  } else {
    parks = ["IOA", "USF"];
  }

  // 2. Fetch every park at the same time.
  const results = await Promise.all(parks.map(fetchQueueTimes));

  // 3. Match each park's data to our rides, and collect error messages from parks that failed.
  const rides: RideWait[] = [];
  const errors: string[] = [];
  const usualWaits = { hourlyBaseline: HOURLY_BASELINE, parkHour: parkHour(new Date()) };

  for (const [index, result] of results.entries()) {
    if (result.ok) {
      rides.push(...toRideWaits(parks[index], result.body, RIDES, LANDS_BY_PARK, usualWaits));
    } else {
      errors.push(result.message);
    }
  }

  const fetchedAt = new Date().toISOString();

  // 4. Every park failed: reply 502 so the client keeps showing its last good copy.
  if (rides.length === 0 && errors.length > 0) {
    return NextResponse.json(
      { fetchedAt, rides: [], errors },
      { status: 502 },
    );
  }

  // 5. At least one park worked: send the waits, plus any errors from a park that failed.
  return NextResponse.json({
    fetchedAt,
    source: "Queue-Times.com",
    sourceUrl: "https://queue-times.com",
    rides,
    errors,
  });
}
