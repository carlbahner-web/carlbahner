/* THE CARD THE ROOM SITS IN. Carl, 1 Nov 2026: "I think the screen needs to be inside of a card that is a fixed ratio so
   it has letterboxes or something if the screen ratio is too different". So the room, the things you can click and the
   windows all live in #stage, always 16:9 (the shape his camera limits and opening view were saved at), as big as fits
   the window with a margin round it, and the rest of the window is plain page. Everything that measured the window
   measures this instead: `view()` is its box on the page. */
const RATIO = 16 / 9;
const COARSE = matchMedia("(pointer: coarse)"); // asked once and kept: every frame asks several times
let box = { left: 0, top: 0, width: innerWidth, height: innerHeight };
export const view = () => box;
/* A PHONE HELD UPRIGHT, 2 Nov 2026. Carl: "I now want to develop the vertical mobile version of the website. My thought
   is that it can open a bit more zoomed out than the laptop landscape version does, and the cards open on the bottom half
   instead of the top half. Then they are able to scroll down/be taller to fit". So a window taller than it is wide (a
   phone upright) has no 16:9 card: the room fills it, a small margin round it, and `upright()` tells the rest. Until
   that day a phone upright was asked to turn ("1: Turn it", 6 Oct 2026). */
/* TYPING ON A PHONE HOLDS THE ROOM STILL: "clicking in the name field does crazy stuff with panning and zooming" (Carl,
   3 Nov 2026). A phone's keyboard coming up shrinks the window, so the room was refitted to the shorter window (an
   upright phone could even read as on its side) and the camera reframed under the card, then again as the keyboard went.
   So while a field on a card has the keyboard, the room keeps the size and shape it had (`fitStage` returns its last
   box), and it fits itself again once the field lets go. */
export const typing = () => COARSE.matches && !!document.activeElement?.matches?.("#win input, #win textarea, #win select");
/* BUT A TURN OF THE PHONE IS NOT THE KEYBOARD: the 9 Nov 2026 Godzilla round's H9 (Carl: "Fix it"). Turned on its side
   while the message box had the cursor, the room kept the upright phone's shape, a strip down the left of the sideways
   screen, the box being typed in off its bottom. The keyboard changes the window's height alone; a turn changes its width
   (and the screen's orientation). So the room holds still while typing only as long as the window is as wide as when it
   was last fitted, and the screen turned the same way. */
const turnedTo = () => innerWidth + " " + (screen.orientation?.type || "");
let fitWas = null;
const holding = () => typing() && fitWas === turnedTo();
let wasUpright = null;
const PHONE_W = 520; // a laptop window narrower than this, and taller than wide, takes the phone's layout
export const upright = () => {
  if (holding() && wasUpright !== null) return wasUpright;
  /* a touch screen only: "man it gets real weird when resizing" (Carl, 5 Nov 2026). A laptop's window dragged taller than
     it was wide switched to the phone's layout and back as it crossed square, the room jumping between the two; a laptop
     keeps its 16:9 card at any shape, letterboxed. */
  /* and a laptop window dragged phone-narrow again: "i used to be able to resize my window and it would switch to mobile
     view when it got to a certain dimension", asked whether to bring it back switching only below a clearly phone-sized
     width rather than as it crossed square: "switching" (Carl, 9 Nov 2026). PHONE_W: narrower than any laptop window is
     kept, wider than any phone held upright. */
  const phoneNarrow = innerWidth < PHONE_W && innerHeight > innerWidth;
  return (wasUpright = ((innerHeight > innerWidth && COARSE.matches) || phoneNarrow) && !window.STUDIO_EDITOR && !window.WORDS_EDITOR) || !!window.PHONE_PREVIEW;
};
// the view editor's "Show as a phone": the room drawn phone-shaped, a 390 by 844 phone's proportions (src/viewtune.mjs)
const PHONE_SHAPE = 390 / 844;
export const CARD_REF = 1408;
/* HOW MUCH OF A PHONE HELD UPRIGHT ITS CARD TAKES, from the bottom: half until 3 Nov 2026, then "i think the mobile cards
   may need to take up more than just the bottom half, possibly doing 60 or 70%" (Carl), phones only ("MOBILE ONLY thought
   since the desktop version is grat"). The thing a card is about is framed in what is left above it. `?ch=` tries another. */
const CARD_SHARE = +(new URLSearchParams(location.search).get("ch") || 0.65);
/* of the room as it is now: the menu's row came off the room, not off the cards, or the last button on a card that just fit
   went past its foot. Read afresh wherever it is used. */
export let UPRIGHT_CARD = CARD_SHARE;
/* ROOM FOR THE MENU (src/menu.mjs): a row above the room, the room sized to what is left. On a phone on its side the
   room is short already and has dark page either side of it, so the menu's two buttons go there and take no height; where
   those sides are too thin for a finger, a slimmer row. `short`: three lines and a list, where the words don't fit. */
const MENU_ROW = 60,
  MENU_ROW_SIDE = 46,
  MENU_SIDE = 52, // the least dark page beside the room that a button fits in
  MENU_WORDS = 880; // the least window the six words fit across
