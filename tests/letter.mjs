/* THE WELCOME LETTER (src/letter.mjs), on a phone upright, a phone on its side and a laptop: it unfolds once the flyover
   has landed, says his words and no others, fits the room, keeps every click from the room until its button, and its
   button folds it away and gives the room back. A link straight to a page gets none. The tests' browser gets the letter
   only when it asks (`?letter=1`), so this is the one test that sees it.
   Run from the repo root:
     node tests/letter.mjs [outdir]        pictures of each go to tests/out */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { serve, root } from "./serve.mjs";

const out = process.argv[2] || join(root, "tests", "out");
await mkdir(out, { recursive: true });
const { server, url } = serve();
const browser = await chromium.launch();
const fails = [];
const check = (ok, what) => ok || fails.push(what);
// his words, 10 Dec 2026, as the letter must show them
const WORDS = [
  "Are YOU my people?",
  "I love love LOVE working with artists and producers who geek out over:",
  "Vocals that get STUCK IN YOUR HEAD",
  "Drums that make you PHYSICALLY UNABLE TO SIT STILL",
  "Those little nerdy SONIC EASTER EGGS that only your superfans notice",
  "If you’re nodding along right now, take a look around… and I promise I won’t make you sound like everyone else.",
  "PS click on everything",
  "but click this first",
];
const SHAPES = {
  upright: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  side: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  laptop: { viewport: { width: 1440, height: 900 } },
};
for (const [name, shape] of Object.entries(SHAPES)) {
  const ctx = await browser.newContext(shape);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fails.push(`${name}: page error: ${e.message}`));
  await page.goto(url + "?letter=1&openms=400");
  await page.waitForSelector("body.loaded", { timeout: 300000 });
  await page.waitForSelector("#letter", { timeout: 120000 });
  // unfolded: the real card in sight again
  await page.waitForFunction(() => document.querySelector("#letter").style.opacity !== "0", null, { timeout: 60000 });
  await page.screenshot({ path: join(out, `letter-${name}.png`) });
  const said = await page.evaluate(() => [...document.querySelectorAll("#letter h2, #letter p, #letter li, #letter button")].map((e) => e.textContent));
  check(JSON.stringify(said) === JSON.stringify(WORDS), `${name}: the letter's words are not his: ${JSON.stringify(said)}`);
  const box = await page.evaluate(() => {
    const r = document.querySelector("#letter").getBoundingClientRect(),
      s = document.querySelector("#stage").getBoundingClientRect(),
      i = document.querySelector("#letter .sign");
    return { inside: r.left >= s.left && r.top >= s.top && r.right <= s.right && r.bottom <= s.bottom, signed: i.complete && i.naturalWidth > 0 };
  });
  check(box.inside, `${name}: the letter runs past the room's edge`);
  check(box.signed, `${name}: his signature did not load`);
  // a press on the room beside the letter opens nothing
  const vp = shape.viewport;
  await page.mouse.click(vp.width / 2, name === "upright" ? 40 : vp.height - 30);
  await page.mouse.click(30, vp.height / 2);
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => !!document.querySelector("#letter") && document.querySelector("#win").hidden && !document.body.classList.contains("win-open")), `${name}: the room took a click under the letter`);
  // its button folds it away
  await page.click("#letter button");
  await page.waitForSelector("#letter", { state: "detached", timeout: 60000 }).catch(() => fails.push(`${name}: the button did not put the letter away`));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, `letter-${name}-after.png`) });
  await ctx.close();
}
// a link straight to a page: no letter
{
  const ctx = await browser.newContext(SHAPES.laptop);
  const page = await ctx.newPage();
  await page.goto(url + "?letter=1#contact");
  await page.waitForSelector("body.loaded", { timeout: 300000 });
  await page.waitForTimeout(3000);
  check(!(await page.$("#letter")), "a link straight to a page got the letter");
  await ctx.close();
}
await browser.close();
server.close();
if (fails.length) {
  console.error(fails.join("\n"));
  process.exit(1);
}
console.log("the welcome letter: ok");
