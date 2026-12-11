/* THE WELCOME LETTER: "my website opens to my room with no actual welcome. I was thinking, maybe I should have a page
   that pops up and welcomes them to take a look around." (Carl, 10 Dec 2026). A letter he wrote to whoever has just
   landed, on Homegrown's seed packet card with its fold ("we could use the seed packet animation/card that we use in
   homegrown... So it would kind of look like a letter that I wrote to them"; src/garden-bits.mjs foldOut), signed with
   his hand-drawn name ("I love that... it should have that in the repo"; assets/letter-signature.webp, cut by
   tools/cut_signature.py), then "PS click on everything. And then the button itself could be the yellow boiling button
   and it says 'but click this first'". The button is the one thing asking for attention while the letter is up: the
   room holds still under it (src/studio.mjs THE ROOM HOLDS STILL) and takes no click, key or swipe until the button
   folds the letter away.

   Asked on 10 Dec 2026, his answers: his name alone as the signature, yes; nobody arriving by a link straight to a
   page gets it (they asked for that page), yes; it unfolds from the middle of the screen and folds back up on the
   button, yes. Showing it once per visitor: no, "we should show it on every visit, just in case it gets dismissed or
   forgotten. Or maybe like, if we can do it where it only does it once per day, that would be ideal... So if they visit
   again on another day, then it does show up" (ONCE A DAY, below). The letter before the flyover: not yes, so the
   flyover lands first and the letter unfolds on the still room. */
import { drawBox } from "./nav.mjs";
import { foldOut, foldPose, CARD_FOLD, letterNudge, BOIL_ORDER, BOIL_MS } from "./garden-bits.mjs";
import { upright } from "./stage.mjs";

/* HIS WORDS (10 Dec 2026), word for word, capitals included. They were the eye painting's card's until the letter took
   them (src/nav.mjs WORDS "my-people"), all but its "we should probably talk", which he changed here to "take a look
   around". *Stars* mark the words set in the room's rust, as that card set them: his title's YOU and "Only the three
   lines" of his list (Carl, 9 Nov 2026). */
export const LETTER = {
  title: "Are *YOU* my people?",
  text: ["I love love LOVE working with artists and producers who geek out over:"],
  list: ["Vocals that get *STUCK IN YOUR HEAD*", "Drums that make you *PHYSICALLY UNABLE TO SIT STILL*", "Those little nerdy *SONIC EASTER EGGS* that only your superfans notice"],
  after: ["If you’re nodding along right now, take a look around… and I promise I won’t make you sound like everyone else."],
  ps: "PS click on everything",
  button: "but click this first",
};

const Q = new URLSearchParams(location.search);
/* WHO GETS IT: everyone who lands on the room itself. Not a link straight to a page; not the editors; not `?open=none`
   (the tests that click straight away) or `?letter=0`. The tests' browser (navigator.webdriver) gets it only when it
   asks with `?letter=1`, so every test of the room goes on testing the room and tests/letter.mjs tests the letter. */
/* ONCE A DAY: pressing its button writes the day (the visitor's own date, nothing else) in their browser, and a visit
   later that same day goes straight to the room; the next day it is back. Kept nowhere but their browser; a browser
   that keeps nothing (a private window) shows it every time. `?letter=1` shows it whatever the day. */
const DAY_KEY = "letter-read";
const today = () => new Date().toDateString();
const readToday = () => {
  try {
    return Q.get("letter") !== "1" && localStorage.getItem(DAY_KEY) === today();
  } catch {
    return false;
  }
};
export const wantsLetter = () => !readToday() && Q.get("letter") !== "0" && Q.get("open") !== "none" && location.hash.length <= 1 && !window.STUDIO_EDITOR && !window.WORDS_EDITOR && (!navigator.webdriver || Q.get("letter") === "1");

const el = (tag, cls, attrs = {}) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, attrs);
// his words with their *coloured* parts (as src/nav.mjs `said`)
function said(text, tag = "p", cls = "") {
  const e = el(tag, cls);
  text.split(/\*([^*]+)\*/).forEach((part, i) => e.append(i % 2 ? el("span", "hi", { textContent: part }) : document.createTextNode(part)));
  return e;
}

