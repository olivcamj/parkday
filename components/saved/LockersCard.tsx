"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { TextInput } from "@/components/ui/TextInput";
import { readSavedCopy } from "@/components/now/useRideWaits";
import { useParkDay, type Locker, type NewLocker } from "@/lib/park-day-store";
import {
  ALL_DAY_LOCKER_NOTES,
  PARK_NAMES,
  describeFreeTime,
  estimateFreeMinutes,
  freeMinutesLeft,
  freeUntilFrom,
  lockerRidesInPark,
  type LockerRide,
} from "@/lib/saved-spots";
import { LockerIcon } from "./icons";
import { useCurrentTime } from "@/components/hooks/useCurrentTime";

/** "LOCKERS": ride lockers with a free-time countdown, all-day lockers, and "+ Add locker". */
export function LockersCard() {
  const lockers = useParkDay((state) => state.lockers);
  const addLocker = useParkDay((state) => state.addLocker);
  const removeLocker = useParkDay((state) => state.removeLocker);

  const [isAdding, setIsAdding] = useState(false);
  // The last emptied locker, so a mistaken tap on "Emptied" can be undone.
  const [lastEmptied, setLastEmptied] = useState<Locker | null>(null);
  const currentTime = useCurrentTime(30_000);

  function emptyLocker(locker: Locker) {
    removeLocker(locker.id);
    setLastEmptied(locker);
  }

  function undoEmpty() {
    if (!lastEmptied) return;

    // Put it back with the same details (and the same free-time end), as a new entry.
    const { type, rideId, label, park, number, note, freeUntil } = lastEmptied;

    addLocker({ type, rideId, label, park, number, note, freeUntil });
    setLastEmptied(null);
  }

  return (
    <Card variant="panel" padding="md" className="flex flex-col gap-3.5">
      <CardHeader title={<span className="text-lagoon">LOCKERS</span>} icon={<LockerIcon className="text-lagoon" />} />

      {lockers.length === 0 && !isAdding && (
        <p className="m-0 text-[15px] font-bold text-slate">
          Big rides need a locker for bags. Save the number before you get in line.
        </p>
      )}

      {lockers.map((locker) =>
        locker.type === "ride" ? (
          <RideLockerRow key={locker.id} locker={locker} currentTime={currentTime} onEmptied={() => emptyLocker(locker)} />
        ) : (
          <AllDayLockerRow key={locker.id} locker={locker} onEmptied={() => emptyLocker(locker)} />
        ),
      )}

      {lastEmptied && (
        <p className="m-0 flex items-center gap-2 text-[13px] font-bold text-slate" role="status">
          Locker #{lastEmptied.number} removed.
          <button type="button" onClick={undoEmpty} className="py-2 font-extrabold text-ink underline">
            Undo
          </button>
        </p>
      )}

      {isAdding ? (
        <LockerForm
          onSave={(newLocker) => {
            addLocker(newLocker);
            setIsAdding(false);
            setLastEmptied(null);
          }}
          onCancel={() => setIsAdding(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="h-14 rounded-panel border-[3px] border-dashed border-ink text-[17px] font-bold"
        >
          + Add locker
        </button>
      )}
    </Card>
  );
}

/** A ride locker on a yellow caption card, with the free time counting down. */
function RideLockerRow({ locker, currentTime, onEmptied }: { locker: Locker; currentTime: Date | null; onEmptied: () => void }) {
  const isFreeTimeUp = locker.freeUntil !== null && currentTime !== null && freeMinutesLeft(locker.freeUntil, currentTime) === 0;

  return (
    <Card variant="caution" padding="sm" className="flex items-center gap-3 px-3.5 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[17px] font-extrabold">
          {locker.label} · #{locker.number}
        </span>
        <span className={isFreeTimeUp ? "text-[15px] font-extrabold text-coral-dark" : "text-[15px] font-bold"}>
          {locker.freeUntil === null ? "Paid locker" : currentTime ? describeFreeTime(locker.freeUntil, currentTime) : "\u00a0"}
        </span>
      </div>

      <Button variant="dark" size="sm" onClick={onEmptied} className="text-white">
        Emptied
      </Button>
    </Card>
  );
}

/** An all-day rental locker: which park, the number, and where it is. */
function AllDayLockerRow({ locker, onEmptied }: { locker: Locker; onEmptied: () => void }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[17px] font-extrabold">
          All-day · {PARK_NAMES[locker.park]} · #{locker.number}
        </span>
        {locker.note && <span className="text-[15px] font-bold text-slate">{locker.note}</span>}
      </div>

      <Button variant="secondary" size="sm" onClick={onEmptied}>
        Emptied
      </Button>
    </div>
  );
}

/** Add a locker: ride locker (pick the ride, number, free minutes) or all-day (number, where it is). */
function LockerForm({ onSave, onCancel }: { onSave: (locker: NewLocker) => void; onCancel: () => void }) {
  const selectedPark = useParkDay((state) => state.selectedPark);
  const lockerRides = lockerRidesInPark(selectedPark);

  const [lockerType, setLockerType] = useState<"ride" | "all-day">("ride");
  const [chosenRide, setChosenRide] = useState<LockerRide | null>(null);
  const [lockerNumber, setLockerNumber] = useState("");
  const [freeMinutesText, setFreeMinutesText] = useState("");
  const [note, setNote] = useState(ALL_DAY_LOCKER_NOTES[selectedPark]);
  const [errors, setErrors] = useState<{ ride?: string; number?: string; freeMinutes?: string }>({});

  const hasFreeTime = lockerType === "ride" && chosenRide?.lockerKind === "free-while-riding";

  function chooseRide(ride: LockerRide) {
    setChosenRide(ride);

    // Start the free minutes at a guess from the ride's last posted wait; the locker screen has the real number.
    if (ride.lockerKind === "free-while-riding") {
      const postedWait = readSavedCopy(selectedPark)?.rides.find((rideWait) => rideWait.id === ride.rideId)?.waitMinutes ?? null;
      const guess = estimateFreeMinutes(postedWait);

      setFreeMinutesText(guess === null ? "" : String(guess));
    } else {
      setFreeMinutesText("");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formErrors: typeof errors = {};
    const freeMinutes = Number(freeMinutesText);

    if (lockerType === "ride" && !chosenRide) formErrors.ride = "Pick the ride";
    if (lockerNumber.trim() === "") formErrors.number = "Add the locker number";
    if (hasFreeTime && freeMinutesText.trim() !== "" && (!Number.isFinite(freeMinutes) || freeMinutes <= 0)) {
      formErrors.freeMinutes = "Use a number of minutes, like 45";
    }

    setErrors(formErrors);
    if (Object.keys(formErrors).length > 0) return;

    if (lockerType === "ride" && chosenRide) {
      onSave({
        type: "ride",
        rideId: chosenRide.rideId,
        label: chosenRide.name,
        park: selectedPark,
        number: lockerNumber.trim(),
        note: "",
        freeUntil: hasFreeTime && freeMinutesText.trim() !== "" ? freeUntilFrom(new Date(), freeMinutes) : null,
      });
    } else {
      onSave({
        type: "all-day",
        rideId: null,
        label: "All-day",
        park: selectedPark,
        number: lockerNumber.trim(),
        note: note.trim(),
        freeUntil: null,
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <div className="flex gap-2" role="group" aria-label="Locker type">
        <Chip selected={lockerType === "ride"} onClick={() => setLockerType("ride")}>
          Ride locker
        </Chip>
        <Chip selected={lockerType === "all-day"} onClick={() => setLockerType("all-day")}>
          All-day locker
        </Chip>
      </div>

      {lockerType === "ride" && (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 font-display text-lg tracking-wider">Which ride? ({PARK_NAMES[selectedPark]})</legend>
          <div className="flex flex-wrap gap-2">
            {lockerRides.map((ride) => (
              <Chip key={ride.rideId} selected={chosenRide?.rideId === ride.rideId} onClick={() => chooseRide(ride)}>
                {ride.name}
              </Chip>
            ))}
          </div>
          {errors.ride && <p className="m-0 text-[13px] font-extrabold text-coral-dark">{errors.ride}</p>}
        </fieldset>
      )}

      <TextInput
        label="Locker number"
        placeholder={lockerType === "ride" ? "218" : "1047"}
        value={lockerNumber}
        onChange={(event) => setLockerNumber(event.target.value)}
        error={errors.number}
        inputMode="numeric"
        autoComplete="off"
      />

      {hasFreeTime && (
        <TextInput
          label="Free minutes"
          placeholder="45"
          hint="The locker screen shows how long it's free. We guessed from the posted wait."
          value={freeMinutesText}
          onChange={(event) => setFreeMinutesText(event.target.value)}
          error={errors.freeMinutes}
          inputMode="numeric"
          autoComplete="off"
        />
      )}

      {lockerType === "ride" && chosenRide?.lockerKind === "paid" && (
        <p className="m-0 text-[13px] font-bold text-slate">Water-ride lockers have a small fee and no free time.</p>
      )}

      {lockerType === "all-day" && (
        <TextInput
          label="Where is it?"
          placeholder="Inside the gate, by stroller rental"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          autoComplete="off"
        />
      )}

      <div className="flex gap-2">
        <Button type="submit" variant="kid" size="md" className="flex-1">
          SAVE LOCKER
        </Button>
        <Button variant="secondary" size="md" onClick={onCancel}>
          CANCEL
        </Button>
      </div>
    </form>
  );
}
