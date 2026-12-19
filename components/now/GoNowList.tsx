"use client";

import rideData from "@/data/snapshots/universal-rides.json";
import { CometSpinner } from "@/components/comet/CometSpinner";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { pickGoNowRides } from "@/lib/go-now";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import type { RideRules } from "@/lib/ride-fit";
import { formatParkTime } from "@/lib/shows";
import { useRideWaits } from "./useRideWaits";

// Ride id -> the rules groupFit needs (height limit, seating, Child Swap), from universal-rides.json.
const RULES_BY_RIDE_ID: Record<string, RideRules> = Object.fromEntries(
  rideData.rides.map((ride) => [
    ride.id,
    { minHeightIn: ride.minHeightIn, trioTogether: ride.trioTogether, childSwap: ride.childSwap },
  ]),
);

/** The "Go now" cards: the shortest live waits for the selected park that the party can ride. */
export function GoNowList() {
  const hasLoadedStore = useParkDayLoaded();
  const selectedPark = useParkDay((state) => state.selectedPark);
  const party = useParkDay((state) => state.party);

  // Wait for the saved park choice to load, so we don't fetch the wrong park first.
  const { rides, fetchedAt, isLoading, errorMessage } = useRideWaits(hasLoadedStore ? selectedPark : null);

  // Nothing to show yet: first visit, still loading.
  if (rides === null) {
    if (errorMessage) {
      return (
        <Card padding="sm" className="text-[15px] font-bold">
          Couldn&apos;t get wait times. Check your signal and try again in a minute.
        </Card>
      );
    }

    return (
      <div className="flex items-center gap-3 py-2 text-[15px] font-bold text-slate">
        <CometSpinner size="sm" label="Getting wait times" />
        Getting wait times…
      </div>
    );
  }

  const goNowRides = pickGoNowRides(rides, RULES_BY_RIDE_ID, party);
  const updatedAt = fetchedAt ? formatParkTime(fetchedAt) : undefined;

  return (
    <>
      {goNowRides.length === 0 && (
        <Card padding="sm" className="text-[15px] font-bold">
          No posted waits right now. The park may be closed, or rides are walk-on.
        </Card>
      )}

      {goNowRides.map(({ wait, fit }, index) => (
        <Card key={wait.id} padding="sm" className="flex items-center gap-3.5">
          <div
            className={`grid h-16 w-16 shrink-0 place-items-center rounded-panel bg-coral text-white ink-border ${index % 2 ? "rotate-3" : "-rotate-3"}`}
          >
            <span className="font-display text-3xl leading-none">{wait.waitMinutes}</span>
            <span className="-mt-2 text-[11px] font-extrabold">MIN</span>
          </div>

          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-base font-extrabold">{wait.name}</span>
            <span className="text-[13px] font-bold text-slate">
              {wait.usualMinutes !== null && <>Usually {wait.usualMinutes} · </>}
              {wait.land}
            </span>
            <StatusBadge status={fit.status} label={fit.label} className="self-start" />
          </div>
        </Card>
      ))}

      {/* The last request failed, but we're still showing the saved copy. */}
      {errorMessage && (
        <p className="m-0 text-[13px] font-bold text-coral">
          Couldn&apos;t refresh. Showing waits from {updatedAt ?? "earlier"}.
        </p>
      )}

      {/* The data credits are in the footer on every screen; this just says how fresh the waits are. */}
      <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate">
        {isLoading && <CometSpinner size="sm" label="Refreshing wait times" />}
        {updatedAt && <span>Waits as of {updatedAt}</span>}
      </div>
    </>
  );
}