let place = { row: 0, sides: false, short: false };
export const menuPlace = () => place;
function placeMenu(tall, m) {
  if (window.STUDIO_EDITOR || window.WORDS_EDITOR || window.PHONE_PREVIEW || !document.querySelector("#menu")) return { row: 0, sides: false, short: false };
  const side = !tall && innerHeight < 500;
  const roomW = Math.min(innerWidth - 2 * m, (innerHeight - 2 * m) * RATIO);
  const sides = side && (innerWidth - roomW) / 2 >= MENU_SIDE;
  return { row: sides ? 0 : side ? MENU_ROW_SIDE : MENU_ROW, sides, short: tall || side || innerWidth < MENU_WORDS };
}
export function fitStage() {
  const el = document.querySelector("#stage");
  if (!el) return box;
  if (holding() && box.width) return box; // the keyboard is up: the room as it was (TYPING ON A PHONE)
  const turned = typing() && fitWas !== null && fitWas !== turnedTo();
  const m = Math.min(innerWidth, innerHeight) < 500 ? 6 : 16; // the margin: smaller on a phone on its side
  // the view editor's own copy keeps a column on the left for its panel, so the panel never covers the room: "the
  // panel covers the page dude so i can't see" (Carl, 2 Nov 2026)
  const side = window.STUDIO_EDITOR || window.WORDS_EDITOR ? 336 : 0; // the word editor's too (src/wordtune.mjs)
  const tall = upright();
  place = placeMenu(tall, m);
  const above = place.row || m; // the menu's row stands in for the margin over the room
  const W = Math.max(0, innerWidth - side - 2 * m),
    H = Math.max(0, innerHeight - above - m);
  fitWas = turnedTo(); // after upright(), which holds its answer only while the window is as wide as this
  document.body.classList.toggle("upright", tall);
  const w = window.PHONE_PREVIEW ? H * PHONE_SHAPE : tall ? W : Math.min(W, H * RATIO),
    h = tall ? H : w / RATIO,
    x = side + (innerWidth - side - w) / 2,
    y = above + (innerHeight - above - m - h) / 2;
  Object.assign(el.style, { width: w + "px", height: h + "px", left: x + "px", top: y + "px" });
  document.body.classList.toggle("menu-short", place.short);
  document.body.classList.toggle("menu-sides", place.sides);
  // the whole of the dark above the room, so its words sit in the middle of it both ways
  const menu = document.querySelector("#menu");
  if (menu) Object.assign(menu.style, place.sides ? { left: "0px", width: innerWidth + "px", top: y + "px", height: "44px" } : { left: x + "px", width: w + "px", top: "0px", height: y + "px" });
  if (tall && h) UPRIGHT_CARD = (CARD_SHARE * (h + above - m)) / h;
  el.style.setProperty("--half", h * (1 - UPRIGHT_CARD) + "px"); // where a window's top sits on a phone upright (index.html #win)
  /* THE CARD SCALES WITH THE ROOM: "I want the card contents to scale with the resizing, because otherwise it's gonna just
     be a formatting nightmare with stuff wrapping around and moving around" (Carl, 3 Nov 2026). The card is laid out once,
     at his laptop's room (CARD_REF wide: a 1440 by 900 window), and drawn bigger or smaller with the room (index.html
     #win's zoom), so its words wrap the same way at every size. Upright, its words scale with the phone's width from a
     390-wide phone's. */
  /* NO SMALLER THAN FULL SIZE: the student Godzilla officer's fourth hole: on a phone on its side the contact card
     came out a quarter of its size, SUBMIT and the X too small to tap, and a laptop zoomed to 200% got no bigger words.
     "Stop shrinking below a height, scroll instead" (Carl, 9 Nov 2026, the officers' fixes quiz). So the card scales with
     the room down to K_MIN and no further, its words scrolling inside it, never wider than the room leaves. */
  /* then full size: "Full size" (Carl, 9 Nov 2026, the consistency officer's question; three quarters until then). Then, on
     a phone on its side, where the full-size card hid the thing it is about every time: halfway between full size and three
     quarters ("halfway could maybe be better?", then "yes", Carl, 28 Nov 2026, the clutter round). A laptop keeps full size. */
  const K_MIN = COARSE.matches ? 0.875 : 1;
  el.style.setProperty("--k", String(tall ? (window.PHONE_PREVIEW ? w : innerWidth) / 390 : Math.min(Math.max(w / CARD_REF, K_MIN), Math.max(w / CARD_REF, (w - 32) / 620))));
  // the most a card may be tall on the page, for what sizes itself to be seen whole in it (index.html THE CRATE)
  el.style.setProperty("--card-h", (tall ? h * UPRIGHT_CARD - 8 : h - 32) + "px");
  box = { left: x, top: y, width: w, height: h };
  // turned while typing: the box with the cursor brought back into sight once the card has its new shape
  if (turned) setTimeout(() => document.activeElement?.scrollIntoView?.({ block: "center" }), 120);
  return box;
}
