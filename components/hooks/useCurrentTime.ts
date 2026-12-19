"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/**
 * The current time, updated every `everyMilliseconds` (default 30 seconds), for clocks and countdowns.
 * null on the server and while the page first loads: pages are prerendered ahead of time, so a time drawn
 * there would be wrong (and Next.js refuses to prerender the current time). It fills in right after, on the phone.
 */
export function useCurrentTime(everyMilliseconds = 30_000): Date | null {
  const subscribe = useCallback(
    (onTick: () => void) => {
      const timer = setInterval(onTick, everyMilliseconds);

      return () => clearInterval(timer);
    },
    [everyMilliseconds],
  );

  // React asks for the time often, so round it down to the step size: the value only changes once per step.
  const roundedTimestamp = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / everyMilliseconds) * everyMilliseconds,
    () => null, // on the server
  );

  return useMemo(() => (roundedTimestamp === null ? null : new Date(roundedTimestamp)), [roundedTimestamp]);
}
