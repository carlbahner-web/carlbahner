# Carl's personal site: the studio

**carlbahner.com**: an explorable drawing of Carl's home studio, and the way round his site. Things in the room open
cards (his songs, his bio, what artists say, contact). It replaced his old site on 3 Nov 2026 ("i want to replace my
current site").

**What this file is, since 28 Nov 2026.** What is true now, a line or two each, with his words. The story of how each
thing came to be (every try, every "no", every date) is `docs/CLAUDE-HISTORY.md`, CLAUDE.md as it stood that day, word
for word: "Do it" (Carl, 28 Nov 2026, the clutter round, of moving the history out). **Read the history before changing
anything it covers**: most of what a chat might suggest has been tried, and his answer is there. The capitalised names
the code uses (THE LEAN, ONE SMOOTH MOVE, THE HOME STRETCH...) find it there and in the code's comments.

## How to work here

- **Carl plays the real thing at https://carlbahner.com.** A change reaches it once its PR merges (Netlify builds
  `main`), so that is the link he gets. No claude.ai preview of the site: "Stop giving me the artifact" (9 Nov 2026).
- **No trial switches.** "Please stop putting things behind trial switches" (9 Nov 2026). Something he asks to see is
  shown on pictures, then built straight in once he picks. The `?` switches already in the code (`?open=`, `?otop=`,
  `?quiet=`...) are tuning knobs.
- **Show him before and after.** "generally speaking I need to see before and after so I can understand what you're
  suggesting" (28 Nov 2026): every suggestion on a quiz has the site as it is and the site with that one change, drawn on
  the real page.
- **Every word on the site is his.** No caption, tooltip, "click to explore" or explainer. A line he hasn't given is a
  DRAFT on a quiz until he says it. What can be used shows on the thing itself, in the room's own ink, boil and light,
  never a label or an arrow.
