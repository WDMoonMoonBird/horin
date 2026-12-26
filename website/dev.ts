// The dev server, with hot reload. `bun ./index.html …` alone would do, but it answers only
// /docs, while the pages link to /docs/ as the production server has it.
import home from "./index.html";
import docs from "./docs/index.html";
import cli from "./docs/cli/index.html";
import mcp from "./docs/mcp/index.html";

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  development: true,
  routes: {
    "/": home,
    "/docs": docs,
    "/docs/": docs,
    "/docs/cli": cli,
    "/docs/cli/": cli,
    "/docs/mcp": mcp,
    "/docs/mcp/": mcp,
    "/llms.txt": () => new Response(Bun.file(new URL("./llms.txt", import.meta.url))),
    "/llms-full.txt": () => new Response(Bun.file(new URL("./llms-full.txt", import.meta.url))),
  },
  fetch: () => new Response("Not found", { status: 404 }),
});

console.log(`horin website (dev): ${server.url}`);
