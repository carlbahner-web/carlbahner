/* The garden's own pieces, copied rather than imported so this folder can leave for its own
   repo in one move (Carl, 5 Oct 2026: "I'd like to put it as a different repo once we have it
   built with the garden/shed js"). Each one says where it came from; when the garden's copy
   changes, this one does not follow on its own. */

// garden/src/shade.mjs hashN
export function hashN(i, seed) {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// garden/src/template.html vnoise
export function vnoise(x, seed) {
  const i = Math.floor(x),
    t = x - i;
  const a = hashN(i, seed),
    b = hashN(i + 1, seed),
    u = (1 - Math.cos(t * Math.PI)) / 2;
  return a + (b - a) * u;
}

// garden/src/template.html vnoise2
export function vnoise2(x, y, seed) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    tx = x - xi,
    ty = y - yi;
  const h = (i, j) => hashN(i * 57 + j * 131 + 7, seed);
  const ux = (1 - Math.cos(tx * Math.PI)) / 2,
    uy = (1 - Math.cos(ty * Math.PI)) / 2;
  const a = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * ux,
    b = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * ux;
  return a + (b - a) * uy;
}

// garden/src/template.html jit, with the phase pinned: a rippled line that holds still
export const jit = (i, seed, amp) => (vnoise(i * 3.7, seed) - 0.5) * 2 * amp;

// garden/src/template.html: the boil clock, 0,1,2,1 at 130 ms, held at 0 under reduced motion
export const BOIL_ORDER = [0, 1, 2, 1];
export const SEEDS = [2, 9, 15];
export const BOIL_MS = 130;
// the garden's 'thirsty' numbers (BOIL_SET), in screen px
export const BOIL = { w: 0.9, r: 12, d: 6, iw: 0.4, ir: 24 };

// garden/src/template.html insideDistance
function insideDistance(data, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = data[i * 4 + 3] < 128 ? 0 : 1e9;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const v = d[k];
      if (!v) continue;
      const l = x > 0 ? d[k - 1] : 0,
        u = y > 0 ? d[k - w] : 0,
        ul = x > 0 && y > 0 ? d[k - w - 1] : 0,
        ur = x < w - 1 && y > 0 ? d[k - w + 1] : 0;
      d[k] = Math.min(v, l + 3, u + 3, ul + 4, ur + 4);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const k = y * w + x;
      const v = d[k];
      if (!v) continue;
      const r = x < w - 1 ? d[k + 1] : 0,
        b = y < h - 1 ? d[k + w] : 0,
        br = x < w - 1 && y < h - 1 ? d[k + w + 1] : 0,
        bl = x > 0 && y < h - 1 ? d[k + w - 1] : 0;
      d[k] = Math.min(v, r + 3, b + 3, br + 4, bl + 4);
    }
  for (let i = 0; i < w * h; i++) d[i] /= 3;
  return d;
}

/* garden/src/template.html boiledFrame: one phase of a drawing's boil, as a canvas `pad` px
   bigger on every side. `art` is a canvas here rather than a sheet crop; `sc` is screen px per
   art px. */
