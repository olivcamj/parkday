import { describe, expect, it } from "vitest";
import { COMIC_STYLES, applyFilters, cssFilterFor, wrapWords } from "./comic-styles";

describe("cssFilterFor", () => {
  it("writes the filters in order", () => {
    expect(cssFilterFor(COMIC_STYLES[0])).toBe("contrast(1.35) saturate(1.5)");
    expect(cssFilterFor(COMIC_STYLES[2])).toBe("grayscale(1) contrast(1.8)");
  });
});

describe("applyFilters", () => {
  it("turns color gray with grayscale(1) and keeps alpha", () => {
    const pixels = new Uint8ClampedArray([200, 100, 50, 128]);

    applyFilters(pixels, [{ kind: "grayscale", amount: 1 }]);

    expect(pixels[0]).toBe(pixels[1]);
    expect(pixels[1]).toBe(pixels[2]);
    expect(pixels[3]).toBe(128);
  });

  it("pushes values away from the middle with contrast and clamps at 0-255", () => {
    const pixels = new Uint8ClampedArray([100, 200, 250, 255]);

    applyFilters(pixels, [{ kind: "contrast", amount: 2 }]);

    expect(Array.from(pixels)).toEqual([72, 255, 255, 255]);
  });

  it("brightens with brightness", () => {
    const pixels = new Uint8ClampedArray([100, 100, 100, 255]);

    applyFilters(pixels, [{ kind: "brightness", amount: 1.5 }]);

    expect(pixels[0]).toBe(150);
  });
});

describe("wrapWords", () => {
  it("breaks text into lines no wider than the limit", () => {
    const measureByLetters = (line: string) => line.length;

    expect(wrapWords("I SURVIVED GRINGOTTS TODAY", 12, measureByLetters)).toEqual(["I SURVIVED", "GRINGOTTS", "TODAY"]);
    expect(wrapWords("   ", 12, measureByLetters)).toEqual([]);
  });
});
