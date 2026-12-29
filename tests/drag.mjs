/* THE HAND (src/studio.mjs): "there's some glitchy stuff happening when dragging - can you do a deep dive into making this
   as smooth as possible?" (Carl, 29 Dec 2026). Drags the room with a scripted hand on a clock that stands still between
   frames, sixty a second, its moves coming as unevenly as a real mouse's or finger's, and reads off how far the wall under
   the hand went on each frame. Fails if any of the glitches found that day comes back. Nothing is drawn (the room's
   drawing calls are counted, then dropped), so it takes seconds; how it looks is tests/render.mjs's.

   Run from the repo root:
     node tests/drag.mjs [folder]     another copy of the site to try, this one by default */
import { chromium } from "playwright";
import { serve, root } from "./serve.mjs";

const { server, url } = serve(process.argv[2] || root);
const browser = await chromium.launch();
const problems = [];
const check = (ok, what, got) => {
  console.log((ok ? "ok    " : "WRONG ") + what + ": " + JSON.stringify(got));
  if (!ok) problems.push(what + ": " + JSON.stringify(got));
};

async function room({ phone = false, reduced = false, scale = 1 } = {}) {
  const ctx = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: scale,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => problems.push("the page threw: " + e.message));
  await p.addInitScript(() => {
    let T = 0,
      q = [];
    performance.now = () => T;
    window.requestAnimationFrame = (f) => (q.push(f), q.length);
    window.step = (ms, n = 1) => {
      for (; n > 0; n--) {
        T += ms;
        const run = q;
        q = [];
        for (const f of run) f(T);
      }
    };
    // the drawings counted, none made
    window.draws = 0;
    const G = WebGL2RenderingContext.prototype,
      clear = G.clear;
    G.drawElements = G.drawArrays = () => {};
    G.clear = function (...a) {
      window.draws++;
      return clear.apply(this, a);
    };
    Element.prototype.setPointerCapture = () => {}; // a scripted pointer can't be captured
    window.say = (type, o, at = T) => {
      const e = type === "wheel" ? new WheelEvent(type, { bubbles: true, cancelable: true, ...o }) : new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse", ...o });
      Object.defineProperty(e, "timeStamp", { value: at });
      document.querySelector("#room").dispatchEvent(e);
    };
    const box = () => document.querySelector("#room").getBoundingClientRect(),
      mul = (E, v) => [0, 1, 2, 3].map((i) => E[i] * v[0] + E[4 + i] * v[1] + E[8 + i] * v[2] + E[12 + i] * v[3]);
    // the spot on the walls under a place on the screen, and where a spot is on the screen now
    window.wallAt = (x, y) => {
      const C = window.__studio.camera,
        b = box();
      C.updateMatrixWorld();
      const un = (z) => {
        const c = mul(C.projectionMatrixInverse.elements, [((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2, z, 1]);
        return mul(C.matrixWorld.elements, c.map((v) => v / c[3]));
      };
      const o = un(-1),
        d = un(1).map((v, i) => v - o[i]);
      const t = Math.min(...[[0, 0], [2, 0], [1, 0], [1, 3]].map(([a, at]) => (at - o[a]) / d[a]).filter((t) => t > 0));
      return o.map((v, i) => v + d[i] * t).slice(0, 3);
    };
    window.screenOf = (s) => {
      const C = window.__studio.camera,
        b = box();
      C.updateMatrixWorld();
      const c = mul(C.projectionMatrix.elements, mul(C.matrixWorldInverse.elements, [...s, 1]));
      return [b.left + ((c[0] / c[3] + 1) / 2) * b.width, b.top + ((1 - c[1] / c[3]) / 2) * b.height];
    };
    window.look = (yaw, pitch, fov) => {
      const c = window.__studio.cam;
      Object.assign(c, { yaw, tyaw: yaw, pitch: pitch ?? c.pitch, tpitch: pitch ?? c.pitch, fov: fov ?? c.fov, tfov: fov ?? c.fov });
      window.step(16.67, 2);
    };
    /* a hand along `path` ([ms, x, y], straight between), its moves `hz` a second, each up to `off` ms early or late; the
       wall under it read each frame until `after` ms from letting go. Returns [across, down] px a frame, and where it let go */
    window.dragAlong = (path, { type = "mouse", hz = 125, off = 1.5, after = 800, frame = 1000 / 60 } = {}) => {
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
      const at = (t) => {
        let i = 1;
        while (i < path.length - 1 && path[i][0] < t) i++;
        const [a, b] = [path[i - 1], path[i]],
          k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
        return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      };
      const T0 = T,
        end = path[path.length - 1][0],
        spot = window.wallAt(path[0][1], path[0][2]),
        o = ([x, y]) => ({ clientX: x, clientY: y, pointerType: type, pointerId: type === "touch" ? 5 : 1, buttons: 1 }),
        moves = [];
      for (let t = 600 / hz; t < end; t += 1000 / hz) moves.push(Math.min(end - 0.1, Math.max(0.1, t + rnd() * off)));
      moves.sort((a, b) => a - b);
      window.say("pointerdown", o(at(0)));
      const out = [],
        sizes = [];
      let was = window.screenOf(spot),
        up = 0;
      for (let t = frame; t <= end + after; t += frame) {
        while (moves.length && moves[0] <= t) {
          const m = moves.shift();
          window.say("pointermove", o(at(m)), T0 + m);
        }
        if (!up && t >= end) {
          up = out.length;
          window.say("pointerup", { ...o(at(end)), buttons: 0 }, T0 + end);
          if (type === "mouse") window.say("pointermove", { ...o(at(end)), buttons: 0 }, T0 + end);
        }
        window.step(T0 + t - T);
        const now = window.screenOf(spot);
        out.push([now[0] - was[0], now[1] - was[1]]);
        was = now;
        const w = document.querySelector("#room").width;
        if (sizes[sizes.length - 1] !== w) sizes.push(w);
      }
      return { x: out.map((v) => +v[0].toFixed(2)), y: out.map((v) => +v[1].toFixed(2)), up, sizes };
    };
  });
  await p.goto(url + "?open=none&letter=0&intro=1");
  for (let i = 0; i < 900 && !(await p.evaluate(() => document.body.classList.contains("loaded"))); i++) {
    await p.evaluate(() => window.step(50));
    await p.waitForTimeout(30);
  }
  await p.evaluate(() => window.step(50, 100));
  return { p, done: () => ctx.close() };
}
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
// how unevenly a steady hand moves the room: the furthest a frame is from the rest, as a share
const uneven = (v) => +(Math.max(...v.map((x) => Math.abs(x - mean(v)))) / Math.abs(mean(v))).toFixed(3);
// the biggest change of speed from one frame to the next, as a share of the drag's speed
const jolt = (v, of) => +(Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]))) / Math.abs(of)).toFixed(3);

