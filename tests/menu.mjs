/* The menu (src/menu.mjs), worked every way a visitor can: a word opens its page, pointing lights its thing, one card to
   the next by way of the room, a mind changed on the way, Back on the way, the CB home, the keyboard, a phone's list, a
   phone on its side, and out of sight under the welcome letter. Fails on a page error or a step that did not happen.
   Run from the repo root:
     node tests/menu.mjs [outdir] [only] */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { serve, root } from "./serve.mjs";

const out = process.argv[2] || join(root, "tests", "out", "menu");
const only = process.argv[3];
await mkdir(out, { recursive: true });
const { server, url } = serve();
const browser = await chromium.launch();
const problems = [];
const expect = (ok, what, got) => {
  console.log((ok ? "  ok    " : "  FAIL  ") + what + (ok || got === undefined ? "" : "  got " + JSON.stringify(got)));
  ok || problems.push(what);
};

async function open(name, { w, h, phone = false, reduced = true, query = "?open=none", hash = "" }, steps) {
  if (only && only !== name) return;
  console.log(name);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, reducedMotion: reduced ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);
  p.on("pageerror", (e) => expect(false, name + ": " + e.message));
  await p.goto(url + query + hash, { waitUntil: "commit" });
  await p.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 240000 });
  const at = () =>
    p.evaluate(() => ({
      hash: location.hash,
      open: !document.querySelector("#win").hidden && document.querySelector("#win").classList.contains("in"),
      title: document.querySelector("#win h2")?.textContent || "",
      here: document.querySelector(".menu-word[aria-current]")?.dataset.page || null,
      list: !document.querySelector("#menu-list").hidden,
      steps: history.state?.depth || 0,
    }));
  const word = (key) => p.locator(`.menu-words [data-page="${key}"]`);
  const landed = (hash) => p.waitForFunction((h) => location.hash === h && document.querySelector("#win").classList.contains("in"), hash);
  const closed = () => p.waitForFunction(() => !document.querySelector("#win").classList.contains("in") && !location.hash);
  const still = () => p.waitForFunction(() => !window.__nav.busy());
  const shot = (label) => p.screenshot({ path: join(out, `${name}-${label}.png`), timeout: 180000 });
  await steps({ p, at, word, landed, closed, still, shot }).catch((e) => expect(false, `${name}: ${e.message.split("\n")[0]}`));
  await ctx.close();
}
const menuIn = (p) => p.waitForFunction(() => document.body.classList.contains("menu-in"));

await open("laptop", { w: 1440, h: 800 }, async ({ p, at, word, landed, closed, shot }) => {
  await menuIn(p);
  await p.waitForTimeout(900);
  await shot("room");
  const fit = await p.evaluate(() => {
    const m = document.querySelector("#menu").getBoundingClientRect(),
      s = document.querySelector("#stage").getBoundingClientRect(),
      words = document.querySelector(".menu-words").getBoundingClientRect(),
      mid = (r) => (r.left + r.right) / 2,
      last = document.querySelector(".menu-words").lastElementChild.getBoundingClientRect();
    return { clear: m.bottom <= s.top + 0.5, middle: Math.abs(mid(words) - (s.left + s.right) / 2) < 2 && Math.abs((words.top + words.bottom) / 2 - s.top / 2) < 2, inside: last.right <= innerWidth, foot: s.bottom <= innerHeight };
  });
  expect(fit.clear && fit.middle && fit.inside && fit.foot, "the menu sits clear above the room, in the middle of the dark both ways, all six words on screen", fit);
  await word("portfolio").hover();
  await p.waitForFunction(() => window.__nav.glow().some((g) => g.startsWith("console")));
  expect((await p.evaluate(() => window.__nav.words().hot)) === "portfolio", "pointing at LISTEN lights the console and its word");
  await p.waitForTimeout(1500);
  await shot("pointing");
  await word("bio").click();
  await landed("#bio");
  expect((await at()).here === "bio", "ABOUT opens the bio and is the word marked");
  await word("contact").click();
  await landed("#contact");
  let s = await at();
  expect(s.here === "contact" && s.steps === 2, "CONTACT straight from the bio, a step of its own", s);
  await p.goBack();
  await landed("#bio");
  expect(true, "Back shows the bio again");
  await p.locator("#win .close").click();
  await closed();
  await p.waitForFunction(() => !document.querySelector(".menu-word[aria-current]")); // the room's next frame
  expect(true, "the X closes to the room, no word marked");
  await word("artists").click();
  await landed("#artists");
  await p.locator(".menu-cb").click();
  await closed();
  expect(true, "the CB goes back to the room");
});

