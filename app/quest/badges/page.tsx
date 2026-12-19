// Holo badge cards: tilt or drag to make the foil shine, tap to flip. Opened from the Quest screen's badges.

import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgeCollection, ComicLoader } from "@/components";

export const metadata: Metadata = { title: "Badge collection · Park Day" };

export default function BadgesPage() {
  return (
    // BadgeCollection reads ?card= from the URL, which isn't known while the page is prerendered.
    <Suspense fallback={<ComicLoader messages={["Comet is shining your cards"]} />}>
      <BadgeCollection />
    </Suspense>
  );
}