const laptop = async () => {
  const { p, done } = await room();
  let r = await p.evaluate(() => (look(-0.02, -0.1, 12), dragAlong([[0, 800, 420], [450, 620, 420]])));
  let held = r.x.slice(8, r.up - 1);
  check(uneven(held) < 0.08, "a steady mouse moves the room evenly", uneven(held));
  check(Math.abs(mean(held) / ((-180 / 450) * (1000 / 60)) - 1) < 0.12, "the wall stays under the pointer (1 is exactly)", +(mean(held) / ((-180 / 450) * (1000 / 60))).toFixed(3));
  check(jolt(r.x.slice(r.up - 3), mean(held)) < 0.25, "letting go with a mouse slows to a stop", r.x.slice(r.up - 2, r.up + 8));

  r = await p.evaluate(() => (look(0, -0.11, 17.831), dragAlong([[0, 500, 420], [700, 1100, 420]])));
  held = r.x.slice(4, 14);
  check(jolt(r.x.slice(6), mean(held)) < 0.25, "running into a limit slows, never stops dead", r.x.slice(12, 30));

  const edge = await p.evaluate(() => {
    look(0.135, -0.1102, 17.831);
    say("pointermove", { clientX: 22, clientY: 420, buttons: 0 });
    step(16.67, 200);
    const s = wallAt(700, 420),
      a = screenOf(s);
    say("pointerdown", { clientX: 22, clientY: 420, buttons: 1 });
    step(16.67, 90);
    const b = screenOf(s);
    say("pointerup", { clientX: 22, clientY: 420, buttons: 0 });
    say("pointermove", { clientX: 700, clientY: 420, buttons: 0 });
    step(16.67, 200);
    return +(b[0] - a[0]).toFixed(1);
  });
  check(Math.abs(edge) < 1, "a press at an edge, the mouse still, leaves the room still (px)", edge);

  // zoomed in, where there is room to turn: dragged right and let go at the right edge
  const back = await p.evaluate(() => {
    look(-0.1, -0.1, 9);
    const r = dragAlong([[0, 1250, 420], [350, 1418, 420], [500, 1418, 420]], { after: 1500 });
    return +r.x.slice(r.up).reduce((a, b) => a + b, 0).toFixed(1);
  });
  check(Math.abs(back) < 6, "let go at an edge, the room stays where it was left (px)", back);

  const right = await p.evaluate(() => {
    look(0, -0.11, 12);
    say("pointermove", { clientX: 700, clientY: 420, buttons: 0 });
    step(16.67, 60);
    const y = __studio.cam.yaw;
    say("pointerdown", { clientX: 700, clientY: 420, button: 2, buttons: 2 });
    for (let i = 0; i < 20; i++) say("pointermove", { clientX: 700 - i * 8, clientY: 420, buttons: 0 }), step(16.67);
    say("pointerup", { clientX: 540, clientY: 420, button: 2, buttons: 0 });
    return +(__studio.cam.yaw - y).toFixed(4);
  });
  check(right === 0, "a right click never sticks the room to the mouse", right);

  const zoomed = await p.evaluate(() => {
    look(0, -0.11, 14);
    step(16.67, 60);
    for (const d of [3, 9, 24, 52, 88, 96, 80, 61, 44, 30, 18, 9, 4, 1]) say("wheel", { deltaY: -d, deltaX: 0 }), step(16.67);
    step(16.67, 60);
    const pad = __studio.cam.tfov;
    say("wheel", { deltaY: -120, deltaX: 0 });
    return [pad, __studio.cam.tfov !== pad];
  });
  check(zoomed[0] === 14, "a quick trackpad swipe never zooms", zoomed[0]);
  check(zoomed[1], "and a mouse wheel's notch still does", zoomed[1]);

  // a click that slips two pixels neither nudges the room nor stops being a click
  const click = await p.evaluate(() => {
    look(__studio.START.yaw, __studio.START.pitch, __studio.START.fov);
    step(16.67, 100);
    const s = wallAt(700, 420),
      a = screenOf(s);
    say("pointerdown", { clientX: 300, clientY: 640, buttons: 1 });
    say("pointermove", { clientX: 302, clientY: 640, buttons: 1 });
    step(16.67);
    const b = screenOf(s);
    say("pointerup", { clientX: 302, clientY: 640, buttons: 0 });
    return [+(b[0] - a[0]).toFixed(2), __nav.busy()];
  });
  check(click[0] === 0 && click[1], "a click that slips 2px opens its thing, the room not nudged", click);
  await done();
};

