// Draws a finished photo booth panel on a canvas: the photo in a comic style, halftone dots, a speech bubble,
// a sound-effect burst, and the caption. Matches the on-screen preview, which is laid out on a 354px square.

import { applyFilters, wrapWords, type ComicStyle } from "@/lib/comic-styles";

const PANEL_PIXELS = 720;
const PREVIEW_PIXELS = 354;
const SCALE = PANEL_PIXELS / PREVIEW_PIXELS; // preview px -> panel px

const INK = "#1b1f3b";
const CORAL = "#e8463a";
const CAPTION_YELLOW = "#ffe45c";

const BURST_PATH =
  "M95 2 L110 26 L140 8 L136 34 L182 28 L152 50 L186 66 L144 68 L156 94 L120 78 L104 96 L90 76 L62 94 L64 70 L18 80 L40 56 L2 44 L44 36 L24 10 L64 24 L72 2 L86 22 Z";

export interface ComicPanelContent {
  photo: string;       // data URL
  style: ComicStyle;
  bubbleText: string;
  soundEffect: string;
  caption: string;
}

/** The font family next/font set up for a CSS variable, e.g. "'Bangers', 'Bangers Fallback'". */
function fontFamilyFromVariable(variableName: string, fallback: string): string {
  const family = getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
  return family || fallback;
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Couldn't read the photo"));
    image.src = source;
  });
}

function roundedRectangle(context: CanvasRenderingContext2D, left: number, top: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.roundRect(left, top, width, height, radius);
}

/** Builds the panel and returns it as a JPEG data URL (about 100-150 KB). */
export async function renderComicPanel(content: ComicPanelContent): Promise<string> {
  const displayFont = fontFamilyFromVariable("--font-bangers", "Bangers, sans-serif");
  const bubbleFont = fontFamilyFromVariable("--font-shantell", "'Shantell Sans', sans-serif");

  // Make sure the comic fonts are ready before drawing text with them.
  await Promise.all([document.fonts.load(`40px ${displayFont}`), document.fonts.load(`800 32px ${bubbleFont}`)]);

  const canvas = document.createElement("canvas");
  canvas.width = PANEL_PIXELS;
  canvas.height = PANEL_PIXELS;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw the comic panel");

  // 1. The photo, cropped to fill the square (like object-fit: cover).
  const photo = await loadImage(content.photo);
  const coverScale = Math.max(PANEL_PIXELS / photo.width, PANEL_PIXELS / photo.height);
  const drawnWidth = photo.width * coverScale;
  const drawnHeight = photo.height * coverScale;
  context.drawImage(photo, (PANEL_PIXELS - drawnWidth) / 2, (PANEL_PIXELS - drawnHeight) / 2, drawnWidth, drawnHeight);

  // 2. The comic style's color filters.
  const imageData = context.getImageData(0, 0, PANEL_PIXELS, PANEL_PIXELS);
  applyFilters(imageData.data, content.style.filters);
  context.putImageData(imageData, 0, 0);

  // 3. Halftone dots (7px apart in the preview).
  context.globalCompositeOperation = "multiply";
  context.fillStyle = content.style.dotColor;
  const dotSpacing = 7 * SCALE;
  const dotRadius = 1.8 * SCALE;
  for (let dotY = dotSpacing / 2; dotY < PANEL_PIXELS; dotY += dotSpacing) {
    for (let dotX = dotSpacing / 2; dotX < PANEL_PIXELS; dotX += dotSpacing) {
      context.beginPath();
      context.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
      context.fill();
    }
  }

  // 4. Color wash.
  if (content.style.tint) {
    context.globalCompositeOperation = content.style.tintBlend === "normal" ? "source-over" : content.style.tintBlend;
    context.fillStyle = content.style.tint;
    context.fillRect(0, 0, PANEL_PIXELS, PANEL_PIXELS);
  }
  context.globalCompositeOperation = "source-over";

  drawSpeechBubble(context, content.bubbleText.trim().toUpperCase() || "...", bubbleFont);
  drawSoundEffect(context, content.soundEffect, displayFont);
  drawCaption(context, content.caption, displayFont);

  // 5. Ink frame.
  context.strokeStyle = INK;
  context.lineWidth = 4 * SCALE * 2; // half of it falls outside the canvas
  context.strokeRect(0, 0, PANEL_PIXELS, PANEL_PIXELS);

  return canvas.toDataURL("image/jpeg", 0.8);
}

