import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => undefined) }));
vi.mock("@tauri-apps/api/event", () => ({ listen: vi.fn(async () => () => {}) }));

import type { Account, Calendar, Config } from "./api";
import { Sidebar } from "./sidebar";
import { state } from "./state";

function calendar(id: string, account_id: string, over: Partial<Calendar> = {}): Calendar {
  return { id, title: id, color: "#f00", writable: true, visible: true, excluded: false, account_id, account: account_id, ...over };
}

describe("calendar groups", () => {
  const toast = vi.fn();
  let root: HTMLElement;
  let sidebar: Sidebar;
  const family = { name: "Family", calendars: ["a", "c"] };
  const work = { name: "Work", calendars: ["b", "c"] };
  const altClick = async (title: string) => {
    root.querySelector(`[title="${title}"]`)!.dispatchEvent(new MouseEvent("click", { altKey: true }));
    await new Promise((r) => setTimeout(r));
  };

  beforeEach(() => {
    toast.mockClear();
    state.cfg = { calendars: { hidden: ["c"], excluded: ["off"], default: "", busy_all_day: [] } } as unknown as Config;
    state.accounts = [
      { id: "one", title: "one", calendars: [calendar("a", "one"), calendar("b", "one")] },
      { id: "two", title: "two", calendars: [calendar("c", "two", { visible: false }), calendar("off", "two", { visible: false, excluded: true })] },
    ] as unknown as Account[];
    state.calendars = new Map(state.accounts.flatMap((a) => a.calendars.map((c) => [c.id, c] as const)));
    root = document.createElement("nav");
    sidebar = new Sidebar(root, { changed: () => {}, toast });
    sidebar.render();
  });

  it("shows exactly the group's calendars, and the previous set when chosen again", async () => {
    await sidebar.showGroup(family);
    expect(sidebar.visibleIds()).toEqual(["a", "c"]);
    expect(sidebar.showsGroup(family)).toBe(true);
    await sidebar.showGroup(family);
    expect(sidebar.visibleIds()).toEqual(["a", "b"]);
    expect(sidebar.showsGroup(family)).toBe(false);
  });

  it("goes back to the set before the first of several groups or solos", async () => {
    await sidebar.showGroup(family);
    await altClick("b");
    expect(sidebar.visibleIds()).toEqual(["b"]);
    await sidebar.showGroup(work);
    expect(sidebar.visibleIds()).toEqual(["b", "c"]);
    await sidebar.showGroup(work);
    expect(sidebar.visibleIds()).toEqual(["a", "b"]);
  });

  it("shows the group again when visibility changed in the meantime", async () => {
    await sidebar.showGroup(family);
    // Changed outside the sidebar, as the command palette or config.toml does.
    state.calendars.get("a")!.visible = false;
    await sidebar.showGroup(family);
    expect(sidebar.visibleIds()).toEqual(["a", "c"]);
    await sidebar.showGroup(family);
    expect(sidebar.visibleIds()).toEqual(["c"]);
  });

  it("skips missing and turned-off calendars, and never hides everything", async () => {
    await sidebar.showGroup({ name: "Mixed", calendars: ["b", "off", "gone"] });
    expect(sidebar.visibleIds()).toEqual(["b"]);
    await sidebar.showGroup({ name: "Old", calendars: ["off", "gone"] });
    expect(sidebar.visibleIds()).toEqual(["b"]);
    expect(toast).toHaveBeenCalledOnce();
  });

  it("restores the previous set on a second ⌥-click", async () => {
    await altClick("a");
    expect(sidebar.visibleIds()).toEqual(["a"]);
    await altClick("a");
    expect(sidebar.visibleIds()).toEqual(["a", "b"]);
  });
});
