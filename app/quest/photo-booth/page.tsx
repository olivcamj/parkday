// Comic photo booth: turn a park photo into a comic panel and keep it in today's comic.

import type { Metadata } from "next";
import { PhotoBooth } from "@/components";

export const metadata: Metadata = { title: "Photo booth · Park Day" };

export default function PhotoBoothPage() {
  return <PhotoBooth />;
}