await open("link", { w: 1440, h: 800, hash: "#bio" }, async ({ p, at, word, landed, closed }) => {
  await landed("#bio");
  await menuIn(p);
  await word("my-people").click();
  await landed("#my-people");
  await p.locator("#win .close").click();
  await closed();
  expect((await at()).open === false, "in by a link, across by the menu, the X still closes to the room");
});

await open("moving", { w: 1000, h: 620, reduced: false }, async ({ p, at, word, landed, closed, still }) => {
  await menuIn(p);
  await word("portfolio").click();
  await landed("#portfolio");
  await still().catch(() => {});
  // the camera passes through the whole room on its way from the console to the drum
  // both clicks in the page: this machine's software drawing can take longer between two than the flight lasts
  const press = (key) => p.evaluate((k) => document.querySelector(`.menu-words [data-page="${k}"]`).click(), key);
  await press("bio");
  const mid = await at();
  expect(!mid.open && mid.here === "bio" && mid.hash === "#bio", "the card leaves at once and the menu says where it is going", mid);
  const was = await p.evaluate(() => {
    const on = document.querySelector("#win").classList.contains("in");
    document.querySelector('.menu-words [data-page="contact"]').click();
    return { on, hash: location.hash };
  });
  await landed("#contact");
  await p.waitForTimeout(3000);
  let s = await at();
  expect(s.hash === "#contact" && s.here === "contact" && s.steps === (was.on ? 3 : 2), "a mind changed on the way lands on the new page alone" + (was.on ? " (too slow to catch it on the way)" : ""), s);
  await word("studioland").click();
  await p.goBack();
  await landed("#contact");
  await p.waitForTimeout(4500);
  s = await at();
  expect(s.open && s.hash === "#contact", "Back on the way shows the card it left, and nothing else lands after", s);
  await word("artists").click();
  await p.locator(".menu-cb").click();
  await closed();
  await p.waitForTimeout(4500);
  s = await at();
  expect(!s.open && !s.hash && s.here === null, "the CB on the way calls it off", s);
  await word("bio").click();
  await p.goBack();
  await p.waitForTimeout(4500);
  s = await at();
  expect(!s.open && !s.hash, "Back on the way in from the room goes home", s);
  // the X and straight on, before the history has walked back
  await word("bio").click();
  await landed("#bio");
  await p.evaluate(() => (document.querySelector("#win .close").click(), document.querySelector('.menu-words [data-page="contact"]').click()));
  await landed("#contact");
  await p.waitForTimeout(1500);
  s = await at();
  expect(s.open && s.hash === "#contact" && s.steps === 1, "a word pressed the moment a card closes keeps its address", s);
});

await open("keyboard", { w: 1440, h: 800 }, async ({ p, landed, at }) => {
  await menuIn(p);
  await p.keyboard.press("Tab");
  expect((await p.evaluate(() => document.activeElement.className)) === "menu-cb", "Tab lands on the menu first");
  await p.keyboard.press("Tab");
  await p.waitForFunction(() => window.__nav.glow().some((g) => g.startsWith("console")));
  await p.keyboard.press("Enter");
  await landed("#portfolio");
  const seen = [];
  for (let i = 0; i < 40; i++) {
    await p.keyboard.press("Tab");
    seen.push(await p.evaluate(() => document.activeElement.dataset?.page || (document.querySelector("#win").contains(document.activeElement) ? "card" : "out")));
  }
  expect(seen.includes("contact") && seen.includes("card") && !seen.includes("thing"), "with a card open, Tab goes round the card and the menu", [...new Set(seen)]);
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !location.hash);
  expect(!(await at()).open, "Escape closes");
});

