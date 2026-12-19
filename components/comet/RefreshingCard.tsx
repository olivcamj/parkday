import { CometSpinner } from "./CometSpinner";

/**
 * Small loader card: "GETTING FRESH WAIT TIMES!" with the time of the last update.
 * Shown while new waits load on top of a saved copy, so the list underneath stays usable.
 */
export function RefreshingCard({ title = "GETTING FRESH WAIT TIMES!", lastUpdate }: { title?: string; lastUpdate?: string | null }) {
  return (
    <div className="flex items-center gap-3 rounded-panel bg-cream px-3.5 py-2.5 ink-border-thick shadow-ink-lg">
      <CometSpinner size="sm" label={title} />
      <div className="flex flex-col">
        <span className="font-display text-[19px] tracking-wider">{title}</span>
        {lastUpdate && <span className="text-[13px] font-bold text-slate">Last update {lastUpdate}</span>}
      </div>
    </div>
  );
}
