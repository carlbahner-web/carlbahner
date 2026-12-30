/* THE MENU: the pages by name, along the dark page above the room, beside clicking the things in it, as the barn in
   HOMEGROWN has both. It works the room through the room's own code (src/nav.mjs): a word does what its thing does, and
   the CB goes back to the whole room. Asked on pictures, 30 Dec 2026
   (https://claude.ai/artifact/8P9zRATUvgVUE8NuD8DYfZ): the words straight on the dark page, the quiet words kept on the
   walls, the menu still there with a card open, a strip on a phone, its list the whole screen. docs: CLAUDE.md, THE MENU.

   - WHERE IT GOES is the stage's to say (src/stage.mjs `menuPlace`): the row above the room, or, on a phone on its side,
     the dark either side of it, where a row would cost the room its height.
   - WORDS OR LINES: the words where they fit, else three lines that open the list.
   - WHEN: it comes in once the room has landed and the letter is put away (`show`, from nav.step). */
import { menuPlace } from "./stage.mjs";

const el = (tag, attrs = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), attrs);
  e.append(...kids);
  return e;
};

/* `pages` is [{ key, text }] in the menu's order. `go(key)` opens one, `home()` goes to the whole room, `point(key)` and
   `point(null)` light a page's thing in the room and let it go. */
export function startMenu({ pages, go, home, point }) {
  const menu = document.querySelector("#menu"),
    list = document.querySelector("#menu-list");
  if (!menu || !list) return null;
  let listed = false,
    here = null;

  const cb = el("button", { type: "button", className: "menu-cb" }, el("i"));
  cb.setAttribute("aria-label", "Back to the room");
  cb.addEventListener("click", () => (shut(), home()));

  const word = ({ key, text }, inList) => {
    const b = el("button", { type: "button", className: "menu-word", textContent: text });
    b.dataset.page = key;
    b.addEventListener("click", () => {
      if (inList) shut();
      go(key);
    });
    if (inList) return b;
    // pointing at a word lights its thing, with a mouse or the keyboard
    b.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && point(key));
    b.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && point(null));
    b.addEventListener("focus", () => b.matches(":focus-visible") && point(key));
    b.addEventListener("blur", () => point(null));
    return b;
  };
  const words = el("div", { className: "menu-words" }, ...pages.map((p) => word(p, false)));

  const x = el("img", { src: "assets/icon-cancel.webp", alt: "" });
  const lines = el("button", { type: "button", className: "menu-lines" }, el("i"), el("i"), el("i"), x);
  lines.addEventListener("click", () => (listed ? shut() : openList()));

  menu.append(cb, words, lines);
  list.append(...pages.map((p) => word(p, true)));
  label();

  function label() {
    lines.setAttribute("aria-label", listed ? "Close" : "Menu");
    lines.setAttribute("aria-expanded", String(listed));
  }
  function openList() {
    listed = true;
    list.hidden = false;
    document.body.classList.add("menu-listed");
    label();
  }
  function shut() {
    if (!listed) return;
    listed = false;
    list.hidden = true;
    document.body.classList.remove("menu-listed");
    label();
  }
  // the list has the keyboard while it is up; Escape puts it away and nothing under it hears the key
  addEventListener(
    "keydown",
    (e) => {
      if (!listed) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        shut();
        lines.focus();
      } else if (e.key === "Tab") {
        const f = [cb, lines, ...list.children],
          i = f.indexOf(document.activeElement);
        e.preventDefault();
        e.stopImmediatePropagation();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    },
    true,
  );
  // a window grown wide enough for the words has no lines to close the list with
  addEventListener("resize", () => !document.body.classList.contains("menu-short") && shut());

  return {
    // in once the room has landed and the letter is away
    show: (on) => document.body.classList.toggle("menu-in", on),
    // the word of the page that is open, or being flown to
    mark(key) {
      if (key === here) return;
      here = key;
      for (const b of [...words.children, ...list.children])
        if (b.dataset.page === key) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
    },
    // what Tab goes through after an open card's own things (src/nav.mjs)
    stops: () => (menuPlace().short ? [cb, lines] : [cb, ...words.children]),
  };
}
