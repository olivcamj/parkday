"use client";

import { useEffect, useState } from "react";
import type { ParkCode } from "@/lib/shows";

// Shared by /api/waits and /api/shows: both answer { fetchedAt, <list>: [...], errors }, per park.

export interface SavedFeed<Item> {
  items: Item[];
  fetchedAt: string; // ISO 8601 time the API answered
}

export interface ParkFeedResult<Item> {
  items: Item[] | null;        // null until there's a saved copy or a first answer
  fetchedAt: string | null;
  isLoading: boolean;          // a request is in progress
  errorMessage: string | null; // the last request failed (items may still be an older saved copy)
}

export interface ParkFeedSettings {
  endpoint: string;               // e.g. "/api/waits"
  listKey: string;                // the list's name in the answer, e.g. "rides" or "events"
  storageKeyPrefix: string;       // e.g. "parkday-waits" -> saved as "parkday-waits-IOA"
  refreshEveryMilliseconds: number;
}

// The last good answer per park is kept in localStorage, so the screen still works with no signal in a queue.
export function readSavedFeed<Item>(storageKeyPrefix: string, park: ParkCode): SavedFeed<Item> | null {
  try {
    const savedText = localStorage.getItem(`${storageKeyPrefix}-${park}`);
    if (!savedText) return null;

    const savedFeed = JSON.parse(savedText) as Partial<SavedFeed<Item>>;

    // A copy saved in an older format (or broken) is skipped; a fresh fetch replaces it.
    if (!Array.isArray(savedFeed.items) || typeof savedFeed.fetchedAt !== "string") return null;

    return savedFeed as SavedFeed<Item>;
  } catch {
    return null; // storage blocked or the saved copy is broken: just fetch fresh
  }
}

function writeSavedFeed<Item>(storageKeyPrefix: string, park: ParkCode, feed: SavedFeed<Item>) {
  try {
    localStorage.setItem(`${storageKeyPrefix}-${park}`, JSON.stringify(feed));
  } catch {
    // Storage full or blocked: the screen still works, it just won't have an offline copy.
  }
}

/**
 * Live data for one park from one of our APIs.
 * Shows the saved copy straight away, then fetches fresh data, again every `refreshEveryMilliseconds`,
 * and whenever the app comes back on screen. Pass null for park to wait (e.g. until the store has loaded).
 */
export function useParkFeed<Item>(settings: ParkFeedSettings, park: ParkCode | null): ParkFeedResult<Item> {
  const { endpoint, listKey, storageKeyPrefix, refreshEveryMilliseconds } = settings;

  const [result, setResult] = useState<ParkFeedResult<Item>>({
    items: null,
    fetchedAt: null,
    isLoading: false,
    errorMessage: null,
  });

  useEffect(() => {
    if (park === null) return;

    // Set to true when the park changes or the screen closes, so a late answer for the old park is ignored.
    let isCancelled = false;

    const savedCopy = readSavedFeed<Item>(storageKeyPrefix, park);

    setResult({
      items: savedCopy?.items ?? null,
      fetchedAt: savedCopy?.fetchedAt ?? null,
      isLoading: true,
      errorMessage: null,
    });

    async function fetchFeed(currentPark: ParkCode) {
      setResult((previous) => ({ ...previous, isLoading: true }));

      try {
        const response = await fetch(`${endpoint}?park=${currentPark}`);
        const body = await response.json();

        if (isCancelled) return;

        if (!response.ok) {
          throw new Error(body.errors?.join(", ") || `HTTP ${response.status}`);
        }

        const freshFeed: SavedFeed<Item> = { items: body[listKey], fetchedAt: body.fetchedAt };

        writeSavedFeed(storageKeyPrefix, currentPark, freshFeed);
        setResult({ ...freshFeed, isLoading: false, errorMessage: null });
      } catch (error) {
        if (isCancelled) return;

        // Keep whatever is showing (the saved copy) and just report the problem.
        setResult((previous) => ({
          ...previous,
          isLoading: false,
          errorMessage: error instanceof Error ? error.message : "Couldn't get fresh data",
        }));
      }
    }

    void fetchFeed(park);

    const refreshTimer = setInterval(() => {
      if (document.visibilityState === "visible") void fetchFeed(park);
    }, refreshEveryMilliseconds);

    function refreshWhenBackOnScreen() {
      if (document.visibilityState === "visible") void fetchFeed(park as ParkCode);
    }

    document.addEventListener("visibilitychange", refreshWhenBackOnScreen);

    return () => {
      isCancelled = true;
      clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenBackOnScreen);
    };
  }, [endpoint, listKey, storageKeyPrefix, refreshEveryMilliseconds, park]);

  return result;
}
