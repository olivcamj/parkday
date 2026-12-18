// GET /api/shows?park=IOA|USF|all
// Today's show/event times from ThemeParks.wiki, normalized to ParkEvent[].
// UI must show "Powered by ThemeParks.wiki" (free-tier terms).

import { NextResponse } from "next/server";
import {
  THEME_PARKS_WIKI_IDS,
  toParkEvents,
  type ParkEvent,
  type ParkCode,
} from "@/lib/shows";

const THEME_PARKS_WIKI_ENTITY_URL = "https://api.themeparks.wiki/v1/entity";

// Show schedules barely change during the day; a 5-minute cache keeps us far under the free limit.
const CACHE_SECONDS = 5 * 60;

// Fetch one park's live data from ThemeParks.wiki and turn it into our ParkEvent list.
async function fetchParkEvents(park: ParkCode): Promise<ParkEvent[]> {
  const parkId = THEME_PARKS_WIKI_IDS[park];
  const url = `${THEME_PARKS_WIKI_ENTITY_URL}/${parkId}/live`;

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: CACHE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`ThemeParks.wiki ${park}: HTTP ${response.status}`);
  }

  const body = await response.json();

  return toParkEvents(park, body, new Date());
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

  // 2. Fetch every park at the same time. allSettled waits for all of them,
  //    so one park failing doesn't throw away the other park's shows.
  const results = await Promise.allSettled(parks.map(fetchParkEvents));

  // 3. Split the results into shows (successes) and error messages (failures).
  const events: ParkEvent[] = [];
  const errors: string[] = [];

  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") {
      events.push(...result.value);
    } else {
      const park = parks[index];
      const message = (result.reason as Error).message;

      errors.push(`${park}: ${message}`);
    }
  }

  const fetchedAt = new Date().toISOString();

  // 4. Every park failed: reply 502 so the client keeps showing its last good copy (from localStorage).
  if (events.length === 0 && errors.length > 0) {
    return NextResponse.json(
      { fetchedAt, events: [], errors },
      { status: 502 },
    );
  }

  // 5. At least one park worked: send the shows, plus any errors from a park that failed.
  return NextResponse.json({
    fetchedAt,
    source: "ThemeParks.wiki",
    events,
    errors,
  });
}
