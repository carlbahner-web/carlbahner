/* The holes the 19 Dec 2026 accessibility round found in this repo (its key sites-pile), made to happen again on the real
   page. Carl: "Yes, a test with every fix" (8 Nov 2026). Fails if one comes back.

   1. The keyboard lit a thing but left its word on the wall at 18%, where a mouse over it brings the word up full. A
      thing with the keyboard's focus ring (:focus-visible) now brings its word up as a hover does; the 18% until hovered
      stays for the mouse ("like 18% until hovered", Carl, 8 Nov 2026).
   2. The open card (#win, a dialog) had no name for a screen reader. It is named by its title, or by its wall word when
      it has no title.
   3. Every page says its language (lang="en").

   Run from the repo root:
     node tests/holes-dec19.mjs */
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { serve, root } from "./serve.mjs";

const { server, url } = serve();
const browser = await chromium.launch();
const problems = [];
const expect = (ok, what) => ok || problems.push(what);

for (const f of ["index.html", "404.html"]) expect(/<html[^>]*\blang="en"/.test(readFileSync(`${root}/${f}`, "utf8")), `3. ${f} does not say its language`);

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.goto(url + "?letter=0&intro=1");
await p.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 240000 });
await p.waitForTimeout(3000);
await p.mouse.move(2, 2); // the pointer off every thing
await p.waitForTimeout(1500);
const words = () => p.evaluate(() => window.__nav.words());
const quiet = await words();
expect(quiet.level > 0 && quiet.level < 1 && quiet.hot === null, "1. the words are not quiet with nothing hovered (the test can't start): " + JSON.stringify(quiet));

// the keyboard: Tab past the menu (src/menu.mjs) to the first thing in the room
for (let i = 0; i < 12 && !(await p.evaluate(() => !!document.activeElement?.closest("#things"))); i++) await p.keyboard.press("Tab");
await p.waitForTimeout(1500);
const lit = await p.evaluate(() => ({ label: document.activeElement?.getAttribute("aria-label"), visible: document.activeElement?.matches(":focus-visible") }));
const byKeys = await words();
console.log("quiet:", JSON.stringify(quiet), "tabbed to:", JSON.stringify(lit), "words:", JSON.stringify(byKeys));
expect(lit.visible && byKeys.hot, `1. the keyboard's thing (${lit.label}) leaves its word on the wall quiet: ` + JSON.stringify(byKeys));

// and opening it: Enter, then the card's name
await p.keyboard.press("Enter");
await p.waitForFunction(() => !document.querySelector("#win").hidden, null, { timeout: 60000 });
await p.waitForTimeout(3000);
const named = await p.evaluate(() => {
  const w = document.querySelector("#win"),
    by = w.getAttribute("aria-labelledby");
  return { label: w.getAttribute("aria-label"), by, byText: by ? document.getElementById(by)?.textContent : null };
});
const snap = await p.accessibility?.snapshot?.().catch(() => null);
const dialog = (function find(n) { if (!n) return null; if (n.role === "dialog") return n; for (const c of n.children || []) { const f = find(c); if (f) return f; } return null; })(snap);
console.log("open card:", JSON.stringify(named), "dialog in the tree:", JSON.stringify(dialog && { role: dialog.role, name: dialog.name }));
expect((named.label || named.byText || "").trim(), "2. the open card has no name for a screen reader: " + JSON.stringify(named));

expect(!errors.length, "the page threw: " + errors.join("; "));
await browser.close();
server.close();
if (problems.length) {
  console.log("HOLES:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("no holes");
