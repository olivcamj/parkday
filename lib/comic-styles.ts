// Photo booth comic styles. The same numbers drive the on-screen preview (CSS filter) and the saved panel
// (pixel by pixel on a canvas), so what you see is what gets saved. Pure: no DOM.

export type FilterStep =
  | { kind: "contrast"; amount: number }
  | { kind: "saturate"; amount: number }
  | { kind: "brightness"; amount: number }
  | { kind: "grayscale"; amount: number };

export interface ComicStyle {
  id: "classic" | "pop-art" | "noir";
  name: string;
  filters: FilterStep[];                        // applied in order, like a CSS filter list
  dotColor: string;                             // halftone dots on top (multiplied)
  tint: string | null;                          // color wash on top; null = none
  tintBlend: "multiply" | "screen" | "normal";
}

export const COMIC_STYLES: ComicStyle[] = [
  {
    id: "classic",
    name: "CLASSIC",
    filters: [{ kind: "contrast", amount: 1.35 }, { kind: "saturate", amount: 1.5 }],
    dotColor: "rgba(27, 31, 59, 0.28)",
    tint: null,
    tintBlend: "normal",
  },
  {
    id: "pop-art",
    name: "POP ART",
    filters: [{ kind: "contrast", amount: 1.6 }, { kind: "saturate", amount: 2.2 }, { kind: "brightness", amount: 1.05 }],
    dotColor: "rgba(232, 70, 58, 0.35)",
    tint: "rgba(255, 201, 60, 0.25)",
    tintBlend: "multiply",
  },
  {
    id: "noir",
    name: "NOIR",
    filters: [{ kind: "grayscale", amount: 1 }, { kind: "contrast", amount: 1.8 }],
    dotColor: "rgba(0, 0, 0, 0.35)",
    tint: "rgba(75, 79, 168, 0.25)",
    tintBlend: "screen",
  },
];

export const SOUND_EFFECT_CHOICES = ["KA-POW!", "SPLASH!", "WHOA!", "EEEEK!", "ZOOM!"];

export const MAX_BUBBLE_LETTERS = 40;

/** "contrast(1.35) saturate(1.5)" for the preview. */
export function cssFilterFor(style: ComicStyle): string {
  return style.filters.map((step) => `${step.kind}(${step.amount})`).join(" ");
}

function clampColor(value: number): number {
  return Math.max(0, Math.min(255, value));
}

// Same luminance weights CSS uses for saturate() and grayscale().
function luminance(red: number, green: number, blue: number): number {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Applies the style's filters to RGBA pixels in place (the data from canvas getImageData).
 * Done by hand because Safari's canvas ignores context.filter.
 */
export function applyFilters(pixels: Uint8ClampedArray, filters: FilterStep[]): void {
  for (let index = 0; index < pixels.length; index += 4) {
    let red = pixels[index];
    let green = pixels[index + 1];
    let blue = pixels[index + 2];

    for (const step of filters) {
      if (step.kind === "contrast") {
        red = (red - 128) * step.amount + 128;
        green = (green - 128) * step.amount + 128;
        blue = (blue - 128) * step.amount + 128;
      } else if (step.kind === "brightness") {
        red *= step.amount;
        green *= step.amount;
        blue *= step.amount;
      } else {
        // saturate(0) is the same as grayscale(1), so both mix toward the gray value.
        const gray = luminance(red, green, blue);
        const keepColor = step.kind === "saturate" ? step.amount : 1 - step.amount;

        red = gray + (red - gray) * keepColor;
        green = gray + (green - gray) * keepColor;
        blue = gray + (blue - gray) * keepColor;
      }

      red = clampColor(red);
      green = clampColor(green);
      blue = clampColor(blue);
    }

    pixels[index] = red;
    pixels[index + 1] = green;
    pixels[index + 2] = blue;
  }
}

/** Splits bubble text into lines that fit, using a measuring function (canvas measureText in the app). */
export function wrapWords(text: string, maxWidth: number, measureWidth: (line: string) => number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;

    if (currentLine && measureWidth(candidate) > maxWidth) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = candidate;
    }
  }

  if (currentLine) lines.push(currentLine);

  return lines;
}