function drawSpeechBubble(context: CanvasRenderingContext2D, text: string, bubbleFont: string) {
  const fontSize = 16 * SCALE;
  const lineHeight = fontSize * 1.25;
  const paddingX = 14 * SCALE;
  const paddingY = 8 * SCALE;
  const left = 14 * SCALE;
  const top = 14 * SCALE;
  const maxTextWidth = 220 * SCALE - paddingX * 2;

  context.font = `800 ${fontSize}px ${bubbleFont}`;
  const lines = wrapWords(text, maxTextWidth, (line) => context.measureText(line).width);
  const textWidth = Math.max(...lines.map((line) => context.measureText(line).width));
  const width = textWidth + paddingX * 2;
  const height = lines.length * lineHeight + paddingY * 2;

  context.lineWidth = 3 * SCALE;
  context.strokeStyle = INK;
  context.fillStyle = "#fff";
  context.lineJoin = "round";

  // Tail first, so the bubble covers where they join.
  const tailLeft = left + 34 * SCALE;
  const tailTop = top + height - 3 * SCALE;
  context.beginPath();
  context.moveTo(tailLeft, tailTop);
  context.lineTo(tailLeft + 24 * SCALE, tailTop);
  context.lineTo(tailLeft + 28 * SCALE, tailTop + 22 * SCALE);
  context.closePath();
  context.fill();
  context.stroke();

  roundedRectangle(context, left, top, width, height, 22 * SCALE);
  context.fill();
  context.stroke();

  // Cover the bubble's border where the tail joins.
  context.fillRect(tailLeft + 2 * SCALE, tailTop - 2 * SCALE, 21 * SCALE, 5 * SCALE);

  context.fillStyle = INK;
  context.textBaseline = "middle";
  lines.forEach((line, lineIndex) => {
    context.fillText(line, left + paddingX, top + paddingY + lineHeight * (lineIndex + 0.5));
  });
}

function drawSoundEffect(context: CanvasRenderingContext2D, word: string, displayFont: string) {
  const width = 170 * SCALE;
  const height = 100 * SCALE;
  const left = PANEL_PIXELS - width + 6 * SCALE;
  const top = PANEL_PIXELS - 34 * SCALE - height;

  context.save();
  context.translate(left + width / 2, top + height / 2);
  context.rotate((-6 * Math.PI) / 180);

  context.save();
  context.translate(-width / 2, -height / 2);
  context.scale(width / 190, height / 96);
  const burst = new Path2D(BURST_PATH);
  context.fillStyle = CAPTION_YELLOW;
  context.fill(burst);
  context.lineWidth = 3.5;
  context.strokeStyle = INK;
  context.lineJoin = "round";
  context.stroke(burst);
  context.restore();

  context.font = `${30 * SCALE}px ${displayFont}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = INK;
  context.fillText(word, 2 * SCALE, 2 * SCALE); // ink shadow
  context.fillStyle = CORAL;
  context.fillText(word, 0, 0);
  context.restore();
  context.textAlign = "start";
}

function drawCaption(context: CanvasRenderingContext2D, caption: string, displayFont: string) {
  const fontSize = 15 * SCALE;
  const paddingX = 10 * SCALE;
  const paddingY = 3 * SCALE;

  context.font = `${fontSize}px ${displayFont}`;
  const width = context.measureText(caption).width + paddingX * 2;
  const height = fontSize * 1.2 + paddingY * 2;
  const top = PANEL_PIXELS - height;

  context.fillStyle = CAPTION_YELLOW;
  context.fillRect(0, top, width, height);
  context.strokeStyle = INK;
  context.lineWidth = 3 * SCALE;
  context.beginPath();
  context.moveTo(0, top);
  context.lineTo(width, top);
  context.lineTo(width, PANEL_PIXELS);
  context.stroke();

  context.fillStyle = INK;
  context.textBaseline = "middle";
  context.fillText(caption, paddingX, top + height / 2);
}
