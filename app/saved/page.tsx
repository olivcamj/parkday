// "Saved spots" screen: where we parked, lockers, and where to meet if the group gets split up.
// Everything is kept on the phone (store -> localStorage), so it works with no signal.

import { Header, PageBody, SavedSpots } from "@/components";

export default function SavedPage() {
  return (
    <>
      <Header title="Saved spots" />

      <PageBody>
        <SavedSpots />
      </PageBody>
    </>
  );
}
