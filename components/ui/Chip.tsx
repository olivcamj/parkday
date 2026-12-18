import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  /** "filter" = rounded pill (Rides filters); "option" = squarer tile (SFX / style pickers). */
  shape?: "filter" | "option";
}

/** Toggleable chip. Announces its state with aria-pressed. */
export function Chip({ selected = false, shape = "filter", className, type = "button", ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-11 items-center justify-center px-3.5 ink-border press",
        shape === "filter" ? "rounded-full text-[13px] font-extrabold" : "rounded-lg font-display text-[17px] tracking-wider",
        !selected && "bg-white text-ink shadow-ink-sm",
        selected && shape === "filter" && "bg-ink text-sunshine",
        selected && shape === "option" && "bg-sunshine text-ink -rotate-3 shadow-ink-sm",
        className,
      )}
      {...rest}
    />
  );
}
