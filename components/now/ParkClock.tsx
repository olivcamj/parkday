"use client";

import { useCurrentTime } from "@/components/hooks/useCurrentTime";
import { formatParkTime } from "@/lib/shows";

/** The current time in park time (Eastern), whatever the phone's time zone. Updates every 15 seconds. */
export function ParkClock() {
  const currentTime = useCurrentTime(15_000);

  return (
    <span
      className="min-w-[6.5rem] rotate-2 rounded-md bg-ink px-3 py-1 text-center font-display text-lg tracking-wider text-sunshine"
      aria-label={currentTime ? `Park time ${formatParkTime(currentTime.toISOString())}` : "Park time"}
    >
      {/* A non-breaking space keeps the badge's size before the time fills in. */}
      {currentTime ? formatParkTime(currentTime.toISOString()) : " "}
    </span>
  );
}
