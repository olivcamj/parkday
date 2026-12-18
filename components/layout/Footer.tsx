import { TabBar } from "./TabBar";

/** Data credits required by both APIs' free-tier terms. Keep visible on every screen. */
export function Attribution({ asOf }: { asOf?: string }) {
  return (
    <p className="m-0 px-5 py-1.5 text-center text-xs font-bold text-slate">
      {asOf && <>Waits as of {asOf} · </>}
      Powered by{" "}
      <a href="https://queue-times.com/" className="text-ink underline">
        Queue-Times.com
      </a>{" "}
      and{" "}
      <a href="https://themeparks.wiki/" className="text-ink underline">
        ThemeParks.wiki
      </a>
    </p>
  );
}

/** Bottom section: attribution + tab bar. Rendered once in the root layout. */
export function Footer({ asOf, badgeOnQuest }: { asOf?: string; badgeOnQuest?: boolean }) {
  return (
    <footer className="shrink-0">
      <Attribution asOf={asOf} />
      <TabBar badgeOnQuest={badgeOnQuest} />
    </footer>
  );
}
