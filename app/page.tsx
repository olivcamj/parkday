// "Now" screen: the shortest live waits for the selected park, plus the next good show.
// Live: park toggle (store) and "Go now" (/api/waits).
// SAMPLE DATA still: the clock in the header and the show card (to come from /api/shows).
import { Header, PageBody, Section, Card, CaptionBox, ParkToggle, GoNowList, buttonClasses } from "@/components";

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
        <ParkToggle />
      </Header>

      <PageBody>
        <Section title="Go now" meta={<CaptionBox size="sm" className="rotate-[-2deg]">SHORTEST WAITS NOW!</CaptionBox>}>
          <GoNowList />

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
