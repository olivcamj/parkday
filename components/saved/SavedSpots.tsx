"use client";

import { CometSpinner } from "@/components/comet/CometSpinner";
import { useParkDayLoaded } from "@/lib/park-day-store";
import { LockersCard } from "./LockersCard";
import { MeetingCard } from "./MeetingCard";
import { ParkingCard } from "./ParkingCard";

/** The Saved screen's cards: where we parked, lockers, and where to meet if the group gets split up. */
export function SavedSpots() {
  const hasLoadedStore = useParkDayLoaded();

  // Wait for the saved data to load, so an empty form never flashes before your parking spot appears.
  if (!hasLoadedStore) {
    return (
      <div className="flex items-center gap-3 py-2 text-[15px] font-bold text-slate">
        <CometSpinner size="sm" label="Loading saved spots" />
        Loading saved spots…
      </div>
    );
  }

  return (
    <>
      <ParkingCard />
      <LockersCard />
      <MeetingCard />
    </>
  );
}
