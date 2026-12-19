"use client";

import { useEffect, useState } from "react";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { CometSpinner } from "./CometSpinner";

const DEFAULT_MESSAGES = [
  "Comet is checking ride waits",
  "Comet is finding show times",
  "Comet is counting your stars",
  "Almost there",
];

const SOUND_EFFECTS = ["ZOOM!", "WHOOSH!", "ZIP!", "VROOM!"];

// Where the sound effect pops up around the spinner, one spot per message.
const SOUND_EFFECT_SPOTS = ["left-[-6px] top-2.5", "right-[-14px] top-10", "right-[-4px] bottom-1.5", "left-[-16px] bottom-[30px]"];

const MESSAGE_EVERY_MILLISECONDS = 1800;

/**
 * Full-area comic loader: "MEANWHILE, BACK AT THE PARK...", Comet looping, and a speech bubble
 * that changes every couple of seconds. Fills the space between the header and the tab bar.
 *
 * delayMilliseconds: show nothing for this long first, so quick loads (like reading saved data) don't flash it.
 */
export function ComicLoader({
  messages = DEFAULT_MESSAGES,
  delayMilliseconds = 0,
}: {
  messages?: string[];
  delayMilliseconds?: number;
}) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(delayMilliseconds === 0);

  useEffect(() => {
    if (delayMilliseconds === 0) return;

    const showTimer = setTimeout(() => setIsVisible(true), delayMilliseconds);
    return () => clearTimeout(showTimer);
  }, [delayMilliseconds]);

  useEffect(() => {
    const messageTimer = setInterval(() => {
      setMessageIndex((index) => (index + 1) % messages.length);
    }, MESSAGE_EVERY_MILLISECONDS);

    return () => clearInterval(messageTimer);
  }, [messages.length]);

  if (!isVisible) return null;

  const soundEffectIndex = messageIndex % SOUND_EFFECTS.length;

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden bg-studio px-6 py-10 halftone-light">
      <BackgroundSpecks />

      <CaptionBox size="lg" className="relative self-center -rotate-2">
        MEANWHILE, BACK AT THE PARK...
      </CaptionBox>

      <div className="relative">
        {/* key restarts the pop animation each time the word changes */}
        <span
          key={messageIndex}
          aria-hidden="true"
          data-motion="decor"
          className={`absolute z-10 font-display text-[30px] tracking-wider text-sunshine comic-outline ${SOUND_EFFECT_SPOTS[soundEffectIndex]}`}
          style={{ animation: "sfx-pop 1.8s ease-out infinite" }}
        >
          {SOUND_EFFECTS[soundEffectIndex]}
        </span>
        <CometSpinner size="lg" label={messages[messageIndex]} />
      </div>

      <SpeechBubble tail="up" className="relative mt-1.5 max-w-[300px] text-center">
        <span aria-live="polite">{messages[messageIndex]}</span>
        <LoadingDots />
      </SpeechBubble>
    </div>
  );
}

function LoadingDots() {
  return (
    <span aria-hidden="true">
      {[0, 0.2, 0.4].map((delaySeconds) => (
        <span key={delaySeconds} className="animate-dots" style={{ animationDelay: `${delaySeconds}s` }}>
          .
        </span>
      ))}
    </span>
  );
}

// A few colored dots scattered on the background, like the design.
function BackgroundSpecks() {
  const specks = [
    { left: "10%", top: "11%", size: 6, color: "var(--color-sunshine)" },
    { left: "85%", top: "17%", size: 8, color: "var(--color-sunshine)" },
    { left: "77%", top: "73%", size: 5, color: "var(--color-sunshine)" },
    { left: "23%", top: "36%", size: 6, color: "var(--color-mint)" },
    { left: "90%", top: "50%", size: 4, color: "var(--color-mint)" },
    { left: "41%", top: "85%", size: 6, color: "var(--color-mint)" },
    { left: "77%", top: "31%", size: 5, color: "var(--color-blush)" },
    { left: "8%", top: "50%", size: 6, color: "var(--color-blush)" },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40">
      {specks.map((speck) => (
        <span
          key={`${speck.left}-${speck.top}`}
          className="absolute rounded-full"
          style={{ left: speck.left, top: speck.top, width: speck.size, height: speck.size, background: speck.color }}
        />
      ))}
    </div>
  );
}
