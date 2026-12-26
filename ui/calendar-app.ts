// The app events open in outside horin (`[app] open_events_in`, SPEC.md §8.4): Calendar.app,
// or any app with a URL scheme. The core fills in and opens the URL.

import type { Config } from "./api";

/** "Open in Calendar", or the name of the app set instead. */
export function openInLabel(cfg: Config): string {
  const { name, url } = cfg.app.open_events_in;
  if (!url.trim()) return "Open in Calendar";
  return `Open in ${name.trim() || "Calendar App"}`;
}

/** Whether `url` can be the template: empty (Calendar.app) or a URL of an app, not a file. */
export function validEventUrl(url: string): boolean {
  return !url || (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^file:/i.test(url));
}
