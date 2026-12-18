import type { ReactNode } from "react";
import { ComicTitle } from "@/components/comic/ComicTitle";
import { CaptionBox } from "@/components/comic/CaptionBox";
import { cn } from "@/lib/cn";

/**
 * Top section of every screen.
 * - variant "plain": cream background, title + optional right slot (Now, Rides, Saved)
 * - variant "panel": inked indigo comic panel with halftone (Quest); put Comet + bubble in `children`
 */
export function Header({
  title,
  caption,
  right,
  children,
  variant = "plain",
  className,
}: {
  title: ReactNode;
  caption?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
  variant?: "plain" | "panel";
  className?: string;
}) {
  const titleRow = (
    <div className="flex items-center justify-between gap-3">
      <ComicTitle size={variant === "panel" ? "xl" : "lg"}>{title}</ComicTitle>
      {right}
    </div>
  );

  if (variant === "panel") {
    return (
      <header className={cn("relative mx-3 mt-3 flex flex-col gap-2.5 overflow-hidden rounded-lg bg-studio p-3 halftone-light ink-border-thick shadow-ink-lg", className)}>
        {caption && <CaptionBox>{caption}</CaptionBox>}
        {children}
        {titleRow}
      </header>
    );
  }

  return (
    <header className={cn("flex flex-col gap-3 px-5 pt-5 pb-2", className)}>
      {caption && <CaptionBox size="sm">{caption}</CaptionBox>}
      {titleRow}
      {children}
    </header>
  );
}
