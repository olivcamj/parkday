"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/TextInput";
import { useParkDay, type ParkingFields } from "@/lib/park-day-store";
import { PARKING_FIELDS, formatSavedTime, hasParkingDetails } from "@/lib/saved-spots";
import { CarIcon } from "./icons";
import { shrinkPhoto } from "./shrinkPhoto";
import { useCurrentTime } from "@/components/hooks/useCurrentTime";

const EMPTY_FIELDS: ParkingFields = { garage: "", section: "", level: "", row: "" };

/** "WHERE WE PARKED": garage, section, level and row tiles, plus a photo of the sign. */
export function ParkingCard() {
  const parking = useParkDay((state) => state.parking);
  const [isEditing, setIsEditing] = useState(false);
  const currentTime = useCurrentTime(60_000);

  // No fields saved yet (maybe just a photo): show the form straight away, nobody wants an extra tap in a garage.
  const showsForm = isEditing || parking === null || !hasParkingDetails(parking);

  return (
    <Card variant="dark" padding="md" className="flex flex-col gap-3.5">
      <CardHeader
        title={<span className="text-sunshine">WHERE WE PARKED</span>}
        icon={<CarIcon className="text-sunshine" />}
        meta={parking && currentTime ? formatSavedTime(parking.savedAt, currentTime) : undefined}
      />

      {showsForm ? (
        <ParkingForm
          startingFields={parking ?? EMPTY_FIELDS}
          canCancel={isEditing}
          canClear={parking !== null}
          onDone={() => setIsEditing(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          aria-label="Edit where we parked"
          className="grid grid-cols-4 gap-2 text-left"
        >
          {PARKING_FIELDS.map((field) => (
            <ParkingTile key={field.key} label={field.label} value={parking[field.key]} />
          ))}
        </button>
      )}

      <SignPhoto />
    </Card>
  );
}

function ParkingTile({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex min-w-0 flex-col items-center gap-0.5 rounded-lg bg-night px-1 py-2.5">
      <span className="text-[13px] font-extrabold uppercase opacity-80">{label}</span>
      <span className="w-full truncate text-center font-display text-[26px] leading-tight tracking-wide text-cream">
        {value.trim() === "" ? "–" : value}
      </span>
    </span>
  );
}

function ParkingForm({
  startingFields,
  canCancel,
  canClear,
  onDone,
}: {
  startingFields: ParkingFields;
  canCancel: boolean;
  canClear: boolean;
  onDone: () => void;
}) {
  const saveParking = useParkDay((state) => state.saveParking);
  const clearParking = useParkDay((state) => state.clearParking);

  const [fields, setFields] = useState<ParkingFields>({
    garage: startingFields.garage,
    section: startingFields.section,
    level: startingFields.level,
    row: startingFields.row,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasParkingDetails(fields)) {
      setErrorMessage("Fill in at least one box, like the level or row.");
      return;
    }

    saveParking({
      garage: fields.garage.trim(),
      section: fields.section.trim(),
      level: fields.level.trim(),
      row: fields.row.trim(),
    });
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <div className="grid grid-cols-2 gap-3">
        {PARKING_FIELDS.map((field) => (
          <TextInput
            key={field.key}
            label={field.label}
            placeholder={field.placeholder}
            value={fields[field.key]}
            onChange={(event) => setFields((previous) => ({ ...previous, [field.key]: event.target.value }))}
            autoComplete="off"
            // Level and row are usually numbers: show the number pad on phones.
            inputMode={field.key === "level" || field.key === "row" ? "numeric" : "text"}
          />
        ))}
      </div>

      {errorMessage && <p className="m-0 text-[13px] font-extrabold text-blush">{errorMessage}</p>}

      <div className="flex gap-2">
        <Button type="submit" variant="kid" size="md" className="flex-1">
          SAVE SPOT
        </Button>

        {canCancel && (
          <Button variant="secondary" size="md" onClick={onDone}>
            CANCEL
          </Button>
        )}
      </div>

      {canClear && !isConfirmingClear && (
        <button
          type="button"
          onClick={() => setIsConfirmingClear(true)}
          className="self-start py-2 text-[13px] font-extrabold underline"
        >
          Clear parking spot
        </button>
      )}

      {isConfirmingClear && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Clear parking spot?">
          <span className="text-[15px] font-extrabold">Clear the spot and photo?</span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              clearParking();
              onDone();
            }}
          >
            YES, CLEAR
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setIsConfirmingClear(false)}>
            KEEP
          </Button>
        </div>
      )}
    </form>
  );
}

/** Take (or retake) a photo of the garage sign. Opens the camera on phones. */
function SignPhoto() {
  const photo = useParkDay((state) => state.parking?.photo ?? null);
  const setParkingPhoto = useParkDay((state) => state.setParkingPhoto);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handlePhotoChosen(event: ChangeEvent<HTMLInputElement>) {
    const photoFile = event.target.files?.[0];
    event.target.value = ""; // so choosing the same photo again still triggers a change
    if (!photoFile) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      setParkingPhoto(await shrinkPhoto(photoFile));
    } catch {
      setErrorMessage("Couldn't save that photo. Try taking it again.");
    } finally {
      setIsSaving(false);
    }
  }

  const photoInput = (
    <input
      type="file"
      accept="image/*"
      capture="environment"
      className="sr-only"
      onChange={handlePhotoChosen}
      disabled={isSaving}
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {photo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, nothing for next/image to optimize */}
          <img src={photo} alt="Photo of the parking sign" className="max-h-72 w-full rounded-lg object-contain bg-night" />

          <div className="flex gap-2">
            <label className="inline-flex h-11 cursor-pointer items-center rounded-panel bg-white px-3 font-display text-[17px] tracking-wider text-ink ink-border-thick">
              RETAKE
              {photoInput}
            </label>
            <Button variant="secondary" size="sm" onClick={() => setParkingPhoto(null)}>
              REMOVE PHOTO
            </Button>
          </div>
        </>
      ) : (
        <label className="grid h-40 cursor-pointer place-items-center rounded-lg bg-night text-[17px] font-bold text-mist-text">
          {isSaving ? "Saving photo…" : "Photo of the sign"}
          {photoInput}
        </label>
      )}

      {errorMessage && <p className="m-0 text-[13px] font-extrabold text-blush">{errorMessage}</p>}
    </div>
  );
}
