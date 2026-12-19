// "Rides" screen: every ride in the selected park with its live wait and whether the party can ride together.
// Filter pills: All, All 3 together, Child Swap, Shortest wait. Tap the park name to switch parks.

import type { Metadata } from "next";
import { RidesScreen } from "@/components";

export const metadata: Metadata = { title: "Rides · Park Day" };

export default function RidesPage() {
  return <RidesScreen />;
}
