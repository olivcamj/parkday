import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ParkCode } from "@/lib/shows";
import { QUEUE_TIMES_PARK_IDS, type QueueTimesResponse } from "@/lib/waits";

// These tests replace the global fetch with a fake one, so they never call the real Queue-Times API.

// cacheLife only works inside a running Next.js server, so the tests swap it for a fake that records the lifetime asked for.
const { cacheLifeMock } = vi.hoisted(() => ({ cacheLifeMock: vi.fn() }));
vi.mock("next/cache", () => ({ cacheLife: cacheLifeMock }));

const { GET } = await import("./route");

const PRETEND_NOW = new Date("2026-12-18T19:00:00-05:00");

// One ride per park, in the Queue-Times shape.
const QUEUE_TIMES_BY_PARK: Record<ParkCode, QueueTimesResponse> = {
  IOA: {
    lands: [{
      name: "Jurassic Park",
      rides: [{ id: 8721, name: "Jurassic World VelociCoaster", is_open: true, wait_time: 45, last_updated: "2026-12-19T00:00:00.000Z" }],
    }],
    rides: [],
  },
  USF: {
    lands: [{
      name: "World Expo",
      rides: [{ id: 6005, name: "The Simpsons Ride™", is_open: true, wait_time: 10, last_updated: "2026-12-19T00:00:00.000Z" }],
    }],
    rides: [],
  },
};

// Which park a Queue-Times URL is for, e.g. ".../parks/64/queue_times.json" -> "IOA".
function parkForUrl(url: string): ParkCode {
  const entry = Object.entries(QUEUE_TIMES_PARK_IDS).find(([, parkId]) => url.includes(`/parks/${parkId}/`));

  if (!entry) throw new Error(`Test fetched an unexpected URL: ${url}`);

  return entry[0] as ParkCode;
}

// A fake fetch that answers each park with its test data, or an HTTP error for parks listed in failingParks.
function fakeFetch(failingParks: ParkCode[] = []) {
  return vi.fn<(url: string) => Promise<Response>>(async (url) => {
    const park = parkForUrl(url);

    if (failingParks.includes(park)) {
      return new Response("Server error", { status: 503 });
    }

    return Response.json(QUEUE_TIMES_BY_PARK[park]);
  });
}

async function callRoute(query = "") {
  const response = await GET(new Request(`http://localhost/api/waits${query}`));
  const body = await response.json();

  return { status: response.status, body };
}

function fetchedParks(fetchMock: ReturnType<typeof fakeFetch>): ParkCode[] {
  return fetchMock.mock.calls.map(([url]) => parkForUrl(url));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(PRETEND_NOW);
  cacheLifeMock.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("GET /api/waits: choosing parks", () => {
  it("fetches only Islands of Adventure for ?park=IOA", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    const { status, body } = await callRoute("?park=IOA");

    expect(status).toBe(200);
    expect(fetchedParks(fetchMock)).toEqual(["IOA"]);
    expect(body.rides.map((ride: { id: string }) => ride.id)).toEqual(["velocicoaster"]);
  });

  it("accepts a lowercase park code", async () => {
    const fetchMock = fakeFetch();
    vi.stubGlobal("fetch", fetchMock);

    await callRoute("?park=usf");

    expect(fetchedParks(fetchMock)).toEqual(["USF"]);
  });

  it("fetches both parks when no park, ?park=all or an unknown park is given", async () => {
    for (const query of ["", "?park=all", "?park=disney"]) {
      const fetchMock = fakeFetch();
      vi.stubGlobal("fetch", fetchMock);

      const { body } = await callRoute(query);

      expect(fetchedParks(fetchMock)).toEqual(["IOA", "USF"]);
      expect(body.rides).toHaveLength(2);
    }
  });
});

describe("GET /api/waits: response", () => {
  it("returns our ride info with the live wait, the source credit and the fetch time", async () => {
    vi.stubGlobal("fetch", fakeFetch());

    const { body } = await callRoute("?park=IOA");

    expect(body.source).toBe("Queue-Times.com");
    expect(body.sourceUrl).toBe("https://queue-times.com");
    expect(body.fetchedAt).toBe(PRETEND_NOW.toISOString());
    expect(body.errors).toEqual([]);
    expect(body.rides[0]).toMatchObject({
      id: "velocicoaster",
      name: "Jurassic World VelociCoaster",
      park: "IOA",
      land: "Jurassic Park",
      isOpen: true,
      waitMinutes: 45,
    });
  });

  it("caches a good Queue-Times response for 2 minutes", async () => {
    vi.stubGlobal("fetch", fakeFetch());

    await callRoute("?park=IOA");

    expect(cacheLifeMock).toHaveBeenCalledWith({ stale: 60, revalidate: 120, expire: 600 });
  });
});

describe("GET /api/waits: errors", () => {
  it("still returns 200 with the other park's waits when one park fails", async () => {
    vi.stubGlobal("fetch", fakeFetch(["USF"]));

    const { status, body } = await callRoute();

    expect(status).toBe(200);
    expect(body.rides.map((ride: { id: string }) => ride.id)).toEqual(["velocicoaster"]);
    expect(body.errors).toEqual(["Queue-Times USF: HTTP 503"]);
  });

  it("returns 502 with no waits when every park fails", async () => {
    vi.stubGlobal("fetch", fakeFetch(["IOA", "USF"]));

    const { status, body } = await callRoute();

    expect(status).toBe(502);
    expect(body.rides).toEqual([]);
    expect(body.errors).toHaveLength(2);
    expect(body.source).toBeUndefined();
  });

  it("handles a network failure (fetch throws) the same as an HTTP error", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("network down");
    }));

    const { status, body } = await callRoute("?park=IOA");

    expect(status).toBe(502);
    expect(body.errors).toEqual(["Queue-Times IOA: network down"]);
  });

  it("only caches a failure for a few seconds, so the next request tries again", async () => {
    vi.stubGlobal("fetch", fakeFetch(["IOA"]));

    await callRoute("?park=IOA");

    expect(cacheLifeMock).toHaveBeenCalledWith("seconds");
    expect(cacheLifeMock).not.toHaveBeenCalledWith(expect.objectContaining({ revalidate: 120 }));
  });
});
