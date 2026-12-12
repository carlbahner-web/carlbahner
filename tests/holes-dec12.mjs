/* The hole the 12 Dec 2026 Godzilla round found in this repo (ss-frontend docs/godzilla-2026-12-12/h11.md, hole 3),
   made to happen again on the real page. Carl: "Yes, a test with every fix" (8 Nov 2026). Fails if it comes back.
   Nothing is sent: every POST is caught here.

   3. The contact form, on the YOU + ME card's last leaf (a laptop) and on CONTACT, sent a name and a message of
      characters that draw nothing (a zero-width space, a Braille blank, a Hangul filler) and said SENT!: the 8 Nov fix
      ("a box of spaces is empty") used trim(), which leaves them in. A box holding nothing a person can see is empty now:
      it is cleared and the browser asks for it, as for a box of spaces.

   Run from the repo root:
     node tests/holes-dec12.mjs */
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const { server, url } = serve();
const browser = await chromium.launch();
const problems = [];
const expect = (ok, what) => ok || problems.push(what);

const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const sent = [];
await ctx.route(/formsubmit\.co/, (r) => (sent.push(r.request().postData()), r.fulfill({ status: 200, contentType: "application/json", body: '{"success":"true"}' })));
await ctx.route(/^http:\/\/[^/]+\/$/, (r) => (r.request().method() === "POST" ? (sent.push(r.request().postData()), r.fulfill({ status: 200, body: "" })) : r.continue()));
const p = await ctx.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.goto(url + "?letter=0#my-people");
await p.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 240000 });
await p.waitForFunction(() => !document.querySelector("#win").hidden, null, { timeout: 60000 });
await p.waitForTimeout(2000);

const BLANKS = [
  ["a zero-width space, and a zero-width space and a Braille blank", "​", "​⠀"],
  ["a Hangul filler, and a soft hyphen and a byte-order mark with a line break", "ㅤ", "­\n﻿"],
  ["spaces round a zero-width joiner", " ‍ ", "  ‍\n "],
];
const fillAndSend = (first, last, message) =>
  p.evaluate(
    ([first, last, message]) => {
      const f = document.querySelector("#win .leaf.on form") || document.querySelector("#win form");
      const set = (n, v) => (f.querySelector(`[name=${n}]`).value = v);
      set("first", first);
      set("last", last);
      set("email", "maya@gmail.com");
      set("message", message);
      f.querySelector("button[type=submit]").click();
    },
    [first, last, message],
  );
const button = () => p.evaluate(() => (document.querySelector("#win .leaf.on form") || document.querySelector("#win form")).querySelector("button[type=submit]").textContent);

for (const where of ["the YOU + ME card's last leaf", "CONTACT"]) {
  if (where === "CONTACT") {
    await p.evaluate(() => (location.hash = "contact"));
    await p.waitForTimeout(4000);
  } else {
    // arrow to the last leaf, where the form is on a laptop
    for (let i = 0; i < 6; i++) await p.evaluate(() => [...document.querySelectorAll("#win .leaf-button")].at(-1)?.click());
    await p.waitForTimeout(500);
    expect(await p.evaluate(() => !!document.querySelector("#win .leaf.on form")), "3. the YOU + ME card's last leaf has no contact form (the test can't reach it)");
  }
  for (const [what, name, message] of BLANKS) {
    await fillAndSend(name, name, message);
    await p.waitForTimeout(2500);
    expect(sent.length === 0, `3. ${where}: a name and message of ${what} were sent (${sent.length} sent), and they read as empty in Carl's inbox`);
    expect(!/SENT/.test(await button()), `3. ${where}: SENT! showed for a name and message of ${what}`);
    sent.length = 0;
  }
  // and a real one still goes
  await fillAndSend("Maya", "Lin", "Hi Carl");
  await p.waitForTimeout(3000);
  expect(sent.length === 1, `3. ${where}: a real message was sent ${sent.length} times, not once`);
  sent.length = 0;
}
expect(!errors.length, "3. page errors: " + errors.join(" | "));

await browser.close();
server.close();
if (problems.length) {
  console.error("HOLES BACK:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("holes: all closed");