export function boiledFrame(art, ph, sc) {
  const B = BOIL;
  const amp = B.w / sc,
    wave = B.r / sc,
    iamp = B.iw / sc,
    iwave = B.ir / sc,
    depth = B.d / sc,
    fade = Math.max(B.d * 0.5, 1) / sc;
  const P = Math.ceil(Math.max(amp, iamp)) + 3,
    w = art.width + 2 * P,
    h = art.height + 2 * P;
  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sg = src.getContext("2d");
  sg.drawImage(art, P, P);
  const from = sg.getImageData(0, 0, w, h).data;
  const dist = insideDistance(from, w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.pad = P;
  const g = c.getContext("2d"),
    out = g.createImageData(w, h),
    to = out.data;
  const s1 = SEEDS[ph] * 3.1,
    s2 = SEEDS[ph] * 3.1 + 19;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let dx = (vnoise2(x / wave, y / wave, s1) - 0.5) * 2 * amp,
        dy = (vnoise2(x / wave, y / wave, s2) - 0.5) * 2 * amp;
      const t = Math.min(1, Math.max(0, (dist[y * w + x] - depth) / fade)),
        m = 1 - t * t * (3 - 2 * t);
      if (m < 1) {
        dx = dx * m + (vnoise2(x / iwave, y / iwave, s1 + 5) - 0.5) * 2 * iamp * (1 - m);
        dy = dy * m + (vnoise2(x / iwave, y / iwave, s2 + 5) - 0.5) * 2 * iamp * (1 - m);
      }
      const sx = Math.round(x + dx),
        sy = Math.round(y + dy);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      const i = (y * w + x) * 4,
        j = (sy * w + sx) * 4;
      to[i] = from[j];
      to[i + 1] = from[j + 1];
      to[i + 2] = from[j + 2];
      to[i + 3] = from[j + 3];
    }
  g.putImageData(out, 0, 0);
  return c;
}

/* garden/src/template.html inkMask: a tap has to land on ink, grown by one cell so a tap just
   off the edge still counts. */
export const MASK_N = 28;
export function inkMask(art) {
  const c = document.createElement("canvas");
  c.width = MASK_N;
  c.height = MASK_N;
  const g = c.getContext("2d");
  g.drawImage(art, 0, 0, MASK_N, MASK_N);
  const d = g.getImageData(0, 0, MASK_N, MASK_N).data,
    raw = new Uint8Array(MASK_N * MASK_N);
  for (let i = 0; i < raw.length; i++) raw[i] = d[i * 4 + 3] > 36 ? 1 : 0;
  const m = new Uint8Array(MASK_N * MASK_N);
  for (let y = 0; y < MASK_N; y++)
    for (let x = 0; x < MASK_N; x++) {
      let on = 0;
      for (let dy = -1; dy <= 1 && !on; dy++)
        for (let dx = -1; dx <= 1 && !on; dx++) {
          const yy = y + dy,
            xx = x + dx;
          if (yy >= 0 && yy < MASK_N && xx >= 0 && xx < MASK_N && raw[yy * MASK_N + xx]) on = 1;
        }
      m[y * MASK_N + x] = on;
    }
  return m;
}

/* src/lib/wobbleGeometry.ts wobbleLine: the apps' own wobbled line, an open line from (0,0) to
   (w,0) as an SVG path. Three seeds of it, shown in turn, are a boiling line (Wobble.tsx). */
