"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import rideData from "@/data/snapshots/universal-rides.json";
import { Comet } from "@/components/comet/Comet";
import { ComicLoader } from "@/components/comet/ComicLoader";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { ComicTitle } from "@/components/comic/ComicTitle";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { useRideWaits } from "@/components/now/useRideWaits";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";
import { cometPickLine, findPickCandidates, pickOne, type PickCandidate, type PickRideSource } from "@/lib/shake-pick";

// Ride id -> what the pick needs (short name, wet, height and seating rules), from universal-rides.json.
const RIDES_BY_ID: Record<string, PickRideSource> = Object.fromEntries(
  rideData.rides.map((ride) => [
    ride.id,
    { id: ride.id, shortName: ride.shortName, wet: ride.wet, minHeightIn: ride.minHeightIn, trioTogether: ride.trioTogether, childSwap: ride.childSwap },
  ]),
);

type Phase = "idle" | "shaking" | "spinning" | "done";

const SHAKE_MILLISECONDS = 800;   // the screen wobbles this long before the reel starts
const REEL_STEPS = 14;            // names flashed before landing on the pick
const SHAKE_FORCE = 25;           // m/s² including gravity (about 9.8 at rest); a firm shake goes well past this

// iPhone Safari asks permission before a page can read motion.
type MotionEventWithPermission = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

