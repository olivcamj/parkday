import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Narrator box: "CHAPTER 4 · THE QUEST CONTINUES", "MEANWHILE, BACK AT THE PARK..." */
export function CaptionBox({
  children,
  tone = "yellow",
  size = "md",
  tilt = true,
  className,
}: {
  children: ReactNode;
  tone?: "yellow" | "ink";
  size?: "sm" | "md" | "lg";
  tilt?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-block self-start font-display tracking-wider ink-border",
        tone === "yellow" ? "bg-caption text-ink" : "bg-ink text-sunshine",
        size === "sm" && "px-2 py-px text-[15px]",
        size === "md" && "px-2.5 py-0.5 text-base",
        size === "lg" && "px-3.5 py-1 text-[22px] ink-border-thick shadow-ink-lg",
        tilt && "-rotate-[1.5deg]",
        className,
      )}
    >
      {children}
    </div>
  );
}
