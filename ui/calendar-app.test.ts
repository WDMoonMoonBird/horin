import { describe, expect, it } from "vitest";
import type { Config } from "./api";
import { openInLabel, validEventUrl } from "./calendar-app";

const cfg = (name: string, url: string) => ({ app: { open_events_in: { name, url } } }) as Config;

describe("openInLabel", () => {
  it("names Calendar unless another app has a URL", () => {
    expect(openInLabel(cfg("", ""))).toBe("Open in Calendar");
    expect(openInLabel(cfg("BusyCal", ""))).toBe("Open in Calendar");
    expect(openInLabel(cfg("BusyCal", "busycalevent://date/{date}"))).toBe("Open in BusyCal");
    expect(openInLabel(cfg("", "busycalevent://date/{date}"))).toBe("Open in Calendar App");
  });
});

describe("validEventUrl", () => {
  it("takes app URLs only", () => {
    expect(validEventUrl("")).toBe(true);
    expect(validEventUrl("busycalevent://find/{calendar}/{title}/{date}")).toBe(true);
    expect(validEventUrl("BusyCal")).toBe(false);
    expect(validEventUrl("/Applications/BusyCal.app")).toBe(false);
    expect(validEventUrl("file:///etc")).toBe(false);
    expect(validEventUrl("{title}:x")).toBe(false);
  });
});