- **Delightful, without rewards** ("I want to try to make it feel delightful... that is where this will be departing
  from the delightfulness docs", 6 Oct 2026): no points or tokens; `docs/DELIGHT.md`'s four questions still hold.
- **Nothing here imports from HOMEGROWN.** Garden pieces are copied into `src/garden-bits.mjs`, each saying where it
  came from. ss-frontend keeps a copy of the room in `studio/` for its room sound page.
- **Officers**: every officer but learning goes through this site (ss-frontend `docs/OFFICERS-REPOS.md`). Their rounds
  are `docs/GODZILLA-2026-11-08.md`, `docs/CLUTTER-2026-11-28.md` and the quizzes the history names.

## Run it

- `build-site.sh <folder>` lays out what a visitor's browser loads (the page, `src`, `vendor`, `assets`, `404.html`) and
  nothing else: his drawings' sources (`art/`), the brief's photos (`brief/`), the tools and the tests are never published.
- Serve the folder with anything static. `node tests/render.mjs` renders a laptop window and fails on a page error;
  `node tests/nav.mjs` walks the way round the site; `node tests/holes*.mjs` recreate every hole a Godzilla round found
  and fail if one comes back; `node tests/drag.mjs` drags the room with a scripted hand and fails if a glitch comes back (seconds);
  `node tests/menu.mjs` works the menu; `node tests/crate.mjs` flips through the player's crate every way a visitor can; `node tests/sizes.mjs` fails on a fourth text size on a card; `node tests/clickmap.mjs`
  colours the room by the page a click opens; `node tests/film.mjs` films options for a quiz; `node tests/lamp.mjs`
  looks at the lamp from everywhere (about 40 minutes). `NAVIGATION.md` says how they keep time.
- Headless software WebGL draws about a frame a second. Wait for `body.loaded`, give it minutes, freeze `Date` when the
  clock matters. Playwright from a cloud session: `ln -s /opt/node-tools/node_modules node_modules` (never committed).

## The room

Traced from `brief/photos/03-full-set-camera-view.jpeg`. Each piece's code comment carries his words for it.

- **Walls and paint** (`src/room.mjs`): teal left wall, cream right wall, wood floor and ceiling, an orange L-shaped
  soffit; the mustard arch and the deep teal panel painted on the cream wall; charcoal lines that boil at the edges, every
  edge the same width on screen; the paper garden's grain at half strength. A 16:9 card on the charcoal-and-grain page
  (`src/stage.mjs`), letterboxed on any window.
- **Decorations** (`src/props.mjs`, his drawings cut by `tools/`): the chair and pillow (the chair's depth on its
  backrest only, mustard, rounded, tapered); the gong; the marching machine leaning on the teal wall; the record console
  with its dog on the book (the dog blinks), the snow globe with his castle, the mug and the picture frame; the clock on
  the teal wall telling New York time; the bass drum with his CB; the rug with his name; the wire world map; the arc lamp
  (three necks turned apart, shades always facing you, each neck cut by its own tube); the eye painting; Buzz in his
  coaster car on the ceiling, an Easter egg. A new drawing is a cut script and one row in `PROPS`.
- **Light** (`src/light.mjs`): soft warm washes under the lamp's shades and in the corner, a room light; "Never any steps
  please" (5 Oct 2026).
- **The camera** stands still at eye height on the room's diagonal and turns its head (Sway); his limits are places in
  the room at the screen's edges (`LIMITS`); the edges lean the view a few degrees under a resting mouse. It leaves its
  spot once: over the console for the player (THE LEAN).
- **Dragging** (THE HAND in `src/studio.mjs`, 29 Dec 2026: "there's some glitchy stuff happening when dragging... as smooth
  as possible?"): a press, move or lift only says where the hand is, and each frame turns the view once by how far it went.
  The wall stays under the mouse; letting go coasts at the hand's own speed, Reduce Motion or not; his limits slow it and
  give a little, never as far as the edges' lean, and ease back; a drag let go at an edge stays put until the mouse has been
  off the edges; a swipe as a card closes turns the flight home. Sharpness drops only while the room moves, in one step
  the machine is remembered by.
- **The opening flyover** (B, for everyone): close on the rug, his name square, up and over in one even curve, down into
  the room; the chair and drum lean back while it's overhead; the lamp fades in as it lands. None under a link straight
  to a page, none for reduced motion.

## The way round the site

- **Which thing opens which card** (`THINGS` in `src/nav.mjs`): the console, HEAR FOR YOURSELF (the player); the map,
  WHAT THEY SAID (the logos running past, then the quotes); the drum, OBLIGATORY THIRD-PERSON BIOGRAPHY; the dog,
  CONTACT; the eye painting, YOU + ME (the co-producer words and his way of working, below); the snow globe, StudioLand, StudioLand MGMT
  and HOMEGROWN; Buzz, BUZZ'S WILD RIDE. The frame, gong, mug and book open nothing.
- **The words on the walls** (`WORD_AT` in `src/props.mjs`, laid out in his word editor): LISTEN, QUOTES, CONTACT and
  STUDIOLAND under the map, ABOUT and YOU / + / ME down the arch. Quiet (18%) on a laptop until hovered (or reached by the
  keyboard, since 19 Dec 2026), full on a touch screen; a word opens its page as its thing does; each page is one zone round its thing and its word.
- **The menu** (`src/menu.mjs`, 30 Dec 2026, "I have a top menu nav bar, and can also click on items in the barn to go to
  that page. I feel like a similar navigational setup would be good"): the CB and the six wall words on the dark page
  over the room, the words in the middle both ways. Picked on pictures: words straight on the page, the quiet words
  kept, the menu staying while a card is open, a strip on a phone with a whole-screen list. A word does what its thing
  does and lights it when pointed at. From an open card the camera steps back to the whole room, then flies to the next;
  Back shows the card before. The CB goes to the whole room. Buzz isn't on it. It comes in once the flyover has landed
  and the letter is away. Under 880px wide it is the CB and three lines; on a phone on its side those two stand in the
  dark either side of the room, which keeps its height. `node tests/menu.mjs`.
- **Opening a thing**: it boils (whole while nothing is open, outlines only while one is), lights up under the mouse,
  the camera flies in over 1.8 s, the card slides in down the side. Closing flies back. A click in the room with a card
  open closes it. A card's HOLY MOLY button makes Contact a step of its own for Back; the X and Escape close to the room.
- **The cards** are HOMEGROWN's: cream, a still 2px line, DM Sans and DW Fairfield, three text sizes, HOMEGROWN's numbers,
  the red X; the one action boils. Laid out once at his laptop's size and scaled with the room, never rewrapping. A
  card's edge fades while there's more to scroll. A card is as tall as its words, with room for its last button's drawn
  line (28 Nov 2026).
- **The player**: six songs in his order as a crate of records to flip through (THE CRATE in `src/nav.mjs`; "Build the
  crate one", 29 Dec 2026, over two by two with the words run together under each: "makes it hard to understand"). One
  cover in front, its record part way out, the next either side; what it sounds like is the sticker on its cover, the
  song and his part (an -ing word) under it. It turns by the arrows, a swipe, a tap at the side or the arrow keys, and
  goes round; a tap on the one in front puts the record on the deck
  in the console's well; the playing song's cover fades, its words keep their weight (28 Nov 2026). The song plays on
  after the card closes, with **NOW PLAYING** (back, play/pause, next, the song, ×) in the room's corner; opening the
  player again takes the song back. A song that doesn't load or stalls 6 s says so and tries again on a tap. Nothing
  makes a sound until a visitor taps; the room's own sounds wait for his (`src/sound.mjs`, no speaker until then).
- **YOU + ME** (the eye painting's card, `WORDS["my-people"]`, 11 Dec 2026): his co-producer words, then Why not
  just "producer"?, My approach, I'll be wrong sometimes, Am I for you?, built from his classes' transcripts and his
  rewrites ("it needs developed and more context not short replacements"; "good to go"). Its parts turn with a back and
  a next arrow, no scroll ("Instead of a scroll, can it have like, next/back arrows?"). A phone has a part a page, each
  page the same height, HOLY MOLY under the arrows on every one; a laptop two parts a page, each as tall as its words,
  and the contact form on the last in place of HOLY MOLY ("I like A"). His orange: co-producer, "producer", approach,
  wrong, you, and *we should probably talk* in DW Fairfield.
- **Contact** goes to Netlify's forms (FormSubmit if not), keeps a half-written message until it's sent, catches an
  email that can't be replied to ("Almost there! Just need your email so I can reply."), and thanks with "HOLY MOLY, it
  sent!".
- **The welcome letter** (`src/letter.mjs`, 10-11 Dec 2026): once the flyover lands, his letter unfolds from the
  middle of the screen as HOMEGROWN's seed packet card does (copied into `src/garden-bits.mjs`), the room blurring
  behind it over the unfold and the wall words waiting; his words ("Are YOU my people?" and its list, which left the eye
  painting's card), his name drawn as the signature, PS click on everything, and his boiling yellow button BUT CLICK
  THIS FIRST, which folds it away. Its orange boils. Once a day ("if they visit again on another day, then it does show
  up"); never under a link straight to a page; `?letter=1` shows it regardless.
- **Loading**: his record turning on the room's cream until every picture and shader is in; nothing takes a click under
  it. Old addresses come to the room (`404.html`); a link to a page (`#portfolio`, `#bio`, `#contact`, `#artists`,
  `#my-people`, `#studioland`, `#wild-ride`) opens it.
- **The tab and a shared link**: "CARL BAHNER // MIXER & CO-PRODUCER", "Mixes that feel tight, weird, and borderline
  sentient.", the room as it opens (`assets/share.jpg`).

## Phones

- **Upright** (a touch screen taller than wide, or a window under 520px; `upright()` in `src/stage.mjs`): the room fills
  the phone, a wider lens, swiped left and right; it opens on the console. A card comes up from the bottom, no higher
  than 65% of the screen (the menu's strip comes off the room, not the card) and ending under its last button, the thing framed above it; once someone types in Contact the
  card fills the screen (THE HOME STRETCH). A tap flies straight in. NOW PLAYING sits on the rug at the bottom, off the
  wall words, and an open card ends above it (28 Nov 2026).
- **On its side**: the laptop's layout in its 16:9 card. The card is drawn at seven eighths, halfway between full size
  and three quarters, and the camera frames the thing in the room left open beside it: at full size every card hid its
  thing ("halfway could maybe be better?", then "yes", 28 Nov 2026). A laptop keeps full size. The X has a strip of its
  own above the words, and NOW PLAYING sits in the middle of the rug.
- The drum stands turned on a phone while the flyover is over the rug and eases back from 4 s.

## Closed: don't suggest these again

His answers, each told in full in the history: a slide-in for the drum; a built round body for the drum ("too complex");
the picture frame with depth ("Keep it flat"); bands of light ("Never any steps"); swipe mode and the phone stop editor;
a row of words along a phone's bottom; the glove over the sleeves; gliding from one card to the next; SUBMIT renamed; the
wall word and the card title naming a place two ways ("on purpose"); the podcast; a HOMEGROWN word on the wall; the timing
of the flights ("Keep the timing"); silence until his sounds come ("Keep it silent for now"); the gong opening a page.

## Still his to decide

The drum's look from overhead; drawing a laptop at 1.5 times its pixels rather than 2; merging the stacked depth layers
for speed; the gong's and the mug's pages; mrnoname's "Futurism" for the player; his room sounds.
