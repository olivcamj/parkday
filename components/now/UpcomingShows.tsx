"use client";

import { useCurrentTime } from "@/components/hooks/useCurrentTime";
import { Card } from "@/components/ui/Card";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import { formatParkTime, upcomingShowsToday, type ParkEvent, type UpcomingShow } from "@/lib/shows";
import { useParkFeed, type ParkFeedSettings } from "./useParkFeed";

const SHOWS_FEED: ParkFeedSettings = {
  endpoint: "/api/shows",
  listKey: "events",
  storageKeyPrefix: "parkday-shows",
  // Show schedules barely change during the day, and /api/shows caches for 5 minutes.
  refreshEveryMilliseconds: 10 * 60 * 1000,
};

// ThemeParks.wiki times can change; the official app has the final word.
const UNIVERSAL_APP_URL = "https://apps.apple.com/us/app/id878217080";

/** Today's next shows for the selected park (up to 3), soonest first. */
export function UpcomingShows() {
  const hasLoadedStore = useParkDayLoaded();
  const selectedPark = useParkDay((state) => state.selectedPark);
  const currentTime = useCurrentTime(30_000);

  const { items: events } = useParkFeed<ParkEvent>(SHOWS_FEED, hasLoadedStore ? selectedPark : null);

  // Still loading, or no data at all (no signal on the first visit): show nothing rather than a guess.
  if (events === null || currentTime === null) return null;

  const upcomingShows = upcomingShowsToday(events, currentTime);

  if (upcomingShows.length === 0) {
    return <p className="m-0 text-[13px] font-bold text-slate">No more shows listed for today.</p>;
  }

  return (
    <>
      {upcomingShows.map((upcomingShow) => (
        <ShowCard key={upcomingShow.event.id} upcomingShow={upcomingShow} />
      ))}
    </>
  );
}

function ShowCard({ upcomingShow }: { upcomingShow: UpcomingShow }) {
  const { event, nextStart, minutesUntil } = upcomingShow;

  const whenText = minutesUntil <= 0 ? "starting now" : `in ${minutesUntil} min`;

  const details = [
    event.land,
    whenText,
    event.goodBreak && event.durationMinutes ? `sit for ${event.durationMinutes}` : event.goodBreak ? "good sit-down break" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card variant={event.park === "IOA" ? "lagoon" : "studio"} padding="sm" className="flex flex-col gap-0.5">
      <span className="text-[15px] font-extrabold">
        {event.name} at {formatParkTime(nextStart)}
      </span>
      <span className="text-[13px] font-bold opacity-90">{details}</span>
      <a href={UNIVERSAL_APP_URL} className="mt-1 self-start py-1 text-[13px] font-extrabold text-white underline">
        Confirm time in Universal app
      </a>
    </Card>
  );
}
