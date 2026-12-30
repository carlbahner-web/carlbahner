/* THE CRATE (src/nav.mjs): the player's songs as records to flip through ("Build the crate one", Carl, 29 Dec 2026). Turns
   it every way a visitor can, plays from it, and fails if a record, a word or a song ends up where it shouldn't.
   Run from the repo root:
     node tests/crate.mjs [laptop|phone|side] */
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const { server, url } = serve();
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const problems = [];
const expect = (ok, what) => (console.log((ok ? "ok    " : "FAIL  ") + what), ok || problems.push(what));
const only = process.argv[2];
const SIZES = { laptop: [1280, 720, false], phone: [393, 720, true], side: [844, 390, true] };

async function run(name) {
  const [width, height, touch] = SIZES[name];
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(url + "#portfolio");
  await p.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 180000 });
  await p.waitForSelector(".crate-rack", { timeout: 30000 });
  await p.waitForTimeout(3000); // the card in
  const front = () => p.evaluate(() => [...document.querySelectorAll(".sleeve-pick")].findIndex((b) => b.classList.contains("front")));
  const box = (s) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, s);
  const playing = () => p.evaluate(() => { const a = document.querySelector("#win audio"); return !!a.src && !a.paused; });
  // the crate at rest: the front record square and in the middle of the rack
  const rest = () => p.waitForFunction(() => { const f = document.querySelector(".sleeve-pick.front"); return /^translate\(-?0(\.0+)?%, 0(\.0+)?%\) rotate\(-?0(\.0+)?deg\) scale\(1(\.0+)?\)$/.test(f.style.transform) || /^translate\(-?0px?%?.*\) rotate\(-?0deg\) scale\(1\)$/.test(f.style.transform); }, null, { timeout: 15000, polling: 100 });
  const tapNext = (label) => p.evaluate((l) => document.querySelector(`.crate-foot [aria-label=${l}]`).click(), label);

  // the title, the front cover whole, its song and the arrows, in view without scrolling
  const see = await p.evaluate(() => {
    const body = document.querySelector("#win .body").getBoundingClientRect(), win = document.querySelector("#win").getBoundingClientRect();
    const r = (s) => document.querySelector(s).getBoundingClientRect();
    return { foot: r(".crate-foot").bottom, cover: [r(".front .sleeve").top, r(".front .sleeve").height, r(".front .sleeve").width], sticker: [r(".front .sticker").bottom, r(".crate-foot").top], end: Math.min(body.bottom, win.bottom, innerHeight) };
  });
  expect(see.foot <= see.end + 1, `${name}: the song in front and the arrows are in view: ` + JSON.stringify(see));
  expect(Math.abs(see.cover[1] - see.cover[2]) < 2, `${name}: the cover is square: ` + see.cover.map(Math.round));

  // the arrows, all the way round, the card never changing height
  const seen = [], heights = new Set();
  for (let i = 0; i < 6; i++) {
    await tapNext("Next");
    await rest();
    seen.push(await front());
    heights.add(Math.round((await box("#win")).h));
    const words = await p.evaluate(() => [...document.querySelectorAll(".crate-song")].flatMap((e, i) => (getComputedStyle(e).visibility === "visible" && +e.style.opacity > 0.01 ? [i] : [])));
    if (words.length !== 1 || words[0] !== seen[i]) expect(false, `${name}: record ${seen[i]} in front shows the words of ${words}`);
  }
  expect(seen.join() === "1,2,3,4,5,0", `${name}: Next goes through all six and round: ` + seen);
  expect(heights.size === 1, `${name}: the card keeps its height: ` + [...heights]);
  await tapNext("Back");
  await rest();
  expect((await front()) === 5, `${name}: Back from the first is the last: ` + (await front()));
  await tapNext("Next");
  await rest();

  // a record at the side comes to the front, and nothing plays
  const side = await p.evaluate(() => {
    const r = document.querySelectorAll(".sleeve-pick")[1].getBoundingClientRect(), k = document.querySelector(".crate-rack").getBoundingClientRect();
    return [Math.min(r.right, k.right) - 8, r.top + r.height * 0.3];
  });
  await (touch ? p.touchscreen.tap(...side) : p.mouse.click(...side));
  await rest();
  await p.waitForTimeout(1200);
  expect((await front()) === 1 && !(await playing()), `${name}: a tap at the side brings it to the front and plays nothing: ` + (await front()));

  // a swipe, or a drag: one record, nothing played
  const c = await box(".crate-rack");
  const y = c.y + c.h * 0.4, x = c.x + c.w * 0.6;
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (dx, dy) => {
    if (touch) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      for (let i = 1; i <= 8; i++) await p.mouse.move(x + (dx * i) / 8, y + (dy * i) / 8);
      await p.mouse.up();
    }
    await p.waitForTimeout(200);
    await rest();
    await p.waitForTimeout(700);
  };
  await swipe(-c.w * 0.32, 4);
  const s1 = await front();
  expect(s1 >= 2 && s1 <= 3 && !(await playing()), `${name}: a swipe left turns on, and plays nothing: ` + s1);
  await swipe(c.w * 0.32, 4);
  const s2 = await front();
  expect(s2 < s1 && !(await playing()), `${name}: a swipe right turns back: ` + s2);
  await swipe(2, -60);
  expect((await front()) === s2 && !(await playing()) && !(await p.evaluate(() => document.querySelector(".flier, .sleeve-pick[data-state=out]"))), `${name}: up and down neither turns it nor plays: ` + (await front()));

  // the arrow keys, the focus staying on the record in front
  await p.evaluate(() => document.querySelector(".sleeve-pick.front").focus());
  while ((await front()) !== 0) await p.keyboard.press("ArrowLeft");
  await rest();
  expect(await p.evaluate(() => document.activeElement.matches(".sleeve-pick.front")), `${name}: the arrow keys turn it and keep the focus in front`);

  // the record in front goes on the deck and plays; turning while it slides out waits for it, and the song plays on
  await p.evaluate(() => {
    window.seenFliers = [];
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains("flier")) { const s = document.querySelectorAll(".sleeve-pick .sleeve")[0].getBoundingClientRect(), f = n.getBoundingClientRect(); window.seenFliers.push([Math.round(f.top - s.top), Math.round(s.width - f.width)]); } }).observe(document.body, { childList: true });
  });
  const f = await box(".sleeve-pick.front .sleeve");
  await (touch ? p.touchscreen.tap(f.x + f.w / 2, f.y + f.h * 0.3) : p.mouse.click(f.x + f.w / 2, f.y + f.h * 0.3));
  await p.waitForSelector(".flier", { timeout: 10000 });
  await tapNext("Next");
  await p.waitForFunction(() => { const a = document.querySelector("#win audio"); return !a.paused && a.currentTime > 0.5; }, null, { timeout: 60000 });
  await rest();
  const on = await p.evaluate(() => ({ state: [...document.querySelectorAll(".sleeve-pick")].map((b) => b.dataset.state), deck: window.__nav.deck().on, fliers: document.querySelectorAll(".flier").length, src: document.querySelector("#win audio").src }));
  expect((await front()) === 1 && on.state[0] === "deck" && on.deck && !on.fliers && /fake-a-happy-face/.test(on.src), `${name}: the front record plays, and the crate turns while it does: ` + JSON.stringify(on));
  expect(await p.evaluate(() => window.seenFliers.length === 1 && Math.abs(window.seenFliers[0][0]) < 20), `${name}: its record left from its own sleeve: ` + JSON.stringify(await p.evaluate(() => window.seenFliers)));

  // a song ending with another in front leaves the crate where it is; with its own in front, the crate goes on with it
  await tapNext("Next");
  await rest();
  await p.evaluate(() => document.querySelector("#win audio").dispatchEvent(new Event("ended")));
  await p.waitForFunction(() => document.querySelectorAll(".sleeve-pick")[1].dataset.state === "deck", null, { timeout: 60000 });
  expect((await front()) === 2, `${name}: a song ending doesn't pull the crate from the one being looked at: ` + (await front()));
  await tapNext("Back");
  await rest();
  await p.waitForFunction(() => !document.querySelector("#win audio").paused, null, { timeout: 60000 });
  await p.evaluate(() => document.querySelector("#win audio").dispatchEvent(new Event("ended")));
  await p.waitForFunction(() => document.querySelectorAll(".sleeve-pick")[2].dataset.state === "deck", null, { timeout: 60000 });
  expect((await front()) === 2, `${name}: with it in front, the crate goes on to the next song: ` + (await front()));
  expect(!errors.length, `${name}: no page errors: ` + errors.join(" | "));
  await ctx.close();
}
await Promise.all(Object.keys(SIZES).filter((n) => !only || n === only).map((n) => run(n).catch((e) => expect(false, `${n}: ${e.message.split("\n")[0]}`))));
await browser.close();
server.close();
if (problems.length) process.exit(1);
console.log("the crate: every way round");