/* THE ORANGE WORDS BOIL: "The orange highlighted words should boil" (Carl, 10 Dec 2026), as the highlighted words on his
   carousels do (ss-frontend src/admin/Content.tsx, src/lib/carousel.ts letterNudge): every letter of them sits a hair
   off its place and turned a hair, three drawings of it shown 0,1,2,1 on the boil's beat. The carousel's 1.5 px on a
   58 px line, here twice that share of the letters' own size (NUDGE, in em) so it shows at a letter's size and grows with it. Still for
   someone who asks for less motion. Returns what stops it. */
const NUDGE = 3 / 58; // twice the carousel's share: its letters are far bigger than a letter's on a phone, where 1.5 moved a third of a pixel
function boilWords(card) {
  const letters = [];
  let n = 0;
  for (const hi of card.querySelectorAll(".hi")) {
    const words = hi.textContent.split(" ");
    hi.textContent = "";
    words.forEach((word, i) => {
      if (i) hi.append(" ");
      const w = el("span", "word"); // a word's letters stay together at a line's end
      Array.from(word).forEach((ch, k) => {
        const s = el("span", "ch", { textContent: ch });
        letters.push({ s, seed: n * 613 + i * 97 + k * 13 + 1 });
        w.append(s);
      });
      hi.append(w);
    });
    n++;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let shown = -1,
    raf = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const f = BOIL_ORDER[Math.floor(now / BOIL_MS) % 4];
    if (f === shown) return;
    shown = f;
    for (const { s, seed } of letters) {
      const { dx, dy, turn } = letterNudge(f * 7919 + seed, NUDGE);
      s.style.transform = `translate(${dx.toFixed(4)}em, ${dy.toFixed(4)}em) rotate(${(turn / NUDGE) * 1.5}rad)`;
    }
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

// waiting for the flyover to land, then up, then gone
const S = { waiting: wantsLetter(), up: false, card: null };
export const letterWaiting = () => S.waiting;
export const letterUp = () => S.up;
/** Does the letter keep this press, key or swipe from the room? Everything outside it while it waits or is up. */
export const letterKeeps = (e) => (S.waiting || S.up) && !(S.card && e.target instanceof Node && S.card.contains(e.target));

/** Unfold the letter over the room; `still`: less motion asked for, so it is simply there. `then` runs once its button
    has folded it away. */
/* SOFTER THAN THE SEED PACKET: "looks harsh on load, like the animation itself seems very abrupt and stark while it
   unfolds" (Carl, 11 Dec 2026). Homegrown's numbers are for a small popup; the letter is far bigger, so its folded backs
   read as grey slabs and its last flap swung out huge. Paler backs, slower folds, a gentler landing, and depth scaled
   to the letter's size (in showLetter). */
const LETTER_FOLD = { ...CARD_FOLD, back: 0.03, light: 0.12, foldMs: 560, bounce: 3, growMs: 520, growOver: 0.6 };
export function showLetter({ still = false, then = () => {} } = {}) {
  if (!S.waiting) return;
  S.waiting = false;
  S.up = true;
  const stage = document.querySelector("#stage");
  const card = (S.card = el("div", "letter", { id: "letter" }));
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "letter-title");
  const title = said(LETTER.title, "h2");
  title.id = "letter-title";
  const ul = el("ul");
  for (const x of LETTER.list) ul.append(said(x, "li"));
  const sign = el("img", "sign", { src: "assets/letter-signature.webp", alt: "Carl Bahner", width: 940, height: 238 });
  const go = el("button", "words-button act", { type: "button", textContent: LETTER.button });
  const ps = el("div", "ps");
  ps.append(said(LETTER.ps), go);
  card.append(title, ...LETTER.text.map((t) => said(t)), ul, ...LETTER.after.map((t) => said(t)), sign, ps);
  /* THE ROOM BLURS BEHIND IT: "the background should blur while it's open" (Carl, 10 Dec 2026). A sheet over the room,
     under the letter, that blurs what is behind it (index.html #letter-blur), in as the letter unfolds and out as it
     folds away. */
  const blur = el("div", "", { id: "letter-blur" });
  stage.append(blur, card);
  /* and it comes over the time the letter takes to unfold, not at once: "fade into the blurriness... becoming blurry
     over the course of the time that the letter takes to unfold" (Carl, 10 Dec 2026); it clears as fast as the letter
     folds away */
  const UNFOLD_MS = foldPose(LETTER_FOLD, CARD_FOLD.heights.length, 0).end;
  blur.style.transitionDuration = UNFOLD_MS + "ms";
  requestAnimationFrame(() => requestAnimationFrame(() => blur.classList.add("in")));
  const stopWords = boilWords(card);
  drawBox(card); // a Homegrown card: its line drawn and still
  drawBox(go, { live: true }); // the one action boils

  /* IT FITS WHATEVER IT IS ON: laid out in ems, so it is drawn bigger or smaller with the room as the cards are (--k,
     src/stage.mjs) and never rewraps; wider than tall where the room is short (a phone on its side), and brought down
     to fit if it would still run past the room's edge. */
  const fit = () => {
    const k = parseFloat(getComputedStyle(stage).getPropertyValue("--k")) || 1;
    card.classList.toggle("wide", !upright() && stage.clientHeight / (16 * k) < 36);
    card.style.setProperty("--fit", "1");
    const room = stage.clientHeight - 24,
      wide = stage.clientWidth - 24;
    /* MUCH LARGER ON A LAPTOP: "On desktop it should be much larger taking up way more of the screen" (Carl, 10 Dec
       2026; it was the cards' own size there, under two thirds of the room's height). So with a mouse it is drawn up
       to BIG of the room's height, its words growing with it: 0.9 at first, then 0.8, "better yeah" (Carl, 11 Dec 2026,
       of "a bit big"). */
    const BIG = 0.8;
    /* and a little smaller on a phone, where at the cards' size it filled the screen: "The card seems a bit big", "I
       originally meant phone" (Carl, 11 Dec 2026) */
    const PHONE = 0.85;
    const phone = matchMedia("(pointer: coarse)").matches || upright();
    const grow = phone ? PHONE : (stage.clientHeight * BIG) / card.offsetHeight;
    const f = Math.min(phone ? grow : Math.max(1, grow), room / card.offsetHeight, wide / card.offsetWidth);
    card.style.setProperty("--fit", String(f));
  };
  fit();
  const watch = new ResizeObserver(fit);
  watch.observe(stage);

  let stopFold = () => {},
    closing = false;
  const middle = () => {
    const r = card.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  if (!still) stopFold = foldOut(card, middle(), CARD_FOLD.heights, { tune: { ...LETTER_FOLD, persp: Math.max(CARD_FOLD.persp, 2.4 * card.offsetHeight) } });
  go.focus({ preventScroll: true });

  const gone = () => {
    watch.disconnect();
    stopWords();
    card.remove();
    blur.remove();
    removeEventListener("keydown", keys, true);
    S.up = false;
    S.card = null;
    then();
  };
  const close = () => {
    if (closing) return;
    closing = true;
    try {
      localStorage.setItem(DAY_KEY, today()); // ONCE A DAY
    } catch {
      /* a browser that keeps nothing: the letter again next time */
    }
    stopFold(); // the letter as it is, if the button is pressed while it is still unfolding
    go.blur();
    if (still) return gone();
    blur.style.transitionDuration = UNFOLD_MS / CARD_FOLD.closeSpeed + "ms";
    blur.classList.remove("in");
    card.style.opacity = "0";
    foldOut(card, middle(), CARD_FOLD.heights, { back: true, done: gone, tune: { ...LETTER_FOLD, persp: Math.max(CARD_FOLD.persp, 2.4 * card.offsetHeight) } });
  };
  go.addEventListener("click", close);
  // the keyboard stays on the letter's one button; Escape puts the letter away as the button does
  const keys = (e) => {
    if (e.key === "Tab") e.preventDefault(), go.focus({ preventScroll: true });
    else if (e.key === "Escape") e.preventDefault(), close();
  };
  addEventListener("keydown", keys, true);
}