await open("phone", { w: 390, h: 844, phone: true }, async ({ p, at, landed, shot }) => {
  await menuIn(p);
  await p.waitForTimeout(900);
  await shot("room");
  await p.locator(".menu-lines").tap();
  expect((await at()).list, "the lines open the list");
  await shot("list");
  const small = await p.evaluate(() => [...document.querySelectorAll("#menu-list button, #menu button")].filter((b) => b.offsetParent !== null || b.getClientRects().length).map((b) => b.getBoundingClientRect()).filter((r) => r.height < 44 || r.width < 44).length);
  expect(small === 0, "every button is a finger's size", small);
  await p.locator('#menu-list [data-page="my-people"]').tap();
  await landed("#my-people");
  const s = await at();
  expect(!s.list && s.here === "my-people", "YOU + ME puts the list away and opens", s);
  await p.waitForTimeout(1200);
  const foot = await p.evaluate(() => document.querySelector("#win").getBoundingClientRect().bottom - [...document.querySelectorAll("#win .words-button")].pop().getBoundingClientRect().bottom);
  expect(foot > 10, "HOLY MOLY is whole at the card's foot: the menu's row takes nothing off the cards", foot);
  await shot("card");
  await p.locator(".menu-lines").tap();
  await shot("list-with-a-card");
  await p.keyboard.press("Escape");
  const e = await at();
  expect(!e.list && e.open, "Escape puts the list away, not the card under it", e);
});

await open("phone-side", { w: 844, h: 390, phone: true }, async ({ p, at, landed, shot }) => {
  await menuIn(p);
  await p.waitForTimeout(900);
  await shot("room");
  const fit = await p.evaluate(() => {
    const s = document.querySelector("#stage").getBoundingClientRect();
    return { h: Math.round(s.height), clear: [".menu-cb", ".menu-lines"].every((q) => ((r) => r.right <= s.left + 0.5 || r.left >= s.right - 0.5)(document.querySelector(q).getBoundingClientRect())) };
  });
  expect(fit.h === 378 && fit.clear, "on its side the room keeps its height, the two buttons beside it", fit);
  await p.locator(".menu-lines").tap();
  await shot("list");
  const cut = await p.evaluate(() => [...document.querySelectorAll("#menu-list button")].filter((b) => ((r) => r.bottom > innerHeight || r.right > innerWidth)(b.getBoundingClientRect())).length);
  expect(cut === 0, "all six words are on the screen", cut);
  await p.locator('#menu-list [data-page="contact"]').tap();
  await landed("#contact");
  expect((await at()).here === "contact", "CONTACT opens");
});

await open("narrow", { w: 760, h: 700 }, async ({ p, shot }) => {
  await menuIn(p);
  await p.waitForTimeout(900);
  expect(await p.evaluate(() => document.querySelector(".menu-lines").getClientRects().length === 1 && !document.querySelector(".menu-words").getClientRects().length), "a narrow window has the lines, not cut words");
  await shot("room");
});

await open("letter", { w: 1440, h: 800, query: "?letter=1" }, async ({ p }) => {
  await p.waitForTimeout(3000);
  expect(!(await p.evaluate(() => document.body.classList.contains("menu-in"))), "no menu under the welcome letter");
  await p.getByRole("button", { name: /but click this first/i }).click();
  await menuIn(p);
  expect(true, "it comes in once the letter is put away");
});

await browser.close();
server.close();
if (problems.length) {
  console.error("\n" + problems.length + " problem(s):\n" + problems.join("\n"));
  process.exit(1);
}
console.log("\nThe menu held.");
