"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/TextInput";
import { useParkDay } from "@/lib/park-day-store";
import { PARK_NAMES } from "@/lib/saved-spots";
import type { ParkCode } from "@/lib/shows";
import { PinIcon } from "./icons";

/**
 * "IF WE GET SEPARATED": a meet-up spot for each park.
 * The selected park's spot is the big line; the other park's is the smaller line under it. Tap either to change it.
 */
export function MeetingCard() {
  const selectedPark = useParkDay((state) => state.selectedPark);
  const meetingSpots = useParkDay((state) => state.meetingSpots);
  const [editingPark, setEditingPark] = useState<ParkCode | null>(null);

  const otherPark: ParkCode = selectedPark === "IOA" ? "USF" : "IOA";

  return (
    <Card variant="panel" padding="md" className="flex flex-col gap-3">
      <CardHeader title={<span className="text-coral">IF WE GET SEPARATED</span>} icon={<PinIcon className="text-coral" />} />

      {editingPark ? (
        <MeetingForm park={editingPark} startingPlace={meetingSpots[editingPark]} onDone={() => setEditingPark(null)} />
      ) : (
        <>
          <button
            type="button"
            onClick={() => setEditingPark(selectedPark)}
            aria-label={`Change the ${PARK_NAMES[selectedPark]} meet-up spot`}
            className="text-left text-[19px] font-extrabold leading-snug"
          >
            {meetingSpots[selectedPark] || `${PARK_NAMES[selectedPark]}: [PICK A SPOT]`}
          </button>

          <button
            type="button"
            onClick={() => setEditingPark(otherPark)}
            aria-label={`Change the ${PARK_NAMES[otherPark]} meet-up spot`}
            className="text-left text-[15px] font-bold text-slate"
          >
            {PARK_NAMES[otherPark]}: {meetingSpots[otherPark] || "[PICK A SPOT]"}
          </button>
        </>
      )}
    </Card>
  );
}

function MeetingForm({ park, startingPlace, onDone }: { park: ParkCode; startingPlace: string; onDone: () => void }) {
  const setMeetingSpot = useParkDay((state) => state.setMeetingSpot);
  const [place, setPlace] = useState(startingPlace);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMeetingSpot(park, place.trim()); // empty clears it back to [PICK A SPOT]
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <TextInput
        label={`Meet-up spot in ${PARK_NAMES[park]}`}
        placeholder={park === "IOA" ? "Meet at the lighthouse by the entrance" : "Meet at the big globe by the entrance"}
        hint="Somewhere easy to find. Show your child where it is."
        value={place}
        onChange={(event) => setPlace(event.target.value)}
        autoComplete="off"
        autoFocus
      />

      <div className="flex gap-2">
        <Button type="submit" variant="kid" size="md" className="flex-1">
          SAVE SPOT
        </Button>
        <Button variant="secondary" size="md" onClick={onDone}>
          CANCEL
        </Button>
      </div>
    </form>
  );
}
