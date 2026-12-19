import type { QuestIconName } from "@/lib/quest";

// 24x24 line icons for the side quests.
const ICON_PATHS: Record<QuestIconName, string> = {
  tree: "M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-4 0M12 7c2-4 6-3 4 0",
  star: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  snow: "M12 2v20M4 7l16 10M20 7L4 17",
  wave: "M7 11V6a1.5 1.5 0 013 0v5M10 10V4.5a1.5 1.5 0 013 0V10M13 10V5.5a1.5 1.5 0 013 0V12M16 9.5a1.5 1.5 0 013 0V14a7 7 0 01-12.5 4.3L4 15a1.5 1.5 0 012.3-2L7 14",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
  fire: "M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-2 4-3 5-1-2-2-3-2-5-3 3-5 6-5 10 0 4 3 7 7 7z",
  bus: "M5 3h14v15H5zM5 9h14M5 13h14M8 21v-3M16 21v-3",
  note: "M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zM20 16a3 3 0 11-3-3 3 3 0 013 3z",
};

/** Draws a line icon from a name (side quests) or a raw path (badges). */
export function QuestIcon({
  name,
  path,
  size = 18,
  color = "currentColor",
  strokeWidth = 2.4,
}: {
  name?: QuestIconName;
  path?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const iconPath = path ?? (name ? ICON_PATHS[name] : "");

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPath} />
    </svg>
  );
}

export const STAR_PATH = ICON_PATHS.star;

/** Filled star, used for the stars count, trail dots and rarity. */
export function FilledStar({ size = 18, color = "var(--color-ink)", stroke }: { size?: number; color?: string; stroke?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={stroke} strokeWidth={stroke ? 2 : undefined} aria-hidden="true">
      <path d={STAR_PATH} />
    </svg>
  );
}
