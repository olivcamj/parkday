// "Ride Quest" screen (kid view): stars, badges, 10 rides to mark off, and secret side quests.
// Progress is kept on the phone (store -> localStorage).

import type { Metadata } from "next";
import { QuestScreen } from "@/components";

export const metadata: Metadata = { title: "Ride Quest · Park Day" };

export default function QuestPage() {
  return <QuestScreen />;
}
