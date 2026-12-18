import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { THEME_PARKS_WIKI_IDS, type ParkCode } from "@/lib/shows";

// These tests replace the global fetch with a fake one, so they never call the real ThemeParks.wiki API.

// Pretend it's 4:28 PM park time, so show times below are "upcoming".
const PRETEND_NOW = new Date("2026-12-11T16:28:00-05:00");

// One show per park, in the ThemeParks.wiki /live response shape.
const LIVE_DATA_BY_PARK: Record<ParkCode, unknown> = {
  IOA: {
    liveData: [
      {
        id: "grinch",
        name: "The Grinchmas™ Who-liday Spectacular",
        entityType: "SHOW",
        status: "OPERATING",
        showtimes: [{ startTime: "2026-12-11T16:30:00-05:00" }],
      },
    ],
  },
  USF: {
    liveData: [
      {
        id: "parade",
        name: "Universal's Holiday Parade",
        entityType: "SHOW",
        status: "OPERATING",
        showtimes: [{ startTime: "2026-12-11T18:00:00-05:00" }],
      },
    ],
  },
};

// Which park a ThemeParks.wiki URL is for, e.g. ".../entity/267615cc-.../live" -> "IOA".
function parkForUrl(url: string): ParkCode {
  const entry = Object.entries(THEME_PARKS_WIKI_IDS).find(([, parkId]) => url.includes(parkId));

  if (!entry) throw new Error(`Test fetched an unexpected URL: ${url}`);

  return entry[0] as ParkCode;
}

// fetch options, plus the "next" caching option that Next.js adds.
type NextFetchOptions = RequestInit & { next?: { revalidate?: number } };

// A fake fetch that answers each park with its test data, or an HTTP error for parks listed in failingParks.
function fakeFetch(failingParks: ParkCode[] = []) {
  return vi.fn<(url: string, options?: NextFetchOptions) => Promise<Response>>(async (url) => {
    const park = parkForUrl(url);

    if (failingParks.includes(park)) {
      return new Response("Server error", { status: 500 });
    }

    return Response.json(LIVE_DATA_BY_PARK[park]);
  });
}

// Call the route the way Next.js would, e.g. callRoute("?park=IOA").
async function callRoute(query = "") {
  const response = await GET(new Request(`http://localhost/api/shows${query}`));
  const body = await response.json();

  return { status: response.status, body };
}

// Which parks the fake fetch was called for, in order.
function fetchedParks(fetchMock: ReturnType<typeof fakeFetch>): ParkCode[] {
  return fetchMock.mock.calls.map(([url]) => parkForUrl(url));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(PRETEND_NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("GET /api/shows: choosing parks", () => {
  it("fetches only Islands of Adventure for ?park=IOA", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    const { status, body } = await callRoute("?park=IOA");

    expect(status).toBe(200);
    expect(fetchedParks(fetchMock)).toEqual(["IOA"]);
    expect(body.events.map((event: { id: string }) => event.id)).toEqual(["grinch"]);
  });

  it("accepts a lowercase park code", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    await callRoute("?park=usf");

    expect(fetchedParks(fetchMock)).toEqual(["USF"]);
  });

  it("fetches both parks when no park is given", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    const { body } = await callRoute();

    expect(fetchedParks(fetchMock)).toEqual(["IOA", "USF"]);
    expect(body.events).toHaveLength(2);
  });

  it("fetches both parks for ?park=all or an unknown park", async () => {
    for (const query of ["?park=all", "?park=disney"]) {
      const fetchMock = fakeFetch();
      vi.stubGlobal("fetch", fetchMock);

      await callRoute(query);

      expect(fetchedParks(fetchMock)).toEqual(["IOA", "USF"]);
    }
  });
});

describe("GET /api/shows: response", () => {
  it("returns the shows, the source credit, the fetch time and no errors", async () => {
    vi.stubGlobal("fetch", fakeFetch());

    const { body } = await callRoute("?park=IOA");
    const grinch = body.events[0];

    expect(body.source).toBe("ThemeParks.wiki");
    expect(body.fetchedAt).toBe(PRETEND_NOW.toISOString());
    expect(body.errors).toEqual([]);

    expect(grinch.park).toBe("IOA");
    expect(grinch.land).toBe("Seuss Landing");
    expect(grinch.times[0].minutesFromNow).toBe(2);
  });

  it("asks Next.js to cache each park's data for 5 minutes", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    await callRoute("?park=IOA");

    const fetchOptions = fetchMock.mock.calls[0][1];

    expect(fetchOptions?.next?.revalidate).toBe(300);
  });
});

describe("GET /api/shows: errors", () => {
  it("still returns 200 with the other park's shows when one park fails", async () => {
    vi.stubGlobal("fetch", fakeFetch(["USF"]));

    const { status, body } = await callRoute();

    expect(status).toBe(200);
    expect(body.events.map((event: { id: string }) => event.id)).toEqual(["grinch"]);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toContain("USF");
    expect(body.errors[0]).toContain("HTTP 500");
  });

  it("returns 502 with no shows when every park fails", async () => {
    vi.stubGlobal("fetch", fakeFetch(["IOA", "USF"]));

    const { status, body } = await callRoute();

    expect(status).toBe(502);
    expect(body.events).toEqual([]);
    expect(body.errors).toHaveLength(2);
    expect(body.source).toBeUndefined();
  });

  it("handles a network failure (fetch throws) the same as an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("network down");
    }));

    const { status, body } = await callRoute("?park=IOA");

    expect(status).toBe(502);
    expect(body.errors).toEqual(["IOA: network down"]);
  });

  it("returns 200 with an empty list when the parks work but have no shows", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ liveData: [] })));

    const { status, body } = await callRoute();

    expect(status).toBe(200);
    expect(body.events).toEqual([]);
    expect(body.errors).toEqual([]);
  });
});
