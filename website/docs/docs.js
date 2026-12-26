import "../theme.js";

const nav = document.querySelector(".docs-nav");
const links = new Map([...nav.querySelectorAll("a")].map((a) => [a.hash.slice(1), a]));

// The section list is a closed menu on narrow screens and always open beside the text.
const narrow = matchMedia("(max-width: 860px)");
const fold = () => (nav.open = !narrow.matches);
narrow.addEventListener("change", fold);
fold();
nav.addEventListener("click", (e) => {
  if (narrow.matches && e.target.closest("a")) nav.open = false;
});

// Marks the section being read: the last one whose heading passed the top of the window.
const headings = [...links.keys()].map((id) => document.getElementById(id));
let current = null;
function mark() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const passed = headings.filter((h) => h.getBoundingClientRect().top < 120);
  const id = (atEnd ? headings.at(-1) : (passed.at(-1) ?? headings[0])).id;
  if (id === current) return;
  links.get(current)?.removeAttribute("aria-current");
  current = id;
  const a = links.get(id);
  a.setAttribute("aria-current", "true");
  // Keeps the marked link in sight in a long list, without moving the page.
  if (!narrow.matches) {
    const box = nav.getBoundingClientRect();
    const r = a.getBoundingClientRect();
    if (r.top < box.top + 40 || r.bottom > box.bottom - 40) nav.scrollTop += r.top - box.top - box.height / 2;
  }
}
let queued = false;
addEventListener("scroll", () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    mark();
  });
}, { passive: true });
mark();

// A link to each heading, shown on hover.
for (const h of document.querySelectorAll(".docs-main :is(h2, h3)[id]")) {
  const a = document.createElement("a");
  a.className = "d-anchor";
  a.href = `#${h.id}`;
  a.textContent = "#";
  a.ariaLabel = "Link to this section";
  h.append(a);
}

for (const pre of document.querySelectorAll(".docs-main pre")) {
  const box = document.createElement("div");
  box.className = "d-code";
  pre.replaceWith(box);
  const b = document.createElement("button");
  b.className = "d-copy";
  b.type = "button";
  b.textContent = "Copy";
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      b.textContent = "Copied";
    } catch {
      b.textContent = "Failed";
    }
    setTimeout(() => (b.textContent = "Copy"), 1500);
  });
  box.append(pre, b);
}
