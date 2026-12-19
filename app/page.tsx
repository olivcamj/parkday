// "Now" screen: the park clock, the shortest live waits for the selected park, and today's next shows.
// Live: park toggle (store), clock, "Go now" (/api/waits) and shows (/api/shows).
import Link from "next/link";
import {
  Header,
  PageBody,
  Section,
  CaptionBox,
  ParkToggle,
  ParkClock,
  GoNowList,
  UpcomingShows,
  buttonClasses,
} from "@/components";

export default function NowPage() {
  return (
    <>
      <Header
        title={
          <>
            Park <span className="text-coral">Day</span>
          </>
        }
        right={<ParkClock />}
      >
        <ParkToggle />
      </Header>

      <PageBody>
        <Section title="Go now" meta={<CaptionBox size="sm" className="rotate-[-2deg]">SHORTEST WAITS NOW!</CaptionBox>}>
          <GoNowList />

          <UpcomingShows />

          <Link href="/quest" className={buttonClasses({ variant: "kid", size: "lg", fullWidth: true })}>
            OPEN RIDE QUEST
          </Link>
        </Section>
      </PageBody>
    </>
  );
}