const phone = async () => {
  const { p, done } = await room({ phone: true });
  const idle = await p.evaluate(() => {
    const a = draws;
    step(1000 / 60, 60);
    return draws - a;
  });
  check(idle < 45, "with nobody touching it a phone draws well under every frame (of 60)", idle);

  let r = await p.evaluate(() => (look(0.3), dragAlong([[0, 320, 400], [500, 120, 400]], { type: "touch", hz: 60, off: 4 })));
  const held = r.x.slice(8, r.up - 1);
  check(uneven(held) < 0.08, "a steady finger moves the room evenly", uneven(held));
  check(jolt(r.x.slice(8), mean(held)) < 0.2, "a flick leaves the finger at the finger's speed", r.x.slice(r.up - 2, r.up + 6));

  r = await p.evaluate(() => (look(0.2, -0.34), step(16.67, 60), dragAlong([[0, 150, 400], [130, 200, 450]], { type: "touch", hz: 60, off: 4 })));
  const vy = r.y[r.up - 1];
  check(jolt(r.y.slice(r.up - 1), vy) < 0.3, "and keeps its up and down as well as its sideways", r.y.slice(r.up - 2, r.up + 6));

  const caught = await p.evaluate(() => {
    look(0.4);
    dragAlong([[0, 320, 400], [150, 120, 400]], { type: "touch", hz: 60, after: 60 });
    const y = __studio.cam.yaw,
      f = { pointerId: 7, pointerType: "touch", clientX: 200, clientY: 700, buttons: 1 };
    say("pointerdown", f);
    step(16.67, 60);
    const moved = __studio.cam.yaw - y;
    say("pointermove", { ...f, clientX: 230 });
    say("pointerup", { ...f, clientX: 230 });
    step(16.67, 200);
    return +moved.toFixed(4);
  });
  check(caught === 0, "a finger set down on a coasting room stops it", caught);

  const second = await p.evaluate(() => {
    const f = (id, x) => ({ pointerId: id, pointerType: "touch", clientX: x, clientY: 400, buttons: 1 });
    look(0);
    say("pointerdown", f(5, 150));
    say("pointerdown", f(6, 250));
    for (let i = 1; i <= 20; i++) say("pointermove", f(5, 150 - 3 * i)), say("pointermove", f(6, 250 + 3 * i)), step(16.67);
    const fov = __studio.cam.fov;
    say("pointerup", f(6, 310));
    step(16.67);
    const y = __studio.cam.yaw,
      jump = [];
    for (let i = 1; i <= 30; i++) {
      say("pointermove", f(5, 90 + 5 * i));
      const was = __studio.cam.yaw;
      step(16.67);
      jump.push(__studio.cam.yaw - was);
    }
    const turned = __studio.cam.yaw - y;
    say("pointerup", f(5, 240));
    step(16.67, 200);
    return { zoomed: +fov.toFixed(1), turned: +turned.toFixed(3), biggest: +Math.max(...jump.map(Math.abs)).toFixed(4) };
  });
  check(second.zoomed < 20 && second.turned > 0.05 && second.biggest < (second.turned / 30) * 1.6, "after a pinch the finger still down goes on, with no jump", second);

  // a swipe as a card closes. Real time for the card, the address and the history to settle
  const settle = async () => {
    for (let i = 0; i < 40; i++) await p.evaluate(() => step(100)), await p.waitForTimeout(10);
  };
  const before = await p.evaluate(() => (look(0.3), step(16.67, 30), +__studio.cam.yaw.toFixed(3)));
  await p.evaluate(() => (location.hash = "bio"));
  await p.waitForTimeout(200);
  await settle();
  const open = await p.evaluate(() => !document.querySelector("#win").hidden);
  await p.evaluate(() => document.querySelector("#win .close").click());
  await p.waitForTimeout(200);
  const home = await p.evaluate(() => {
    step(16.67, 50); // half way home
    const f = (x) => ({ pointerId: 5, pointerType: "touch", clientX: x, clientY: 300, buttons: 1 }),
      yaw = [__studio.cam.yaw];
    say("pointerdown", f(300));
    for (let i = 1; i <= 30; i++) say("pointermove", f(300 - 6 * i)), step(16.67), yaw.push(__studio.cam.yaw);
    say("pointerup", f(120));
    step(16.67, 150);
    yaw.push(__studio.cam.yaw);
    return { landed: +__studio.cam.yaw.toFixed(3), biggest: +Math.max(...yaw.slice(1, -1).map((y, i) => Math.abs(y - yaw[i]))).toFixed(3) };
  });
  await settle();
  // the card was opened with the room turned to `before`, where it goes home to, less what the swipe turned it
  check(open && home.landed < before - 0.1 && home.biggest < 0.03, "a swipe as a card closes turns the room, with no jump", { before, ...home });
  await done();
};

