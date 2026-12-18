import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Page title: Bangers, sunshine fill, ink outline. Renders a real <h1> by default. */
export function ComicTitle({
  children,
  as: Tag = "h1",
  size = "lg",
  className,
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  size?: "md" | "lg" | "xl";
  className?: string;
}) {
  return (
    <Tag
      className={cn(
        "m-0 font-display uppercase tracking-wider text-sunshine comic-outline",
        size === "md" && "text-[28px]",
        size === "lg" && "text-[36px]",
        size === "xl" && "text-[44px]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Section heading inside the body: plain ink Bangers with optional right-side meta. */
export function SectionHeading({ children, meta, className }: { children: ReactNode; meta?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between", className)}>
      <h2 className="m-0 text-[26px] uppercase">{children}</h2>
      {meta && <span className="font-bubble text-[13px] font-extrabold uppercase text-slate">{meta}</span>}
    </div>
  );
}
