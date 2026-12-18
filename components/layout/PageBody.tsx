import type { ReactNode } from "react";
import { SectionHeading } from "@/components/comic/ComicTitle";
import { cn } from "@/lib/cn";

/** Main scrolling area between Header and Footer. */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("flex flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3 pb-4", className)}>{children}</main>;
}

/** A titled group inside PageBody ("BADGES", "RIDES", "Go now"). */
export function Section({
  title,
  meta,
  children,
  className,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-2.5", className)}>
      <SectionHeading meta={meta}>{title}</SectionHeading>
      {children}
    </section>
  );
}
