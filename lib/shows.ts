// Turns ThemeParks.wiki live data into ParkEvent[] for the app.
// Pure: no fetch, no React. Data credit required in UI: "Powered by ThemeParks.wiki".

// Short park codes, the same ones scripts/log-waits.mjs saves:
//   USF = Universal Studios Florida
//   IOA = Universal's Islands of Adventure
export type ParkCode = "USF" | "IOA";

// Park code -> ThemeParks.wiki park id
export const THEME_PARKS_WIKI_IDS: Record<ParkCode, string> = {
  USF: "eb3f4560-2383-4a36-9152-6b3e5ed6bc57",
  IOA: "267615cc-8943-4c2a-ae2c-5da728ca591f",
};

const MILLISECONDS_PER_MINUTE = 60_000;

// --- ThemeParks.wiki shapes (only the fields we use) ---
// Field names inside these types must match the ThemeParks.wiki API exactly; don't rename them.
// Times are ISO 8601 text, e.g. "2026-12-12T16:30:00-05:00".
export interface ThemeParksShowtime {
  type?: string;
  startTime: string;
  endTime?: string | null;
}

export interface ThemeParksLiveEntry {
  id: string;
  name: string;
  entityType: "ATTRACTION" | "SHOW" | string;
  status?: "OPERATING" | "DOWN" | "CLOSED" | "REFURBISHMENT" | string;
  showtimes?: ThemeParksShowtime[];
  lastUpdated?: string;
}

export interface ThemeParksLiveResponse {
  liveData?: ThemeParksLiveEntry[];
}

// --- Our shape ---
export interface ShowTime {
  start: string;
  minutesFromNow: number;
}

export interface ParkEvent {
  id: string;                  // ThemeParks.wiki entity id
  name: string;
  park: ParkCode;
  land: string | null;         // matches names in universal-rides.json "lands"; null = unknown (no nearby tag)
  status: string;
  goodBreak: boolean;          // sit-down / watch-from-a-spot shows the break rule can suggest
  durationMinutes: number | null;
  times: ShowTime[];           // upcoming only, sorted
  allTimesToday: string[];     // every listed start time today (ISO 8601), for the schedule view
}

// Show name -> land. ThemeParks.wiki doesn't give lands, so we match on the name. Unknown -> null.
const LAND_RULES: [RegExp, string][] = [
  [/grinch|who-ville|seuss|stories you.ll hear|cat in the hat/i, "Seuss Landing"],
  [/hogwarts|frog choir|triwizard|ollivanders.*hogsmeade/i, "Hogsmeade"],
  [/raptor/i, "Jurassic Park"],
  [/spider-man|marvel/i, "Marvel Super Hero Island"],
  [/comic book/i, "Toon Lagoon"],
  [/celestina|beedle|knight bus|ollivanders.*diagon|gringotts/i, "Diagon Alley"],
  [/minion/i, "Minion Land"],
  [/trolls|po'?s|kung fu|shrek/i, "DreamWorks Land"],
];

// Shows worth sitting down for, with a known rough length in minutes (null = unknown).
const BREAK_SHOWS: [RegExp, number | null][] = [
  [/grinchmas.*spectacular/i, 30],
  [/holiday parade/i, null],
  [/christmas at hogwarts/i, null],
  [/stories you.ll hear/i, null],
  [/beedle the bard/i, null],
  [/celestina/i, null],
];

export function landFor(name: string): string | null {
  return LAND_RULES.find(([pattern]) => pattern.test(name))?.[1] ?? null;
}

/**
 * @param now          current time (pass it in so tests are deterministic)
 * @param graceMinutes keep a show that started up to this many minutes ago (you can still catch the end)
 */
export function toParkEvents(
  park: ParkCode,
  body: ThemeParksLiveResponse,
  now: Date,
  graceMinutes = 5,
): ParkEvent[] {
  const nowTimestamp = now.getTime();
  const events: ParkEvent[] = [];

  for (const entry of body.liveData ?? []) {
    if (entry.entityType !== "SHOW") continue;

    // Unique, valid start times, earliest first.
    const uniqueStartTimes = [...new Set((entry.showtimes ?? []).map((showtime) => showtime.startTime).filter(Boolean))];
    
    const starts = uniqueStartTimes
      .map((startTime) => ({ startTime, timestamp: Date.parse(startTime) }))
      .filter((start) => Number.isFinite(start.timestamp))
      .sort((first, second) => first.timestamp - second.timestamp);

    const upcoming = starts
      .filter((start) => start.timestamp >= nowTimestamp - graceMinutes * MILLISECONDS_PER_MINUTE)
      .map((start) => ({
        start: start.startTime,
        minutesFromNow: Math.round((start.timestamp - nowTimestamp) / MILLISECONDS_PER_MINUTE),
      }));

    const breakShow = BREAK_SHOWS.find(([pattern]) => pattern.test(entry.name));

    events.push({
      id: entry.id,
      name: entry.name,
      park,
      land: landFor(entry.name),
      status: entry.status ?? "UNKNOWN",
      goodBreak: Boolean(breakShow),
      durationMinutes: breakShow?.[1] ?? null,
      times: upcoming,
      allTimesToday: starts.map((start) => start.startTime),
    });
  }

  // Shows with a next time first (soonest first), then ones with no listed times, alphabetically.
  return events.sort((first, second) => {
    const firstMinutesAway = first.times[0]?.minutesFromNow ?? Infinity;
    const secondMinutesAway = second.times[0]?.minutesFromNow ?? Infinity;
    
    return firstMinutesAway - secondMinutesAway || first.name.localeCompare(second.name);
  });
}

export interface UpcomingShow {
  event: ParkEvent;
  nextStart: string;      // ISO 8601 start time of the next showing
  minutesUntil: number;   // negative = started a few minutes ago (within the grace window)
}

// The calendar day in park time, e.g. "2026-12-19", so "today" never means UTC's today.
function parkDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Today's next showings, soonest first: one entry per show, using its next start time from `now`.
 * Worked out from the start times (not the saved minutesFromNow), so an older offline copy still gives the right minutes.
 * Shows from another day (a copy saved yesterday) are left out.
 */
export function upcomingShowsToday(
  events: ParkEvent[],
  now: Date,
  limit = 3,
  graceMinutes = 5,
): UpcomingShow[] {
  const today = parkDay(now);
  const nowTimestamp = now.getTime();
  const upcomingShows: UpcomingShow[] = [];

  for (const event of events) {
    const nextStart = event.allTimesToday.find((startTime) => {
      const startDate = new Date(startTime);

      return parkDay(startDate) === today && startDate.getTime() >= nowTimestamp - graceMinutes * MILLISECONDS_PER_MINUTE;
    });

    if (!nextStart) continue;

    upcomingShows.push({
      event,
      nextStart,
      minutesUntil: Math.round((Date.parse(nextStart) - nowTimestamp) / MILLISECONDS_PER_MINUTE),
    });
  }

  return upcomingShows
    .sort((first, second) => first.minutesUntil - second.minutesUntil || first.event.name.localeCompare(second.event.name))
    .slice(0, limit);
}

/** "4:30 PM" in park time, whatever the phone's time zone. */
export function formatParkTime(isoTime: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoTime));
}
