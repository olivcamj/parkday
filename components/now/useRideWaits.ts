"use client";

import type { ParkCode } from "@/lib/shows";
import type { RideWait } from "@/lib/waits";
import { readSavedFeed, useParkFeed, type ParkFeedSettings, type SavedFeed } from "./useParkFeed";

const WAITS_FEED: ParkFeedSettings = {
  endpoint: "/api/waits",
  listKey: "rides",
  storageKeyPrefix: "parkday-waits",
  // Queue-Times updates about every 5 minutes and /api/waits caches for 2, so checking every 2 is plenty.
  refreshEveryMilliseconds: 2 * 60 * 1000,
};

export interface RideWaitsResult {
  rides: RideWait[] | null;    // null until there's a saved copy or a first answer
  fetchedAt: string | null;
  isLoading: boolean;
  errorMessage: string | null; // the last request failed (rides may still be an older saved copy)
}

/** The last saved waits for a park, without fetching. Other screens use it too (e.g. locker free-time guesses). */
export function readSavedCopy(park: ParkCode): { rides: RideWait[]; fetchedAt: string } | null {
  const savedFeed: SavedFeed<RideWait> | null = readSavedFeed<RideWait>(WAITS_FEED.storageKeyPrefix, park);

  return savedFeed ? { rides: savedFeed.items, fetchedAt: savedFeed.fetchedAt } : null;
}

/** Live wait times for one park from /api/waits, with an offline copy. Pass null to wait. */
export function useRideWaits(park: ParkCode | null): RideWaitsResult {
  const { items, ...rest } = useParkFeed<RideWait>(WAITS_FEED, park);

  return { rides: items, ...rest };
}
