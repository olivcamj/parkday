// "Now" screen: example composition of the shared components.
// SAMPLE DATA below: replace with the store + /api/waits + /api/shows.
import { Header, PageBody, Section, Card, StatusBadge, CaptionBox, buttonClasses, type Status } from "@/components";

const goNow: { name: string; wait: number; usual: number; walk: string; status: Status; statusLabel?: string }[] = [
  { name: "Skull Island: Reign of Kong", wait: 20, usual: 40, walk: "3 min walk", status: "together" },
  { name: "Forbidden Journey", wait: 35, usual: 60, walk: "right here", status: "check", statusLabel: 'Check height · 48"' },
  { name: "VelociCoaster", wait: 45, usual: 75, walk: "4 min walk", status: "swap", statusLabel: "Child Swap · take turns" },
];

export default function NowPage() {
  return (
    <>
      <Header
        title={
          <>
            Park <span className="text-coral">Day</span>
          </>
        }
        right={<span className="rotate-2 rounded-md bg-ink px-3 py-1 font-display text-lg tracking-wider text-sunshine">1:02 PM</span>}
      >
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 ink-border shadow-ink" role="group" aria-label="Park">
          {/* Becomes a client ParkToggle bound to the store */}
          <button aria-pressed="true" className="h-11 rounded-lg bg-lagoon text-[15px] font-extrabold text-white">Islands of Adventure</button>
          <button aria-pressed="false" className="h-11 rounded-lg text-[15px] font-extrabold text-studio">Universal Studios</button>
        </div>
      </Header>

      <PageBody>
        <Section title="Go now" meta={<CaptionBox size="sm" className="rotate-[-2deg]">SHORTER THAN USUAL!</CaptionBox>}>
          {goNow.map((r, i) => (
            <Card key={r.name} padding="sm" className="flex items-center gap-3.5">
              <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-panel bg-coral text-white ink-border ${i % 2 ? "rotate-3" : "-rotate-3"}`}>
                <span className="font-display text-3xl leading-none">{r.wait}</span>
                <span className="-mt-2 text-[11px] font-extrabold">MIN</span>
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-base font-extrabold">{r.name}</span>
                <span className="text-[13px] font-bold text-slate">
                  Usually {r.usual} · {r.walk}
                </span>
                <StatusBadge status={r.status} label={r.statusLabel} className="self-start" />
              </div>
            </Card>
          ))}
          <Card variant="lagoon" padding="sm" className="flex flex-col gap-0.5">
            <span className="text-[15px] font-extrabold">Grinchmas show at 1:15</span>
            <span className="text-[13px] font-bold opacity-90">Seuss Landing · 6 min · sit for 30</span>
            <a href="https://apps.apple.com/us/app/id878217080" className="mt-1 text-[13px] font-extrabold text-white underline">
              Confirm time in Universal app
            </a>
          </Card>
          <a href="/quest" className={buttonClasses({ variant: "kid", size: "lg", fullWidth: true })}>
            OPEN RIDE QUEST
          </a>
        </Section>
      </PageBody>
    </>
  );
}
