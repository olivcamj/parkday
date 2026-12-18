import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CardVariant =
  | "panel"   // default inked white panel (ride cards, "Go now")
  | "done"    // finished ride: green tint, green shadow
  | "dark"    // night panel with coral shadow (side quests, parking)
  | "lagoon"  // Islands of Adventure: teal + halftone, white text (show cards)
  | "studio"  // Universal Studios / Quest header: indigo + halftone, white text
  | "caution"; // yellow caption-style warning (locker timer)

export type CardPadding = "none" | "sm" | "md";

const variants: Record<CardVariant, string> = {
  panel: "bg-white text-ink ink-border shadow-ink",
  done: "bg-together-bg text-ink ink-border shadow-done",
  dark: "bg-ink text-cream ink-border shadow-coral",
  lagoon: "bg-lagoon halftone-light text-white ink-border shadow-ink",
  studio: "bg-studio halftone-light text-white ink-border-thick shadow-ink-lg",
  caution: "bg-caption text-ink ink-border -rotate-1",
};

const paddings: Record<CardPadding, string> = {
  none: "",
  sm: "p-2.5",
  md: "p-4",
};

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  variant?: CardVariant;
  padding?: CardPadding;
  /** Slight alternating tilt for a hand-drawn comic feel (pass the list index). */
  tiltIndex?: number;
  children?: ReactNode;
}

export function Card({ as: Tag = "div", variant = "panel", padding = "md", tiltIndex, className, ...rest }: CardProps) {
  const tilt = tiltIndex === undefined
    ? ""
    : tiltIndex % 2
      ? "rotate-[0.6deg]"
      : "-rotate-[0.6deg]";
  
  return <Tag className={cn("rounded-panel", variants[variant], paddings[padding], tilt, className)} {...rest} />;
}

/** Optional heading row inside a card: comic label left, meta right. */
export function CardHeader({ title, meta, icon, className }: { title: ReactNode; meta?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <div className="flex items-center gap-2 font-display text-lg tracking-wider">
        {icon}
        {title}
      </div>
      {meta && <span className="text-xs font-bold opacity-80">{meta}</span>}
    </div>
  );
}
