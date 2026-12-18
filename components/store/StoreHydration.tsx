"use client";

import { useEffect } from "react";
import { parkDayStore } from "@/lib/park-day-store";

/**
 * Loads the saved party, checklist, quest and saved spots from localStorage once the page is in the browser.
 * Put it once in the root layout. It draws nothing.
 */
export function StoreHydration() {
  useEffect(() => {
    void parkDayStore.persist.rehydrate();
  }, []);

  return null;
}