const calm = async () => {
  const { p, done } = await room({ phone: true, reduced: true });
  const r = await p.evaluate(() => (look(0.4), dragAlong([[0, 300, 400], [300, 180, 400]], { type: "touch", hz: 60, off: 4 })));
  const v = mean(r.x.slice(8, r.up - 1));
  check(jolt(r.x.slice(8), v) < 0.2, "under Reduce Motion a flick never jumps", r.x.slice(r.up - 2, r.up + 6));
  // a card opened in the 0.15 s after another closes: the room forgot where it had been, and froze as the second one closed
  const cam = await p.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
      things = [...document.querySelectorAll("#things .thing")],
      quotes = things.find((b) => /quote/i.test(b.getAttribute("aria-label"))),
      about = things.find((b) => /about/i.test(b.getAttribute("aria-label")));
    quotes.click();
    await wait(400);
    step(50, 30);
    document.querySelector("#win .close").click();
    about.click();
    await wait(400);
    step(50, 30);
    document.querySelector("#win .close").click();
    await wait(400);
    step(50, 30);
    return { ...__studio.cam };
  });
  check(["yaw", "pitch", "fov"].every((k) => Number.isFinite(cam[k])), "and a card opened just as another closes leaves the room where it was", cam);
  await done();
};

const slow = async () => {
  // a laptop with twice the pixels, 30 ms a frame, dragged, held, dragged, held, dragged
  const { p, done } = await room({ scale: 2 });
  const s = await p.evaluate(() => {
    look(0, -0.11, 12);
    const at = { type: "mouse", hz: 125, frame: 30, after: 0 },
      path = [[0, 900, 420], [600, 760, 420], [1200, 760, 420], [1800, 900, 420], [2400, 900, 420], [3000, 760, 420]];
    const first = dragAlong(path, at).sizes;
    step(30, 80);
    const rest = document.querySelector("#room").width;
    const next = dragAlong(path, at).sizes;
    return { first, rest, next };
  });
  check(s.first.length <= 3, "a slow machine finds its size in a step or two, and a pause in the drag keeps it", s.first);
  check(s.rest === s.first[0], "back to full sharpness at rest", s.rest);
  check(s.next.length === 1, "and the next drag starts there", s.next);
  await done();
};

await Promise.all([laptop(), phone(), calm(), slow()]);
await browser.close();
server.close();
if (problems.length) {
  console.error("\nTHE DRAG:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("the drag: smooth");
