// "Shake for a pick": Comet picks a ride all 3 can do together, ideally shorter than usual right now.

import type { Metadata } from "next";
import { ShakePick } from "@/components";

export const metadata: Metadata = { title: "Shake for a pick · Park Day" };

export default function ShakePage() {
  return <ShakePick />;
}