/** "Shake for a pick": shake the phone (or tap) and Comet picks a ride all 3 can do right now. */
export function ShakePick() {
  const hasLoadedStore = useParkDayLoaded();
  const selectedPark = useParkDay((state) => state.selectedPark);
  const party = useParkDay((state) => state.party);
  const { rides, errorMessage } = useRideWaits(hasLoadedStore ? selectedPark : null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [reelName, setReelName] = useState("");
  const [pick, setPick] = useState<PickCandidate | null>(null);
  const [isListeningForShakes, setIsListeningForShakes] = useState(false);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const phaseRef = useRef<Phase>("idle");
  const candidatesRef = useRef<PickCandidate[]>([]);

  const { candidates, isShorterThanUsual } = rides ? findPickCandidates(rides, RIDES_BY_ID, party) : { candidates: [], isShorterThanUsual: false };

  // The shake listener reads these without re-subscribing every render.
  useEffect(() => {
    phaseRef.current = phase;
    candidatesRef.current = candidates;
  });

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  function startShake() {
    const currentCandidates = candidatesRef.current;
    if (currentCandidates.length === 0) return;

    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];

    const chosen = pickOne(currentCandidates, Math.random());
    setPhase("shaking");
    navigator.vibrate?.(200);

    // The reel slows down: each step waits a little longer than the last.
    let elapsed = SHAKE_MILLISECONDS;
    for (let step = 0; step < REEL_STEPS; step++) {
      elapsed += 60 + step * step * 2.2;
      const isLastStep = step === REEL_STEPS - 1;
      const name = isLastStep ? chosen?.name ?? "" : currentCandidates[step % currentCandidates.length].name;

      timersRef.current.push(
        setTimeout(() => {
          setPhase("spinning");
          setReelName(name);
        }, elapsed),
      );
    }

    timersRef.current.push(
      setTimeout(() => {
        setPick(chosen);
        setPhase("done");
      }, elapsed + 450),
    );
  }

  // Shake detection: a big jolt while not already picking.
  const startShakeRef = useRef(startShake);
  useEffect(() => {
    startShakeRef.current = startShake;
  });

  useEffect(() => {
    if (!isListeningForShakes) return;

    function checkForShake(event: DeviceMotionEvent) {
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration || acceleration.x === null || acceleration.y === null || acceleration.z === null) return;

      const force = Math.hypot(acceleration.x, acceleration.y, acceleration.z);
      const isBusy = phaseRef.current === "shaking" || phaseRef.current === "spinning";

      if (force > SHAKE_FORCE && !isBusy) startShakeRef.current();
    }

    window.addEventListener("devicemotion", checkForShake);
    return () => window.removeEventListener("devicemotion", checkForShake);
  }, [isListeningForShakes]);

  // The first tap also turns on shake detection (iPhone needs a tap before it will share motion).
  async function tapToShake() {
    if (!isListeningForShakes && "DeviceMotionEvent" in window) {
      const motionEvent = window.DeviceMotionEvent as MotionEventWithPermission;

      try {
        const answer = motionEvent.requestPermission ? await motionEvent.requestPermission() : "granted";
        if (answer === "granted") setIsListeningForShakes(true);
      } catch {
        // No permission (or not on https): tapping still works.
      }
    }

    startShake();
  }

  if (!hasLoadedStore || (rides === null && !errorMessage)) {
    return <ComicLoader messages={["Comet is checking ride waits", "Comet is finding short lines", "Almost there"]} />;
  }

  return (
    <main className="flex flex-1 flex-col overflow-y-auto bg-studio text-ink halftone-light [&>*]:shrink-0">
      <div className={`flex flex-1 flex-col gap-4 p-[18px] ${phase === "shaking" ? "animate-shake" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <CaptionBox size="md" className="-rotate-2 ink-border-thick shadow-ink text-lg">
            CAN&apos;T DECIDE? ASK COMET!
          </CaptionBox>
          <Link href="/quest" className="flex h-10 shrink-0 items-center rounded-lg bg-white px-3 font-display text-[17px] tracking-wider text-ink no-underline ink-border shadow-ink-sm press">
            BACK
          </Link>
        </div>
        <ComicTitle size="xl">SHAKE FOR A PICK</ComicTitle>

        {rides !== null && candidates.length === 0 ? (
          <NothingToPick />
        ) : rides === null ? (
          <SpeechBubble tail="none" className="mt-6">
            Comet can&apos;t reach the wait times right now. Check your signal and try again in a minute.
          </SpeechBubble>
        ) : phase === "spinning" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-[18px]" aria-live="polite">
            <div className="font-display text-[34px] tracking-widest text-white" style={{ textShadow: "3px 3px 0 var(--color-ink)" }}>
              COMET IS THINKING...
            </div>
            <div className="grid h-24 w-full max-w-[320px] place-items-center overflow-hidden rounded-xl border-4 border-ink bg-cream px-2.5 text-center font-display text-[34px] tracking-wide shadow-ink-xl">
              {reelName.toUpperCase()}
            </div>
          </div>
        ) : phase === "done" && pick ? (
          <PickResult pick={pick} onShakeAgain={tapToShake} />
        ) : (
          <ShakePrompt onShake={tapToShake} isShaking={phase === "shaking"} />
        )}

        <p className="m-0 text-center text-xs font-extrabold text-[#dadcf5]">
          {isShorterThanUsual
            ? "Only picks open rides everyone can ride, shorter than usual right now."
            : "Nothing is shorter than usual right now, so Comet picks from every open ride you can all ride together."}
        </p>
      </div>
    </main>
  );
}

function ShakePrompt({ onShake, isShaking }: { onShake: () => void; isShaking: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[22px]">
      <div className="relative flex h-[220px] w-[200px] items-center justify-center">
        {/* Motion lines either side of the phone */}
        {(["left-0", "right-0"] as const).map((side) => (
          <svg key={side} width="40" height="120" viewBox="0 0 40 120" aria-hidden="true" className={`absolute top-[50px] ${side}`}>
            <g stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" transform={side === "right-0" ? "translate(40 0) scale(-1 1)" : undefined}>
              <path d="M30 10 C 10 40, 10 80, 30 110" />
              <path d="M18 30 C 4 50, 4 70, 18 90" />
            </g>
          </svg>
        ))}
        <div
          className="flex h-[190px] w-[110px] items-center justify-center rounded-[22px] border-[5px] border-ink bg-cream shadow-ink-xl"
          style={{ animation: "hint-wiggle 0.9s ease-in-out infinite" }}
        >
          <Comet mood="calm" size={70} />
        </div>
      </div>

      <SpeechBubble tail="up" className="max-w-[290px] text-center">
        Shake the phone and I&apos;ll pick a ride all 3 of you can do right now!
      </SpeechBubble>

      <button
        type="button"
        onClick={onShake}
        disabled={isShaking}
        className="h-14 rounded-xl bg-coral px-[26px] font-display text-[26px] tracking-widest text-white ink-border-thick shadow-ink-lg press"
      >
        TAP TO SHAKE
      </button>
    </div>
  );
}

function PickResult({ pick, onShakeAgain }: { pick: PickCandidate; onShakeAgain: () => void }) {
  const isLongWait = pick.usualMinutes !== null && pick.waitMinutes >= pick.usualMinutes;

  return (
    <div className="flex flex-1 flex-col justify-center gap-4" aria-live="polite">
      <div className="relative flex animate-[reveal_0.5s_cubic-bezier(.3,1.5,.5,1)_both] flex-col rounded-xl border-4 border-ink bg-cream pb-4 shadow-[7px_7px_0_var(--color-ink)]">
        <div aria-hidden="true" className="absolute -right-2.5 -top-[46px] animate-[fly-in_0.5s_cubic-bezier(.2,.9,.3,1.2)_both]">
          <Comet mood="happy" size={84} />
        </div>
        <div className="rounded-t-lg border-b-4 border-ink bg-coral px-3.5 py-2 font-display text-xl tracking-widest text-white" style={{ textShadow: "2px 2px 0 var(--color-ink)" }}>
          COMET PICKS...
        </div>
        <div className="flex flex-col gap-3 px-4 pt-3.5 pb-1">
          <div className="font-display text-[40px] leading-none tracking-wide">{pick.name.toUpperCase()}!</div>
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-[13px] font-extrabold ${isLongWait ? "bg-hot-bg text-hot" : "bg-cool-bg text-cool"}`}>
              {pick.waitMinutes} min{pick.usualMinutes !== null && <> · usually {pick.usualMinutes}</>}
            </span>
            <span className="rounded-full border-2 border-ink bg-together-bg px-2.5 py-0.5 text-[13px] font-extrabold text-together">All 3 together</span>
            <span className="rounded-full border-2 border-ink bg-ask-bg px-2.5 py-0.5 text-[13px] font-extrabold text-ask">{pick.land}</span>
          </div>
          <SpeechBubble tail="none" className="[&>div]:rounded-[18px] [&>div]:px-3 [&>div]:py-2 [&>div]:text-sm">
            {cometPickLine(pick)}
          </SpeechBubble>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onShakeAgain} className="h-[54px] rounded-panel bg-white font-display text-[21px] tracking-wider text-ink ink-border-thick shadow-ink-lg press">
          SHAKE AGAIN
        </button>
        <Link href="/rides" className="flex h-[54px] items-center justify-center rounded-panel bg-sunshine font-display text-[23px] tracking-wider text-ink no-underline ink-border-thick shadow-ink-lg press">
          LET&apos;S GO!
        </Link>
      </div>
    </div>
  );
}

function NothingToPick() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Comet mood="calm" size={90} />
      <SpeechBubble tail="up" className="max-w-[300px] text-center">
        Hmm, no open rides with a posted wait that all 3 of you can do together right now. Try the other park, or check back soon!
      </SpeechBubble>
    </div>
  );
}
