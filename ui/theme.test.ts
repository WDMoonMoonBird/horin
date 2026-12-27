import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyThemeColors, clearThemeColors } from "./theme";

describe("applyThemeColors", () => {
  const set = new Map<string, string>();

  beforeEach(() => {
    set.clear();
    const style = {
      setProperty: (key: string, value: string) => set.set(key, value),
      removeProperty: (key: string) => set.delete(key),
    };
    vi.stubGlobal("document", { documentElement: { style } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("takes the selected event's outline from the theme and drops it with the theme", () => {
    expect(applyThemeColors({ text: "#d8dee9", "selected-outline": "#81a1c1" })).toBe(0);
    expect(set.get("--selected-outline")).toBe("#81a1c1");
    applyThemeColors({ text: "#d8dee9" });
    expect(set.has("--selected-outline")).toBe(false);
    applyThemeColors({ "selected-outline": "#81a1c1" });
    clearThemeColors();
    expect(set.size).toBe(0);
  });

  it("skips unknown keys and values that aren't hex colors", () => {
    expect(applyThemeColors({ "hl-string": "#a3be8c", "selected-outline": "red" })).toBe(2);
    expect(set.size).toBe(0);
  });
});
