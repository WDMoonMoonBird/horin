# horin website

Static landing page and docs, served and bundled with [Bun](https://bun.sh), in the style of the kayet,
nox and zora sites.

```sh
bun run dev       # dev server with hot reload (http://localhost:3000)
bun run build     # production build into dist/
bun run preview   # build, then serve dist/ (PORT env var, default 3000)
```

- `index.html`, `style.css`, `script.js`: the page. Colors are the app's built-in `horin`
  palette (SPEC.md §9); `theme.js` is the page's System / Light / Dark toggle.
- `docs/`: the docs pages: `/docs/` (setting up calendars, every setting), `/docs/mcp/` (AI agents)
  and `/docs/cli/` (the `horin` command), with their own `docs.css` on top of `style.css`. The top
  menu, the footer and the list of docs pages are copied into every page: change them all. Keep
  the settings in sync with SPEC.md §10, the tools with §11.3 and the commands with
  `docs/cli.md`. The search (`docs.js`) reads the text of all docs pages, so new sections and
  rows are found once they have an `id`. A new page also goes into `dev.ts` and the
  `build` script. The "after 0.7.1" labels
  mark settings that release doesn't have; remove them once a newer one is out.
- Look: minimal, on top of that palette, like the nox site: plain type, hairline borders (`--line`),
  one filled button, no feature cards, glows or scroll effects. The page stays short and links to
  the docs, and to SPEC.md for the shortcuts.
- The window preview is a mock of the week view drawn in HTML. `script.js` fills in the
  visitor's current week, the now line and the world clocks, and recolors it with the theme
  picked under it (`DARK` / `LIGHT` tables, from `themes/*.toml`). Keep its layout in step with
  the app (`ui/views`, `ui/sidebar.ts`) and the tables with the bundled themes.
- The menu bar mock sits on `wallpaper-light.svg` / `wallpaper-dark.svg`, picked by the page theme
  (`--wallpaper` in `style.css`).
- `llms.txt` (an [llmstxt.org](https://llmstxt.org) index) and `llms-full.txt` (features, MCP,
  CLI, shortcuts and config in plain text), `robots.txt` and `og.png` (the share image, from
  `promo/01-hero.png`) are copied into `dist/` as is. Keep the `llms` files in sync with
  `index.html`, the README and SPEC.md.