export function wobbleLine(w, seed, amp = 0.7, waves = 1, step = 6) {
  if (!(w > 0)) return "";
  const A = amp * Math.min(1, 0.5 + w / 400);
  let x = (seed * 9301 + 49297) % 233280;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280), x / 233280);
  const bends = [
    [Math.max(1, Math.round(w / (170 * waves))), 0.5],
    [Math.max(2, Math.round(w / (85 * waves))), 0.3],
    [Math.max(3, Math.round(w / (42 * waves))), 0.2],
  ].map(([k, a]) => [k + rnd() * 0.6 - 0.3, a, rnd() * Math.PI * 2]);
  const wander = (s) =>
    bends.reduce((sum, [k, a, p]) => sum + a * Math.sin((2 * Math.PI * k * s) / w + p), 0);
  const n = Math.max(4, Math.round(w / step));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * w;
    pts.push([s, A * wander(s)]);
  }
  const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(i - 1, 0)],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[Math.min(i + 2, n)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/* THE BOX'S LINE, copied from Homegrown (src/lib/wobbleGeometry.ts wobblePath, unchanged but for its types), so the
   room's windows and buttons are drawn as Homegrown's cards and buttons are: "you need to look at the css of homegrown
   to do the card design and boiling" (Carl, 1 Nov 2026). */
export function wobblePath(w, h, r, seed, amp = 0.7, tail, fine = 1) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const sw = w - 2 * r; // the straight run of the top/bottom edges
  const sh = h - 2 * r; // ... and the sides
  const q = (Math.PI * r) / 2; // one corner
  const L = 2 * sw + 2 * sh + 4 * q; // all the way round
  if (!(L > 0)) return "";
  // how far the line wanders: small shapes get less, so a chip doesn't look drunk
  const A = amp * Math.min(1, 0.5 + L / 800);

  // Walking clockwise from the top-left corner's end: where are we, and which way is out?
  const at = (s) => {
    let t = ((s % L) + L) % L;
    if (t < sw) return [r + t, 0, 0, -1];
    t -= sw;
    if (t < q) { const a = -Math.PI / 2 + (t / q) * (Math.PI / 2); return [w - r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
    t -= q;
    if (t < sh) return [w, r + t, 1, 0];
    t -= sh;
    if (t < q) { const a = (t / q) * (Math.PI / 2); return [w - r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
    t -= q;
    if (t < sw) return [w - r - t, h, 0, 1];
    t -= sw;
    if (t < q) { const a = Math.PI / 2 + (t / q) * (Math.PI / 2); return [r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }
    t -= q;
    if (t < sh) return [0, h - r - t, -1, 0];
    t -= sh;
    const a = Math.PI + (t / q) * (Math.PI / 2);
    return [r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)];
  };

  // The wander: three slow sine waves whose wavelengths divide the loop
  // exactly, so the line meets itself without a seam. Long waves read as a
  // hand that drifts; short ones read as a hand that shakes. The seed picks
  // their phases.
  let x = (seed * 9301 + 49297) % 233280;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280), x / 233280);
  /* `fine` divides the wavelength, so it multiplies both the cycle count and
     the floor - raising only the count leaves a small shape pinned to the
     floor, which is the whole failure this exists for. */
  const waves = [
    [Math.max(2 * fine, Math.round((L * fine) / 170)), 0.5],
    [Math.max(3 * fine, Math.round((L * fine) / 85)), 0.3],
    [Math.max(4 * fine, Math.round((L * fine) / 42)), 0.2],
  ].map(([k, a]) => [k + Math.round(rnd() * 2 - 1), a, rnd() * Math.PI * 2]);
  const wander = (s) => waves.reduce((sum, [k, a, p]) => sum + a * Math.sin((2 * Math.PI * k * s) / L + p), 0);

  // Where the tail goes, as a run along the loop: [start, apex, end].
  let tailRun = null;
  if (tail) {
    const tw = tail.w ?? 18, along = tail.at;
    const from = (len) => (along < 0 ? len + along : along);
    let sc;
    if (tail.side === "top") sc = from(w) - r;
    else if (tail.side === "right") sc = sw + q + (from(h) - r);
    else if (tail.side === "bottom") sc = sw + 2 * q + sh + (w - r - from(w));
    else sc = 2 * sw + 3 * q + sh + (h - r - from(h));
    // The loop runs clockwise, so which screen edge comes BEFORE the apex depends on the side:
    // along the top it is the left, down the right side the top, along the bottom the right,
    // up the left side the bottom. A straight edge is a base that sits at the apex's foot.
    const beforeIs = { top: "left", right: "top", bottom: "right", left: "bottom" };
    const before = tail.straight && tail.straight === beforeIs[tail.side] ? 0 : tw / 2;
    const after = tail.straight && tail.straight !== beforeIs[tail.side] ? 0 : tw / 2;
    tailRun = [sc - before, sc, sc + after];
  }

  // Sample the loop every few px, skipping the tail's run, then put the tail
  // in as three sharp points: base, apex, base.
  /* Sampled `fine` times as densely too, or the shorter waves just get drawn
     as a polygon: the 18px circle's 16 points are one every 3.5px, which is
     a 16-gon before anything wanders at all. */
  const n = Math.max(16 * fine, Math.round((L * fine) / 6));
  const pts = [];
  const inTail = (s) => !!tailRun && s > tailRun[0] && s < tailRun[2];
  for (let i = 0; i < n; i++) {
    const s = (i / n) * L;
    if (inTail(s)) continue;
    const [px, py, nx, ny] = at(s), d = A * wander(s);
    pts.push([px + nx * d, py + ny * d, false]);
    if (tailRun && s <= tailRun[0] && (i + 1) / n * L > tailRun[0]) {
      const th = tail.h ?? 12, tip = tail.tip ?? 0;
      const [bx, by] = at(tailRun[0]), [ax, ay, anx, any] = at(tailRun[1]), [ex, ey] = at(tailRun[2]);
      const tx = ax + anx * th, ty = ay + any * th;
      if (tip > 0) {
        // two smooth points just short of the apex, one on each edge, so the curve rounds
        // through the tip instead of meeting at it; the bases stay sharp
        const back = (fx, fy) => { const dx = fx - tx, dy = fy - ty, l = Math.hypot(dx, dy) || 1; return [tx + (dx / l) * tip, ty + (dy / l) * tip, false]; };
        pts.push([bx, by, true], back(bx, by), back(ex, ey), [ex, ey, true]);
      } else pts.push([bx, by, true], [tx, ty, true], [ex, ey, true]);
    }
  }

  // A smooth curve through the points (Catmull-Rom as cubic Beziers); sharp
  // points get no handles, so the tail keeps its point.
  const m = pts.length;
  const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < m; i++) {
    const p0 = pts[(i - 1 + m) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
    const c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}


/* THE SEED PACKET CARD'S FOLD, copied from Homegrown (ss-frontend src/lib/foldOut.ts, its numbers src/lib/motion.ts
   TUNED.cardFold, as they stood 10 Dec 2026): "we could use the seed packet animation/card that we use in homegrown...
   So it would kind of look like a letter that I wrote to them" (Carl, 10 Dec 2026). The card grows out small and folded,
   then unfolds flap by flap with a springy landing. The real card stays where it is at opacity 0; the fold is a
   pointer-events: none layer of copies of it, taken away when it ends. Unchanged but for its types and three things
   this site needs, each marked HERE. */
export const CARD_FOLD = {
  heights: [0.315, 0.311, 0.374], // Folds: 3, at these heights of the card (his dragged fold lines, top first)
  style: "front", // Where the folds tuck: rolled up in front
  persp: 790, // Depth (lower is more dramatic), px
  thick: 7, // Card thickness (px), its edge plain charcoal
  back: 0.12, // Back of the card, darker
  light: 0.35, // Darkens as it tips away
  foldMs: 410, // Each fold takes (Order: top to bottom)
  overlap: 0.15, // Overlap (0 = one after another, 1 = together)
  curve: [0.4, 0, 0.3, 1.5], // Feel: Springy
  bounce: 6, // Bounce when it lands (degrees)
  wobbles: 1.5, // Wobbles
  settleMs: 320, // Settling time: the wobble eases out of the landing and dies away ("It feels a little jumpy")
  growMs: 400, // Grow time
  growFrom: 0.15, // Starts this big
  growOver: 1.2, // Overshoot
  closeSpeed: 1.4, // How it closes: the opening, played backwards, at this many times its speed
  radius: 12, // the card's corner, kept round the whole time ("Can we always make the corners rounded even when folding?")
};
const cl01 = (x) => Math.max(0, Math.min(1, x));
function foldBezier([x1, y1, x2, y2]) {
  const cx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const cy = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (cx(m) < x) lo = m;
      else hi = m;
    }
    return cy((lo + hi) / 2);
  };
}
const backOut = (x, k) => (k <= 0 ? 1 - (1 - x) ** 3 : 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2);
/** The fold at `time` ms: how big it has grown, and each panel's angle (the first never turns). */
export function foldPose(F, n, time) {
  const ease = foldBezier(F.curve);
  const g = cl01(time / Math.max(1, F.growMs));
  const scale = F.growFrom + (1 - F.growFrom) * backOut(g, F.growOver);
  const ang = Array(n).fill(0);
  let at = F.growMs,
    end = F.growMs;
  for (let k = 1; k < n; k++) {
    const s = at,
      d = F.foldMs;
    end = Math.max(end, s + d + F.settleMs);
    at += d * (1 - F.overlap);
    const full = 179.5 * (F.style === "front" ? 1 : -1),
      u = (time - s) / Math.max(1, d);
    if (u <= 0) ang[k] = full;
    else if (u < 1) ang[k] = full * (1 - ease(u));
    else {
      // the landing wobble starts from still and dies away by the end of the settling time
      const w = cl01((time - s - d) / Math.max(1, F.settleMs)),
        fade = (1 - w) * (1 - w);
      ang[k] = (-Math.sign(full) * F.bounce * fade * (1 - Math.cos(2 * Math.PI * Math.max(0.5, F.wobbles) * w))) / 2;
    }
  }
  return { scale, ang, end };
}
/** Fold `panel` out of the page point `from`, in `heights` (shares of its height, top first). Returns a stop.
    HERE: `back` folds it away again instead (CARD_FOLD.closeSpeed, "the opening, played backwards", which Homegrown's
    popups have as a number and its garden canvas plays), the panel left hidden for whoever asked to take away; `done`
    is called when either ends; `fill` is the card's own cream for the flaps' fronts. */
export function foldOut(panel, from, heights, { back = false, done = () => {}, fill = "#fcf7e8", tune = {} } = {}) {
  /* hidden at once, folded two frames later: the popup's hand-drawn lines (Wobble) are drawn once its size is measured,
     a frame after it mounts, and the copies have to carry them */
  if (!back) panel.style.opacity = "0";
  let stopped = false,
    stopFold = () => {};
  const wait = requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!stopped) stopFold = buildFold(panel, from, heights, back, done, fill, tune);
    }),
  );
  return () => {
    stopped = true;
    cancelAnimationFrame(wait);
    stopFold();
    if (!back) panel.style.opacity = "";
  };
}
function buildFold(panel, from, heights, backwards, done, fill, tune = {}) {
  const F = { ...CARD_FOLD, ...tune }; // HERE: a caller's own numbers over Homegrown's (the welcome letter's, LETTER_FOLD)
  const r = panel.getBoundingClientRect();
  const W = r.width,
    H = r.height,
    T = F.thick,
    R = F.radius,
    n = heights.length;
  const grow = document.createElement("div");
  grow.setAttribute("aria-hidden", "true");
  Object.assign(grow.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${W}px`,
    height: `${H}px`,
    zIndex: "2147483000",
    pointerEvents: "none",
    transformOrigin: `${from.x - r.left}px ${from.y - r.top}px`,
  });
  const persp = document.createElement("div");
  Object.assign(persp.style, { position: "absolute", inset: "0", perspective: `${F.persp}px`, perspectiveOrigin: "50% 40%" });
  grow.append(persp);
  const face = (y0, h, back) => {
    const f = document.createElement("div");
    Object.assign(f.style, { position: "absolute", inset: "0", overflow: "hidden", backfaceVisibility: "hidden", background: back ? "#f6efdc" : fill, transform: back ? `rotateX(180deg) translateZ(${T / 2}px)` : `translateZ(${T / 2}px)` });
    if (!back) {
      const copy = panel.cloneNode(true);
      copy.removeAttribute("id");
      copy.setAttribute("aria-hidden", "true");
      Object.assign(copy.style, { position: "absolute", left: "0", top: `${-y0}px`, width: `${W}px`, height: `${H}px`, margin: "0", opacity: "1", animation: "none", transform: "none", maxHeight: "none" });
      f.append(copy);
    }
    const dim = document.createElement("div");
    Object.assign(dim.style, { position: "absolute", inset: "0", background: "#2c2c2a", opacity: "0" });
    f.append(dim);
    return { f, dim, h };
  };
  const panels = [];
  let parent = persp,
    y0 = 0;
  heights.forEach((share, i) => {
    const h = share * H,
      d = document.createElement("div");
    Object.assign(d.style, { position: "absolute", left: "0", top: `${i === 0 ? 0 : panels[i - 1].h}px`, width: `${W}px`, height: `${h}px`, transformStyle: "preserve-3d" });
    const front = face(y0, h, false),
      back = face(y0, h, true);
    // the card's edge, plain charcoal (his "the card edge can be a plain charcoal too")
    const edge = document.createElement("div");
    Object.assign(edge.style, { position: "absolute", left: `${R}px`, top: `${h}px`, width: `${W - 2 * R}px`, height: `${T}px`, background: "#2c2c2a", transformOrigin: "50% 0", transform: `translateZ(${T / 2}px) rotateX(-90deg)` });
    d.append(front.f, back.f, edge);
    parent.append(d);
    panels.push({ d, front, back, h, edge });
    parent = d;
    y0 += h;
  });
  (panel.parentElement ?? document.body).append(grow); // inside the popup layer, so it wears what the popup wears
  panel.style.opacity = "0";
  let raf = 0,
    over = false;
  const t0 = performance.now();
  const stop = () => {
    cancelAnimationFrame(raf);
    grow.remove();
    if (!backwards) panel.style.opacity = "";
    if (!over) (over = true), done();
  };
  const total = foldPose(F, n, 0).end;
  const frame = () => {
    const went = performance.now() - t0;
    const time = backwards ? total - went * F.closeSpeed : went; // HERE: the opening, played backwards
    const ps = foldPose(F, n, Math.max(0, time));
    grow.style.transform = `scale(${ps.scale})`;
    let abs = 0;
    panels.forEach((pn, i) => {
      const a = ps.ang[i];
      abs += a;
      pn.d.style.transformOrigin = `50% 0 ${i === 0 ? 0 : T / 2}px`;
      pn.d.style.transform = `rotateX(${a}deg)`;
      // corners kept round: a panel's foot rounds off as the one under it swings away ("always make the corners rounded")
      const below = i + 1 < n ? Math.min(1, Math.abs(ps.ang[i + 1]) / 60) : 1;
      const rTop = i === 0 ? R : 0,
        rBot = R * below;
      pn.front.f.style.borderRadius = `${rTop}px ${rTop}px ${rBot}px ${rBot}px`;
      pn.back.f.style.borderRadius = `${rBot}px ${rBot}px ${rTop}px ${rTop}px`;
      pn.edge.style.display = i + 1 < n && below > 0.05 ? "" : "none";
      const c = Math.cos((abs * Math.PI) / 180);
      pn.front.dim.style.opacity = String((F.light * (1 - c)) / 2);
      pn.back.dim.style.opacity = String(Math.min(0.9, F.back + (F.light * (1 + c)) / 2));
    });
    if (backwards ? time <= 0 : time >= ps.end) stop();
    else raf = requestAnimationFrame(frame);
  };
  frame();
  return stop;
}

/* A HIGHLIGHTED LETTER'S NUDGE, copied from Homegrown's carousel editor (ss-frontend src/lib/carousel.ts letterNudge,
   unchanged but for its types): how far one letter of a highlighted word sits from its place, and how far it turns, in
   one drawing of the boil. `amount` is the carousel's "Highlight boil", 1.5 px on its slides. */
export function letterNudge(seed, amount) {
  let x = (Math.abs(Math.round(seed)) * 9301 + 49297) % 233280;
  const rnd = () => ((x = (x * 9301 + 49297) % 233280), x / 233280) * 2 - 1;
  return { dx: rnd() * amount * 0.6, dy: rnd() * amount * 0.6, turn: rnd() * amount * 0.012 };
}
