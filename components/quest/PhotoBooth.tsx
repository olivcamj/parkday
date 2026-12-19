"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { ComicLoader } from "@/components/comet/ComicLoader";
import { CometSpinner } from "@/components/comet/CometSpinner";
import { ComicTitle, SectionHeading } from "@/components/comic/ComicTitle";
import { SfxBurst } from "@/components/comic/SfxBurst";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { shrinkPhoto } from "@/components/saved/shrinkPhoto";
import { Chip } from "@/components/ui/Chip";
import { TextInput } from "@/components/ui/TextInput";
import { useCurrentTime } from "@/components/hooks/useCurrentTime";
import { cn } from "@/lib/cn";
import { COMIC_STYLES, MAX_BUBBLE_LETTERS, SOUND_EFFECT_CHOICES, cssFilterFor } from "@/lib/comic-styles";
import { MAX_COMIC_PANELS, useParkDay, useParkDayLoaded, type ComicPanel } from "@/lib/park-day-store";
import { formatParkTime } from "@/lib/shows";
import { renderComicPanel } from "./renderComicPanel";

type SaveState = "idle" | "saving" | "saved" | "failed";

/** Comic photo booth: pick a park photo, add a speech bubble, a sound effect and a style, save it to today's comic. */
export function PhotoBooth() {
  const hasLoadedStore = useParkDayLoaded();
  const comicPanels = useParkDay((state) => state.comicPanels);
  const addComicPanel = useParkDay((state) => state.addComicPanel);
  const removeComicPanel = useParkDay((state) => state.removeComicPanel);
  const now = useCurrentTime(60_000);

  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [bubbleText, setBubbleText] = useState("I survived Gringotts!");
  const [soundEffect, setSoundEffect] = useState(SOUND_EFFECT_CHOICES[0]);
  const [styleIndex, setStyleIndex] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);

  if (!hasLoadedStore) return <ComicLoader messages={["Comet is loading the photo booth", "Almost there"]} delayMilliseconds={300} />;

  const style = COMIC_STYLES[styleIndex];
  const caption = `MEANWHILE, AT THE PARK${now ? ` · ${formatParkTime(now.toISOString())}` : ""}`;

  // Any change means the panel on screen is no longer the one that was saved.
  function changed<Value>(setter: (value: Value) => void) {
    return (value: Value) => {
      setter(value);
      setSaveState("idle");
    };
  }

  async function openPhotoFile(event: ChangeEvent<HTMLInputElement>) {
    const photoFile = event.target.files?.[0];
    event.target.value = ""; // so picking the same photo again still triggers a change
    if (!photoFile) return;

    try {
      setPhoto(await shrinkPhoto(photoFile));
      setPhotoError(null);
      setSaveState("idle");
    } catch {
      setPhotoError("Couldn't open that photo. Try another one.");
    }
  }

  async function saveToComic() {
    if (!photo) return;

    setSaveState("saving");

    try {
      const panelImage = await renderComicPanel({ photo, style, bubbleText, soundEffect, caption });
      addComicPanel(panelImage);
      setSaveState("saved");
    } catch {
      setSaveState("failed");
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-[18px] pt-4 pb-4 [&>*]:shrink-0">
      <div className="flex items-center justify-between gap-2">
        <ComicTitle size="lg">PHOTO BOOTH</ComicTitle>
        <Link href="/quest" className="flex h-10 items-center rounded-lg bg-white px-3 font-display text-[17px] tracking-wider text-ink no-underline ink-border shadow-ink-sm press">
          BACK TO QUEST
        </Link>
      </div>

      {/* Hidden file pickers: one opens the camera, one the photo library. */}
      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={openPhotoFile} />
      <input ref={libraryInputRef} type="file" accept="image/*" className="hidden" onChange={openPhotoFile} />

      {/* The panel preview, laid out on a 354px square like the saved image */}
      <div className="relative mx-auto aspect-square w-full max-w-[354px] overflow-hidden rounded-md border-4 border-ink bg-[#dde6f7] shadow-ink-xl">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local data URL; next/image can't optimize it
          <img src={photo} alt="Your park photo" className="absolute inset-0 h-full w-full object-cover" style={{ filter: cssFilterFor(style) }} />
        ) : (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 pt-16 text-center">
            <span className="text-sm font-extrabold text-slate">Add a park photo to start your comic panel</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => cameraInputRef.current?.click()} className="h-11 rounded-lg bg-coral px-3 font-display text-[17px] tracking-wider text-white ink-border shadow-ink-sm press">
                TAKE PHOTO
              </button>
              <button type="button" onClick={() => libraryInputRef.current?.click()} className="h-11 rounded-lg bg-white px-3 font-display text-[17px] tracking-wider text-ink ink-border shadow-ink-sm press">
                CHOOSE PHOTO
              </button>
            </div>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
          style={{ backgroundImage: `radial-gradient(${style.dotColor} 1.8px, transparent 2.1px)`, backgroundSize: "7px 7px" }}
        />
        {style.tint && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: style.tint, mixBlendMode: style.tintBlend }} />
        )}

        {/* Wrapped in positioned divs: the comic components set their own position: relative. */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 max-w-[220px]">
          <SpeechBubble tail="down" className="[&>div]:px-3.5 [&>div]:py-2 [&>div]:text-base [&>div]:break-words">
            {bubbleText.trim() || "..."}
          </SpeechBubble>
        </div>

        <div className="pointer-events-none absolute -right-1.5 bottom-[34px]">
          <SfxBurst key={soundEffect} word={soundEffect} />
        </div>

        <div className="absolute bottom-0 left-0 border-t-[3px] border-r-[3px] border-ink bg-caption px-2.5 py-[3px] font-display text-[15px] tracking-wider">
          {caption}
        </div>
      </div>

      {photo && (
        <div className="-mt-1 flex justify-center gap-2">
          <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-sm font-extrabold text-ink underline">
            Retake
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => libraryInputRef.current?.click()} className="text-sm font-extrabold text-ink underline">
            Choose another
          </button>
        </div>
      )}
      {photoError && <p className="m-0 text-center text-[13px] font-extrabold text-coral-dark">{photoError}</p>}

      <TextInput
        label="WHAT ARE YOU SAYING?"
        tone="bubble"
        value={bubbleText}
        maxLength={MAX_BUBBLE_LETTERS}
        onChange={(event) => changed(setBubbleText)(event.target.value.slice(0, MAX_BUBBLE_LETTERS))}
      />

      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 font-display text-lg tracking-wider">SOUND EFFECT</legend>
        <div className="flex flex-wrap gap-2">
          {SOUND_EFFECT_CHOICES.map((word) => (
            <Chip key={word} shape="option" selected={word === soundEffect} onClick={() => changed(setSoundEffect)(word)}>
              {word}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 font-display text-lg tracking-wider">COMIC STYLE</legend>
        <div className="grid grid-cols-3 gap-2">
          {COMIC_STYLES.map((comicStyle, index) => (
            <button
              key={comicStyle.id}
              type="button"
              aria-pressed={index === styleIndex}
              onClick={() => changed(setStyleIndex)(index)}
              className={cn(
                "h-11 rounded-lg font-display text-[17px] tracking-wider ink-border press",
                index === styleIndex ? "bg-studio text-white shadow-ink-sm" : "bg-white text-ink",
              )}
            >
              {comicStyle.name}
            </button>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={saveToComic}
        disabled={!photo || saveState === "saving"}
        className={cn(
          "flex h-[54px] items-center justify-center gap-2 rounded-panel font-display text-2xl tracking-widest text-white ink-border-thick shadow-ink-lg press disabled:opacity-50",
          saveState === "saved" ? "bg-together" : "bg-coral",
        )}
      >
        {saveState === "saving" && <CometSpinner size="sm" label="Making your panel" />}
        {saveState === "saved" ? "ADDED TO TODAY’S COMIC!" : saveState === "saving" ? "INKING..." : photo ? "ADD TO MY COMIC" : "ADD A PHOTO FIRST"}
      </button>
      {saveState === "failed" && (
        <p className="m-0 text-center text-[13px] font-extrabold text-coral-dark">Couldn&apos;t make the panel. The phone may be out of space; try removing an old panel.</p>
      )}

      <TodaysComic panels={comicPanels} onRemove={removeComicPanel} />
    </main>
  );
}

function TodaysComic({ panels, onRemove }: { panels: ComicPanel[]; onRemove: (panelId: string) => void }) {
  if (panels.length === 0) return null;

  return (
    <section className="flex flex-col gap-2.5">
      <SectionHeading meta={`${panels.length} OF ${MAX_COMIC_PANELS} · NEWEST FIRST`}>TODAY&apos;S COMIC</SectionHeading>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
        {panels.map((panel, panelIndex) => (
          <li key={panel.id} className={cn("flex flex-col gap-1.5", panelIndex % 2 ? "rotate-1" : "-rotate-1")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL */}
            <img src={panel.image} alt={`Comic panel saved at ${formatParkTime(panel.savedAt)}`} className="aspect-square w-full rounded-sm ink-border shadow-ink" />
            <div className="flex justify-between text-xs font-extrabold">
              <button type="button" onClick={() => void savePanelToPhone(panel)} className="min-h-8 text-ink underline">
                Save to phone
              </button>
              <button type="button" onClick={() => onRemove(panel.id)} className="min-h-8 text-coral-dark underline" aria-label={`Remove panel saved at ${formatParkTime(panel.savedAt)}`}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Opens the share sheet (Save Image on a phone), or downloads the file on a computer. */
async function savePanelToPhone(panel: ComicPanel) {
  const fileName = `park-day-comic-${panel.savedAt.slice(0, 16).replace(/[:T]/g, "-")}.jpg`;
  const imageBlob = await (await fetch(panel.image)).blob();
  const imageFile = new File([imageBlob], fileName, { type: "image/jpeg" });

  if (navigator.canShare?.({ files: [imageFile] })) {
    try {
      await navigator.share({ files: [imageFile], title: "Park Day comic" });
      return;
    } catch {
      return; // share sheet closed: nothing to do
    }
  }

  const downloadLink = document.createElement("a");
  downloadLink.href = panel.image;
  downloadLink.download = fileName;
  downloadLink.click();
}
