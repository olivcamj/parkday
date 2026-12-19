"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useParkDay, useParkDayLoaded } from "@/lib/park-day-store";

type Tab = { href: string; label: string; icon: string; activeClass: string; filledIcon?: boolean };

const TABS: Tab[] = [
  { href: "/", label: "Now", icon: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2", activeClass: "text-coral" },
  { href: "/quest", label: "Quest", icon: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z", activeClass: "text-studio", filledIcon: true },
  { href: "/rides", label: "Rides", icon: "M4 6h16M4 12h16M4 18h10", activeClass: "text-coral" },
  { href: "/saved", label: "Saved", icon: "M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 100 5 2.5 2.5 0 000-5z", activeClass: "text-coral" },
];

/** Left-to-right order; CometZoom uses it to pick the swoop direction. */
export const TAB_ORDER = TABS.map((t) => t.href);

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function TabBar() {
  const pathname = usePathname();
  const hasLoadedStore = useParkDayLoaded();
  const hasUnseenQuestProgress = useParkDay((state) => state.hasUnseenQuestProgress);

  // The dot shows new Ride Quest progress (a ride or side quest marked done) until the Quest screen is opened.
  const badgeOnQuest = hasLoadedStore && hasUnseenQuestProgress;
  return (
    <nav aria-label="Main" className="grid grid-cols-4 border-t-[3px] border-ink bg-white px-2 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-xs font-extrabold no-underline", active ? t.activeClass : "text-slate")}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill={active && t.filledIcon ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={t.icon} />
            </svg>
            {t.label}
            {t.href === "/quest" && badgeOnQuest && (
              <span className="absolute right-[28%] top-0.5 h-3 w-3 rounded-full bg-coral ink-border" aria-label="New quest progress" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
