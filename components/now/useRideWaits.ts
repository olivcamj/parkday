"use client";

import { useEffect, useState } from "react";
import type { ParkCode } from "@/lib/shows";
import type { RideWait } from "@/lib/waits";

// Queue-Times updates about every 5 minutes and /api/waits caches for 2, so checking every 2 is plenty.
const REFRESH_EVERY_MILLISECONDS = 2 * 60 * 1000;

// The last good answer per park is kept here, so the screen still works with no signal in a queue.
function savedCopyKey(park: ParkCode) {
  return `parkday-waits-${park}`;
}

interface SavedWaits {
  rides: RideWait[];
  fetchedAt: string; // ISO 8601 time /api/waits answered
}

export interface RideWaitsResult {
  rides: RideWait[] | null;  // null until there's a saved copy or a first answer
  fetchedAt: string | null;
  isLoading: boolean;        // a request is in progress
  errorMessage: string | null; // the last request failed (rides may still be an older saved copy)
}

function readSavedCopy(park: ParkCode): SavedWaits | null {
  try {
    const savedText = localStorage.getItem(savedCopyKey(park));

    return savedText ? (JSON.parse(savedText) as SavedWaits) : null;
  } catch {
    return null; // storage blocked or the saved copy is broken: just fetch fresh
  }
}

function writeSavedCopy(park: ParkCode, waits: SavedWaits) {
  try {
    localStorage.setItem(savedCopyKey(park), JSON.stringify(waits));
  } catch {
    // Storage full or blocked: the screen still works, it just won't have an offline copy.
  }
}

/**
 * Live wait times for one park from /api/waits.
 * Shows the saved copy straight away, then fetches fresh waits, and again every 2 minutes
 * and whenever the app comes back on screen. Pass null for park to wait (e.g. until the store has loaded).
 */
export function useRideWaits(park: ParkCode | null): RideWaitsResult {
  const [result, setResult] = useState<RideWaitsResult>({
    rides: null,
    fetchedAt: null,
    isLoading: false,
    errorMessage: null,
  });

  useEffect(() => {
    if (park === null) return;

    // Set to true when the park changes or the screen closes, so a late answer for the old park is ignored.
    let isCancelled = false;

    const savedCopy = readSavedCopy(park);

    setResult({
      rides: savedCopy?.rides ?? null,
      fetchedAt: savedCopy?.fetchedAt ?? null,
      isLoading: true,
      errorMessage: null,
    });

    async function fetchWaits(currentPark: ParkCode) {
      setResult((previous) => ({ ...previous, isLoading: true }));

      try {
        const response = await fetch(`/api/waits?park=${currentPark}`);
        const body = await response.json();

        if (isCancelled) return;

        if (!response.ok) {
          throw new Error(body.errors?.join(", ") || `HTTP ${response.status}`);
        }

        const freshWaits: SavedWaits = { rides: body.rides, fetchedAt: body.fetchedAt };

        writeSavedCopy(currentPark, freshWaits);
        setResult({ ...freshWaits, isLoading: false, errorMessage: null });
      } catch (error) {
        if (isCancelled) return;

        // Keep whatever rides are showing (the saved copy) and just report the problem.
        setResult((previous) => ({
          ...previous,
          isLoading: false,
          errorMessage: error instanceof Error ? error.message : "Couldn't get wait times",
        }));
      }
    }

    void fetchWaits(park);

    const refreshTimer = setInterval(() => {
      if (document.visibilityState === "visible") void fetchWaits(park);
    }, REFRESH_EVERY_MILLISECONDS);

    function refreshWhenBackOnScreen() {
      if (document.visibilityState === "visible") void fetchWaits(park as ParkCode);
    }

    document.addEventListener("visibilitychange", refreshWhenBackOnScreen);

    return () => {
      isCancelled = true;
      clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenBackOnScreen);
    };
  }, [park]);

  return result;
}
