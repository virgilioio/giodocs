import { describe, expect, it } from "vitest";
import {
  DEFAULT_APPEARANCE,
  isCustomAppearance,
  readAppearance,
  shouldCarryOver,
} from "./page-appearance";

describe("page appearance", () => {
  it("reads what the database accepts, filling in the defaults", () => {
    expect(readAppearance(null)).toBeNull();
    expect(readAppearance("serif")).toBeNull();
    expect(readAppearance({ font: "serif", small: true })).toEqual({
      font: "serif",
      small: true,
      wide: false,
      locked: false,
    });
    expect(readAppearance({ font: "comic", wide: "yes" })).toEqual(DEFAULT_APPEARANCE);
  });

  it("knows a choice from the defaults", () => {
    expect(isCustomAppearance(null)).toBe(false);
    expect(isCustomAppearance(DEFAULT_APPEARANCE)).toBe(false);
    expect(isCustomAppearance({ ...DEFAULT_APPEARANCE, wide: true })).toBe(true);
  });

  it("carries a browser's old choice over once, by an editor, onto a page with none", () => {
    const local = { ...DEFAULT_APPEARANCE, small: true };
    expect(shouldCarryOver(null, local, true)).toBe(true);
    expect(shouldCarryOver(null, local, false)).toBe(false);
    expect(shouldCarryOver({ wide: true }, local, true)).toBe(false);
    expect(shouldCarryOver(null, DEFAULT_APPEARANCE, true)).toBe(false);
    expect(shouldCarryOver(null, null, true)).toBe(false);
  });
});
