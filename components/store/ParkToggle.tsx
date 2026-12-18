"use client";

import { cn } from "@/lib/cn";
import { useParkDay } from "@/lib/park-day-store";
import type { ParkCode } from "@/lib/shows";

// Each park's button: its name and colors (lagoon = Islands of Adventure, studio = Universal Studios).
const PARK_OPTIONS: { park: ParkCode; label: string; selectedClass: string; unselectedClass: string }[] = [
  { park: "IOA", label: "Islands of Adventure", selectedClass: "bg-lagoon text-white", unselectedClass: "text-lagoon" },
  { park: "USF", label: "Universal Studios", selectedClass: "bg-studio text-white", unselectedClass: "text-studio" },
];

/** Switches which park the app shows. The choice is saved, so it's still picked next time the app opens. */
export function ParkToggle({ className }: { className?: string }) {
  const selectedPark = useParkDay((state) => state.selectedPark);
  const setSelectedPark = useParkDay((state) => state.setSelectedPark);

  return (
    <div
      role="group"
      aria-label="Park"
      className={cn("grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 ink-border shadow-ink", className)}
    >
      {PARK_OPTIONS.map((option) => {
        const isSelected = option.park === selectedPark;

        return (
          <button
            key={option.park}
            type="button"
            aria-pressed={isSelected}
            onClick={() => setSelectedPark(option.park)}
            className={cn(
              "h-11 rounded-lg text-[15px] font-extrabold",
              isSelected ? option.selectedClass : option.unselectedClass,
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
