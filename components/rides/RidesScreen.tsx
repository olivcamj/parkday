"use client";

import { useState } from "react";
import rideData from "@/data/snapshots/universal-rides.json";
import { ComicLoader } from "@/components/comet/ComicLoader";
import { RefreshingCard } from "@/components/comet/RefreshingCard";
import { Header } from "@/components/layout/Header";
import { useRideWaits } from "@/components/now/useRideWaits";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/cn";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import {
  HOT_WAIT_MINUTES,
  RIDE_FILTERS,
  buildRideList,
  filterRideList,
  waitBoxText,
  type RideFilter,
  type RideListItem,
  type RideListSource,
} from "@/lib/ride-list";
import { formatParkTime, type ParkCode } from "@/lib/shows";

const RIDES: RideListSource[] = rideData.rides;

const PARK_NAMES: Record<ParkCode, { name: string; colorClass: string; other: ParkCode }> = {
  IOA: { name: "Islands of Adventure", colorClass: "text-lagoon", other: "USF" },
  USF: { name: "Universal Studios", colorClass: "text-studio", other: "IOA" },
};

/** Every ride in the selected park with live waits and the party badge, plus filter pills. */
export function RidesScreen() {
  const hasLoadedStore = useParkDayLoaded();
  const selectedPark = useParkDay((state) => state.selectedPark);
  const setSelectedPark = useParkDay((state) => state.setSelectedPark);
  const party = useParkDay((state) => state.party);
  const [filter, setFilter] = useState<RideFilter>("all");

  const { rides, fetchedAt, isLoading, errorMessage } = useRideWaits(hasLoadedStore ? selectedPark : null);

  const park = PARK_NAMES[selectedPark];
  const items = filterRideList(buildRideList(selectedPark, RIDES, rides, party), filter);
  const updatedAt = fetchedAt ? formatParkTime(fetchedAt) : null;

  // First visit with no saved copy: there's nothing useful to show until the first answer arrives.
  const isFirstLoad = !hasLoadedStore || (rides === null && isLoading);

  return (
    <>
      <Header
        title="Rides"
        right={
          // The park name doubles as a switch, so you can flip parks without going back to Now.
          <button
            type="button"
            onClick={() => setSelectedPark(park.other)}
            aria-label={`Showing ${park.name}. Switch to ${PARK_NAMES[park.other].name}`}
            className={cn("flex min-h-11 items-center gap-1 text-sm font-extrabold", park.colorClass)}
          >
            {hasLoadedStore ? park.name : " "}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 7h11l-3-3M17 17H6l3 3" />
            </svg>
          </button>
        }
      >
        <div role="group" aria-label="Filter rides" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {RIDE_FILTERS.map((option) => (
            <Chip
              key={option.id}
              selected={option.id === filter}
              onClick={() => setFilter(option.id)}
              className={cn("h-11 shrink-0 whitespace-nowrap px-3", option.id === "all" && "font-display text-base tracking-wider")}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </Header>

      {isFirstLoad ? (
        <ComicLoader messages={["Comet is checking ride waits", "Comet is measuring the lines", "Almost there"]} delayMilliseconds={hasLoadedStore ? 0 : 300} />
      ) : (
        <main className="flex flex-1 flex-col gap-2 overflow-y-auto px-5 pt-1 pb-3 [&>*]:shrink-0">
          {rides === null && errorMessage && (
            <Card padding="sm" className="text-sm font-bold">
              Couldn&apos;t get wait times. Showing every ride without waits; check your signal and try again in a minute.
            </Card>
          )}

          {items.length === 0 && (
            <Card padding="sm" className="text-sm font-bold">
              No rides here match that filter for your party.
            </Card>
          )}

          {items.map((item) => (
            <RideRow key={item.id} item={item} />
          ))}

          {rides !== null && errorMessage && (
            <p className="m-0 text-[13px] font-bold text-coral">Couldn&apos;t refresh. Showing waits from {updatedAt ?? "earlier"}.</p>
          )}

          <div className="mt-1">
            {isLoading ? (
              <RefreshingCard lastUpdate={updatedAt} />
            ) : (
              updatedAt && <p className="m-0 text-center text-xs font-bold text-slate">Waits as of {updatedAt}</p>
            )}
          </div>
        </main>
      )}
    </>
  );
}

function RideRow({ item }: { item: RideListItem }) {
  const waitText = waitBoxText(item);
  const isHot = item.waitMinutes !== null && item.waitMinutes >= HOT_WAIT_MINUTES;
  const hasWait = item.waitMinutes !== null;

  return (
    <div className="flex items-center gap-3 rounded-panel bg-white px-3 py-2.5 ink-border shadow-ink">
      <div
        aria-label={hasWait ? `${item.waitMinutes} minute wait` : item.isOpen === false ? "Closed" : "No posted wait"}
        className={cn(
          "grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[14px] font-display tracking-wider",
          hasWait ? "text-[26px]" : "text-lg",
          hasWait ? (isHot ? "bg-hot-bg text-hot" : "bg-cool-bg text-cool") : "bg-short-bg text-short",
        )}
      >
        {waitText}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[15px] font-extrabold">{item.name}</span>
        <span className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={item.fit.status} label={item.fit.label} />
          <span className="text-xs font-bold text-slate">{item.land}</span>
        </span>
      </div>
    </div>
  );
}
