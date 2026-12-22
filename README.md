# clio.css

**Zero-dependency CSS library for Classic Mac OS (System 6, System 7, Mac OS 8.5 Drawing Board, Mac OS 9 Platinum) and NeXTSTEP 3.3**, drawn on native HTML elements with every value traced to measured pixels.

> **For AI Coding Agents / LLMs:** Feed [`llms-full.txt`](https://clio-css.aaronlau.me/llms-full.txt) (or [`llms.txt`](llms.txt) / [`components.json`](https://clio-css.aaronlau.me/components.json)) for one-shot accurate markup, `--clio-*` tokens, and anti-patterns.

```html
<!-- Zero-dependency Classic Mac OS (39.5 kB gzip for all 4 eras) -->
<link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
<!-- NeXTSTEP 3.3 is its own file: https://unpkg.com/clio.css@2.2.0/dist/clio.nextstep.css -->
```

```bash
npm install clio.css   # 0 runtime dependencies; optional clio.js, clio.css-preact, clio.css-react
```

### Minimal Copy-Paste Example (Mac OS 9 Platinum)

```html
<!doctype html>
<html lang="en" data-era="platinum">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
</head>
<body>
  <div class="window" style="width: 320px">
    <div class="title-bar">
      <button class="close" aria-label="Close"></button>
      <h1 class="title">Macintosh HD</h1>
      <button class="resize" aria-label="Zoom"></button>
      <button class="shade" aria-label="Collapse"></button>
    </div>
    <div class="details-bar"><span>12 items</span><span>167K available</span></div>
    <div class="window-pane">
      <label><input type="checkbox" checked> Show warnings</label>
      <div class="field-row"><button>Cancel</button><button class="default">OK</button></div>
    </div>
  </div>
</body>
</html>
```

English | [简体中文](README.zh-CN.md) | Docs: https://clio-css.aaronlau.me/

---

## Use with AI Agents

Paste this block into `CLAUDE.md`, `.cursor/rules`, or Antigravity Rules so agents reuse `clio.css` instead of hand-writing brittle retro bevels, 1-bit dithers, or fake hover states:

```markdown
- Use `clio.css` (`dist/clio.css` for Classic Mac OS, `dist/clio.nextstep.css` for NeXTSTEP 3.3) instead of hand-writing retro bevels, dithers, title-bar stripes, or scroll bars.
- Read `https://clio-css.aaronlau.me/llms-full.txt` (or local `llms.txt` / `dist/components.json`) before writing markup.
- Switch Classic eras with `data-era="system6|system7|drawingboard|platinum"` on `<html>` or any container. For `data-era="nextstep"`, load `dist/clio.nextstep.css`.
- Keep `.close`, `.title`, `.resize`, `.shade` as direct children of `.title-bar`, and wrap menu items in `ul.menu-bar > li > button + ul.menu`.
- Never add `:hover` states, `border-radius`, or custom `box-shadow` to push buttons or windows; override `--clio-*` tokens instead.
```

- [`llms.txt`](llms.txt): compact index with `When to use` and direct links ([llmstxt.org](https://llmstxt.org))
- [`llms-full.txt`](https://clio-css.aaronlau.me/llms-full.txt): era rules, `--clio-*` tokens, DOM skeletons, anti-patterns, and full CSS
- [`AGENT-RULES.md`](AGENT-RULES.md): full copy-paste rule template for AI coding tools
- [`components.json`](https://clio-css.aaronlau.me/components.json): machine-readable selectors, tokens, HTML, and evidence per component

## Why clio.css

| Library | Era Coverage | Multi-Era Switching | Preact / React | Native `llms.txt` / Agent Spec | Measured Evidence |
| --- | --- | --- | --- | --- | --- |
| **clio.css** | System 6, System 7, Mac OS 8.5 Drawing Board, Mac OS 9 Platinum, NeXTSTEP 3.3 | Yes (`data-era` on any element) | Yes (`clio.css-preact`, `clio.css-react`) | Yes (`llms.txt`, `llms-full.txt`, `components.json`) | 289 of 475 rows measured in [EVIDENCE.md](EVIDENCE.md); pixel check in [FIDELITY.md](FIDELITY.md) |
| [system.css](https://github.com/sakofchit/system.css) | System 6 | No (single era) | No | No | Not stated |
| [98.css](https://github.com/jdan/98.css) | Windows 98 | No (single era) | No | No | Not stated |
| [7.css](https://github.com/khang-nd/7.css) | Windows 7 | No (single era) | No | No | Not stated |
| [Classicy](https://github.com/robbiebyrd/classicy) | Mac OS 8 (and System 7 appearance) | Yes (React desktop) | React only | No | Not stated |
| [platinum.css](https://github.com/mat-sz/platinum.css) | Mac OS 9 (README: not ready for use) | No | No | No | Not stated |

No other NeXTSTEP CSS library was found (searched 2026-11-27). "Not stated" means no per-value evidence table was found in the project's README or repository root.

- Every value has a row in [EVIDENCE.md](EVIDENCE.md) with a source and a status:
  289 of 475 rows are **measured** from real pixels of the era, 71 **inferred**, 111 **adapted**
  for the web and 4 **third-party**.
- Controls are styled on `button`, `input`, `select`, `textarea`, `fieldset` and `progress`,
  so keyboard, forms and screen readers keep the browser's behaviour. Focus rings,
  forced-colours mode and a 45px touch hit area on title-bar boxes are
  [labelled adaptations](#what-the-era-did-not-have).
- Every value is a `--clio-*` custom property. Import clio.css into a cascade layer and any
  class of yours wins without `!important` ([Theming](#theming)).
- You can re-run the pixel check yourself with `npm run fidelity:public` ([Fidelity](#fidelity)).

## Install & Bundles

Four ways in, from least to most code:

```html
<!-- 1. CDN: the four Classic eras, System 6 by default -->
<link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
<!-- NeXTSTEP is its own file: https://unpkg.com/clio.css@2.2.0/dist/clio.nextstep.css -->
<!-- optional behaviour (menus, scroll bars, window dragging): -->
<script src="https://unpkg.com/clio.css@2.2.0/dist/clio.js" defer></script>
```

```js
// 2. ES modules with a bundler (Vite, esbuild, …), after npm install clio.css
import "clio.css";                         // or "clio.css/nextstep", "clio.css/platinum", …
import { install } from "clio.css/js.esm";
install();                                 // importing alone installs nothing
```

```tsx
// 3. Preact: npm install clio.css clio.css-preact preact
// 4. React:  npm install clio.css clio.css-react react
import { Window, Button, FieldRow } from "clio.css-react";   // or "clio.css-preact"

export const App = () => (
  <Window title="Macintosh HD" style={{ width: "300px" }}>
    <FieldRow><Button>Cancel</Button><Button default>OK</Button></FieldRow>
  </Window>
);
```

jsDelivr works identically (`https://cdn.jsdelivr.net/npm/clio.css@2.2.0/dist/clio.css`).

| File | Draws | Minified | gzip |
| --- | --- | ---: | ---: |
| `dist/clio.css` | The four Classic eras; System 6 by default, `data-era` switches any subtree | 257 kB | 42.9 kB |
| `dist/clio.system6.css` | System 6 only | 127 kB | 25.2 kB |
| `dist/clio.system7.css` | System 7 (colour) as the page default | 142 kB | 27.8 kB |
| `dist/clio.drawingboard.css` | Drawing Board as the page default | 222 kB | 38.8 kB |
| `dist/clio.platinum.css` | Platinum as the page default | 186 kB | 36.0 kB |
| `dist/clio.nextstep.css` | NeXTSTEP 3.3 (its own file, never in `clio.css`) | 178 kB | 34.0 kB |

Sizes are the `*.min.css` builds of this version (gzip level 9); fonts and art load
separately, by relative URL from `dist/fonts/` and `dist/art/`, so serve the `dist` folder
whole (the CDNs do). Vite's default pipeline and esbuild build every file. Lightning CSS builds
the System 6, System 7, Platinum and NeXTSTEP files, but not `clio.css` or
`clio.drawingboard.css`: it refuses relative `url()`s in custom properties. In a server-rendered
React or Preact app, call `install()` from an effect, after hydration
([example](packages/react/README.md)). `dist/components.json` is the machine-readable index: selectors, tokens,
markup and evidence for each component.

## Single-File Examples

Zero-build, open-in-browser demos in [`examples/`](examples):

- [`examples/macos9-platinum-dialog.html`](examples/macos9-platinum-dialog.html) — Mac OS 9 Platinum control panel dialog (tabs, group boxes, bevel buttons, sliders, little arrows, default button)
- [`examples/nextstep-panel.html`](examples/nextstep-panel.html) — NeXTSTEP 3.3 workspace (black key title bar, vertical main menu, column browser, workspace dock, miniaturize & resize bar)
- [`examples/theme-switcher.html`](examples/theme-switcher.html) — Same semantic HTML switched live across `system6`, `system7`, `drawingboard`, and `platinum` via `data-era`

## Eras

| `data-era` | Measured from | What you see |
| --- | --- | --- |
| `system6` (default) | System 6.0.8 in [Infinite Mac](https://infinitemac.org) | 1-bit black and white, striped title bars, dithered desktop |
| `system7` | System 7.5.3 in Infinite Mac | Colour frame and title bar on the System 6 layout |
| `drawingboard` | Mac OS 8.5 with the 8.5b6 Drawing Board theme, in Infinite Mac; control parts from the theme's own pixmaps | Paper, pencil lines and hatched corners (the Appearance theme Apple shipped in betas and withdrew) |
| `platinum` | Mac OS 9.0 in Infinite Mac, and GUIdebook Mac OS 9.0 captures | Grey bevelled controls, ridged title bars, the WindowShade box |
| `nextstep` (`dist/clio.nextstep.css`) | NeXTStep 3.0 in Infinite Mac (the nearest real 3.x system it runs), for NeXTSTEP 3.3's look | Four greys, black key title bars, the vertical main menu, scrollers on the left with their arrows together |

`data-era` works on `<html>` or on any element, so one page can show several Classic eras.
The Mac's arrow and I-beam cursors are on by default; `class="clio-system-cursors"` on
`<html>` brings back the system's.

Drawing Board draws its pencil lines with 128px patterns. Mac OS sometimes starts such a
pattern half a tile along, depending on where the window sits; clio.css starts it at the
element, and `--clio-db-phase: 64px` on a window or control matches the other case.

### NeXTSTEP 3.3

`dist/clio.nextstep.css` draws NeXTSTEP 3.3 on the same markup: the menu bar becomes the
vertical main menu (titled by its `aria-label`, submenus hanging level with its top), the
collapse box becomes the miniaturize button, the close box moves to the right, and a window
with a zoom box gets the resize bar instead (NeXT had no zoom). With clio.js the main menu is
a column for the keyboard as well (Up and Down between titles, Right into a submenu), and
NeXT's own arrow and I-beam cursors replace the Mac's. `data-clio-depth="2bit"` gives a
black-and-white NeXT's workspace. `.window.main` is a main window that is not key. Seven components exist only there: `.browser` (the column browser),
`.pull-down`, `.dock`, `.miniwindow`, `.color-well`, `.form` and `.shelf` (the File Viewer's shelf). With clio.js the scrollers sit on the left with both arrows
together, as measured; without it the browser keeps its own bar on the right. Helvetica is
named locally; elsewhere Clio Sans NX (Liberation Sans 2, OFL, renamed) is fitted to NeXT's
screen font: whole-pixel advances and no kerning, within 0.6px of NeXT's label widths.
NeXTSTEP never enters `clio.css`.

## Components

39 entries, the same as `dist/components.json`. Each name links to its docs page with
markup, tokens and evidence; the selectors are the first ones listed in the JSON.

| Component | Selectors |
| --- | --- |
| [Window](https://clio-css.aaronlau.me/window.html) | `.window`, `.window.inactive`, `.title-bar`, `.title-bar > .title` |
| [Menu bar and menus](https://clio-css.aaronlau.me/menu.html) | `.menu-bar`, `[role=menubar]`, `.menu`, `[role=menu]` |
| [Push button](https://clio-css.aaronlau.me/button.html) | `button`, `.btn`, `.default`, `.btn-default` |
| [Check box](https://clio-css.aaronlau.me/checkbox.html) | `input[type=checkbox]`, `label > input[type=checkbox]`, `.field-row` |
| [Radio button](https://clio-css.aaronlau.me/radio.html) | `input[type=radio]` |
| [Text field](https://clio-css.aaronlau.me/text-field.html) | `input[type=text]`, `input[type=search]`, `input[type=email]`, `input[type=password]` |
| [Pop-up menu](https://clio-css.aaronlau.me/select.html) | `select`, `select[multiple]`, `select[size]` |
| [List box](https://clio-css.aaronlau.me/listbox.html) | `.listbox`, `[role=listbox]`, `[role=option]`, `[aria-selected=true]` |
| [Scroll bar](https://clio-css.aaronlau.me/scrollbar.html) | `.window-pane`, `.clio-scroll`, `html.clio-scrollbars`, `::-webkit-scrollbar` |
| [Dialogs and alerts](https://clio-css.aaronlau.me/dialog.html) | `.modal-dialog`, `.alert-box`, `.standard-dialog`, `.modeless-dialog` |
| [Group box](https://clio-css.aaronlau.me/fieldset.html) | `fieldset`, `legend` |
| [Progress bar](https://clio-css.aaronlau.me/progress.html) | `progress` |
| [Tabs](https://clio-css.aaronlau.me/tabs.html) | `[role=tablist]`, `[role=tab]`, `[aria-selected=true]`, `[role=tabpanel]` |
| [Control Strip](https://clio-css.aaronlau.me/control-strip.html) | `.control-strip`, `.control-strip.is-collapsed`, `.control-strip-scroll`, `.control-strip-scroll-back` |
| [Desktop and icons](https://clio-css.aaronlau.me/desktop.html) | `.desktop`, `.icon`, `.icon > img`, `.icon > figcaption` |
| [Disclosure triangle](https://clio-css.aaronlau.me/disclosure.html) | `.disclosure`, `.disclosure[aria-expanded=true]`, `details > summary`, `details[open] > summary` |
| [List view](https://clio-css.aaronlau.me/list-view.html) | `.list-view`, `.list-view th[aria-sort]`, `.list-view th.sort-direction`, `.list-view td.sorted` |
| [Slider](https://clio-css.aaronlau.me/slider.html) | `input[type=range]`, `input[type=range].ticks` |
| [Little arrows](https://clio-css.aaronlau.me/little-arrows.html) | `.little-arrows`, `.little-arrows > .up`, `.little-arrows > .down`, `.little-arrows[aria-disabled=true]` |
| [Bevel button](https://clio-css.aaronlau.me/bevel-button.html) | `.bevel`, `.bevel.menu`, `.bevel[aria-pressed=true]`, `.bevel:active` |
| [Chasing arrows](https://clio-css.aaronlau.me/chasing-arrows.html) | `.chasing-arrows` |
| [Help button](https://clio-css.aaronlau.me/help-button.html) | `.help-button` |
| [Image well](https://clio-css.aaronlau.me/image-well.html) | `.image-well` |
| [Help balloon](https://clio-css.aaronlau.me/balloon.html) | `.balloon` |
| [Rounded-corner window](https://clio-css.aaronlau.me/rounded-window.html) | `.rounded-window`, `.rounded-window.inactive`, `.rounded-title`, `.rounded-title > .close` |
| [Side-title utility window](https://clio-css.aaronlau.me/side-utility-window.html) | `.window.utility.side`, `.window.utility.side.inactive` |
| [Placard](https://clio-css.aaronlau.me/placard.html) | `.placard`, `.placard[aria-disabled=true]` |
| [Split bar](https://clio-css.aaronlau.me/split-bar.html) | `.split-view`, `.split-bar`, `.split-line` |
| [Browser (NeXTSTEP)](https://clio-css.aaronlau.me/browser.html) | `.browser`, `.browser > .listbox`, `.browser .branch` |
| [Pull-down list (NeXTSTEP)](https://clio-css.aaronlau.me/pull-down.html) | `.pull-down` |
| [Workspace dock (NeXTSTEP)](https://clio-css.aaronlau.me/dock.html) | `.dock`, `.dock > li`, `.dock > .not-running` |
| [Miniwindow (NeXTSTEP)](https://clio-css.aaronlau.me/miniwindow.html) | `.miniwindow`, `.miniwindow > .miniwindow-title` |
| [Color well (NeXTSTEP)](https://clio-css.aaronlau.me/color-well.html) | `.color-well`, `.color-well[aria-pressed=true]` |
| [Form (NeXTSTEP)](https://clio-css.aaronlau.me/form.html) | `.form`, `.form > label` |
| [File Viewer shelf (NeXTSTEP)](https://clio-css.aaronlau.me/shelf.html) | `.shelf` |
| [Combo box](https://clio-css.aaronlau.me/combo-box.html) | `.combo-box`, `.combo-box > input`, `.combo-box > button` |
| [Open and Save dialog](https://clio-css.aaronlau.me/nav-dialog.html) | `.nav-dialog`, `.nav-location`, `.nav-shortcuts`, `.nav-files` |
| [Standard File dialog](https://clio-css.aaronlau.me/standard-file.html) | `.standard-file`, `.sf-browse`, `.sf-side`, `.sf-disk` |
| [Type and tokens](https://clio-css.aaronlau.me/typography.html) | `.clio`, `.text`, `.heading`, `.display` |

Where an era never had a control (tabs or sliders in System 6, for example), it borrows a
later era's so a page keeps working when it switches era; [dev/COVERAGE.md](dev/COVERAGE.md)
checks every control and window in Apple's 1987, 1992 and Mac OS 8 guidelines, era by era.

States and layouts you ask for in the markup:

| Write | Get |
| --- | --- |
| `<input type="range" class="vertical">` | An upright slider, with or without `.ticks` |
| `aria-invalid="true"` on a field, text area or `select` | A red frame; change it with `--clio-invalid` |
| `aria-disabled="true"` on a button, tab or menu item | The dimmed look, for a control that should keep its place in the Tab order |
| `aria-selected="true"` on a `.list-view` row | A selected row; put the name in `<span class="name">` to light the name alone |
| `style="--clio-level: 1"` on a `.list-view` row or a `<details>` | One outline level, 24px in |
| `data-clio-tabs` on a `role="tablist"` | clio.js switches the panels named by `aria-controls` |
| `dir="rtl"` | Menus, the combo box and the Open and Save dialogs change sides; window frames stay as the Mac drew them |

**Coming from [system.css](https://github.com/sakofchit/system.css)?** Its markup works
unchanged: `.title-bar button.close`, `button.resize`, `.inactive-title-bar`,
`.window-pane`, `.details-bar`, `.separator`, `.btn`, `.btn-default`, `.standard-dialog`,
`.modal-dialog`, `.alert-box`, `.outer-border`, `.inner-border`, `.field-row` and
`role="menu-bar"` / `role="menu-item"` menus.

## clio.js (optional)

```html
<script src="https://unpkg.com/clio.css@2.2.0/dist/clio.js" defer></script>
```

No dependencies; 90.7 kB, or 59.4 kB as `dist/clio.min.js`. clio.css works without it.
As a module: `import { install } from "clio.css/js.esm"; install();` (importing alone
installs nothing; `api` is the same object as `window.clio`).
With it:

- Buttons, check boxes, radio buttons and title-bar boxes track the pointer as the Mac's
  controls did; Return clicks a dialog's `.default` button, Esc or Cmd-. its cancel button.
- Menus track a press-and-drag, open submenus, and work from the keyboard as an
  application menu bar. A menu longer than the window scrolls with the era's arrow rows.
- `<select>` opens as the era's pop-up menu (touch screens keep the system picker).
- Scroll areas get the era's scroll bars as elements.
- Windows positioned `absolute` or `fixed` drag by the title bar, with a keyboard
  alternative; so do `<dialog>` windows opened with `showModal()`. The collapse box folds a
  window to its title bar.
- Text fields in a `.window` get TextEdit's blinking insertion point.
- Optional interface sounds, from packs you build yourself.

Types for `window.clio` ship as `dist/clio.d.ts`. `data-clio-js="off"` on any element
leaves it alone.

<details>
<summary>Details: controls, menus, pop-ups, windows, caret, centring, scroll bars</summary>

- A pressed control lets go while the pointer is off it, presses again on return, and does
  nothing if released outside. A dialog's default or cancel button shows pressed for 8
  ticks before it fires; the cancel button is `data-clio-cancel` or `value="cancel"`.
- Menus: release on an item to choose it (it blinks three times first, as Mac OS 9 does),
  drag across titles to switch menus; submenus open after 9 ticks and stay while you head
  for them. Mac OS 8 and 9 keep a clicked menu open. From the keyboard the bar is one Tab
  stop, a title's menu previews on focus, arrow keys, Home/End and Esc work one level at a
  time, and Tab out closes all. Command-key equivalents written as `<kbd>⌘N</kbd>` run
  their item on menu bars marked `data-clio-shortcuts`.
- `<select>` is drawn by the browser where `appearance: base-select` is supported
  (Chrome 135, Safari 27) and the pointer is a mouse or trackpad, by clio.js elsewhere.
  Drawing Board's pop-ups carry a pencil shade the browser's picker cannot, so clio.js
  draws those in every browser.
- Window dragging shows the era's grey outline and moves the window on release (mark any
  other window `data-clio-drag`). Each movable window gets a move button, hidden until it
  has keyboard focus: arrow keys move it 16px (Shift: 1px), Return opens a menu of moves
  (a right click on the title bar opens it too), and a polite live region says where it
  went. `data-clio-shade="dblclick"` adds collapse on double click.
  `clio.zoomRects(from, to)` draws the Finder's zoom rectangles.
- The insertion point is a 1px line that inverts what is under it, blinking at the era's
  rate (32 ticks in System 6 and 7, 48 in Mac OS 8 and 9; lit and still under reduced
  motion). The browser's caret returns while text is selected or an input method is
  composing, and stays in right-aligned, centred and right-to-left fields;
  `data-clio-caret="off"` keeps it everywhere.
- Centred labels whose text would start on a half pixel get one more pixel at their end,
  so every engine lands on the Mac's `floor(spare / 2)`; measured when fonts load and on
  resize, never per frame (`data-clio-centre="off"`).
- Scroll bars keep the era's fixed scroll-box length, repeat while an arrow is held and
  page on a click in the lane; System 6 and 7 drag an outline of the box, Mac OS 8 and 9
  scroll live. `data-clio-scrolling="smart"` turns on Smart Scrolling. The scroller becomes
  `box-sizing: border-box` and gets a first child, `.clio-sb-anchor`; flex and grid
  scrollers, `textarea` and `select` keep the browser's bar.

</details>

<details>
<summary>Sounds</summary>

None ship: the sounds belong to Apple and to the sets' authors. Build a pack from your own
copies of the Mac OS 8.5–9 Appearance sound sets and System alert sounds with
`npm run soundset` (`tooling/soundset.py`, into the git-ignored `packs/`), serve it, then:

```js
await clio.sounds.use("packs/sets/platinum-sounds/manifest.json");
await clio.sounds.use("packs/alerts/platinum/manifest.json");
```

A sound set plays for Drawing Board and Platinum (`{ era }` to choose; System 6 and 7 had
no interface sounds), an alert list for its own eras. `clio.play("alert")` plays the era's
alert sound. `data-clio-sounds="menus windows controls finder"` keeps those classes
(`"none"`: silent), `clio.sounds.muted = true` silences the page, a hidden page is silent,
and each sound fires a `clio:sound` event. `dist/clio-sounds-panel.js` draws Appearance >
Sound's controls for a site: `clioSoundsPanel(element, { base: "https://…/packs/" })`.
What was measured and what is inferred: the sound rows in [EVIDENCE.md](EVIDENCE.md); the pack
format is described at the top of `tooling/soundset.py`.

</details>

## Contract and tokens

`clio.css/contract` is what a host checks itself against: the eras, each component's
selectors, aliases and tokens, and each era's page-default token values, typed to the
token names. `clio.css/tokens/<era>.json` has the values alone.

```js
import contract from "clio.css/contract";
contract.tokens.nextstep["--clio-titlebar-height"];   // "22px"
```

## Preact and React

```bash
npm install clio.css clio.css-preact   # or clio.css-react
```

The 39 components are written once in JSX (`packages/components`) and published as
[`clio.css-preact`](packages/preact/README.md) and [`clio.css-react`](packages/react/README.md),
same version as clio.css. Each renders exactly the markup documented here, checked in both
frameworks by `npm test` and, from the packed tarballs, by `npm run verify`. They are
controlled components with no behaviour of their own: load clio.css beside them, and clio.js
for behaviour.

## Old browsers: clio.html32

```bash
npx clio-html32 --src ./site --out ./dist-html32 --era system7 --check-links
```

[`clio.html32`](packages/clio-html32/README.md) converts a static site into HTML 3.2 and GIFs
for Netscape 3/4 and Internet Explorer 3–5 on a real Classic Mac: no script, no CSS. Windows,
title bars and menus are cut from clio.css in any of the five eras. It needs only Node and
Chromium (through Playwright), and has its own version number. This site's own
[retro edition](https://clio-css.aaronlau.me/retro/) is made with it.

## Theming

Tokens are declared on `:root` (System 6) and re-declared under `[data-era="system7"]`,
`[data-era="platinum"]` and `[data-era="drawingboard"]` (Drawing Board shares Platinum's
block, then overrides it). Override any of them on any element:

```css
.my-app {
  --clio-selection-bg: #333399;
  --clio-button-radius: 4px;
}
```

To restyle a part with a class of your own, import clio.css into a layer. Styles outside a
layer beat styles inside one, so your class wins in every era:

```css
@import "clio.css" layer(clio);            /* before any other rule */

.my-window { background: ivory; }
```

Without the layer a plain class wins almost everywhere in System 6 and 7, but it loses to many
of the Drawing Board, Platinum and NeXTSTEP rules, which are scoped by `data-era`. The layer
works both ways: an unlayered reset (`* { padding: 0 }`) then beats clio.css too, so put a reset
in an earlier layer. With Tailwind 4, name the order first:
`@layer theme, base, clio, components, utilities;`.

The full list is in the docs under [Type and tokens](https://clio-css.aaronlau.me/typography.html)
and in each component's `tokens` in `dist/components.json`.

### Chinese, Japanese and Korean

Set `lang` (`zh-Hant`/`zh-TW`, `zh-Hans`/`zh`, `ja`, `ko`) on `<html>` or any element and
the chrome and text take that language's fonts: the period bitmap font if installed
(Taipei, Beijing, Osaka, Seoul), then Fusion Pixel 12px cut to that font's character set
(Big5 93.7%, GB 2312 99.1%, JIS X 0208 99.5%, KS X 1001 97.4% covered), then the period
outline family. Each language's file (176–322 kB) loads only for text in that language.
Rows, line heights and baselines do not change: KanjiTalk 7.5.3 and Mac OS 9.0 with the
Chinese Language Kits draw CJK at the Roman geometry. Override the stack with
`--clio-font-cjk`.

## Visual Preview & Badges

[![npm](https://img.shields.io/npm/v/clio.css)](https://www.npmjs.com/package/clio.css)
[![licence](https://img.shields.io/npm/l/clio.css)](LICENSE)
[![clio.min.css gzip](https://img.shields.io/badge/clio.min.css-42.9%20kB%20gzip-blue)](#install--bundles)
[![dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

<img src="assets/eras@2x.png" width="760" alt="The same window and alert drawn by clio.css in System 6, System 7, Drawing Board, Platinum and NeXTSTEP">

The same markup in five eras, rendered by clio.css in Chromium
([`tooling/readme-eras.ts`](tooling/readme-eras.ts); 1x: [`assets/eras.png`](assets/eras.png)).

## Fonts

clio.css ships no Apple font files. The Clio fonts are pixel reconstructions, read glyph
by glyph from the running systems and built as new font files; the letterforms are
Apple's, which is why the fonts have other names. Licences and the legal note:
[THIRD-PARTY.md](THIRD-PARTY.md#fonts).

| Font | What it is | Used for | Licence |
| --- | --- | --- | --- |
| Clio Sans '84 | Chicago 12, from System 6.0.8 | System 6 and 7 chrome | MIT (clio.css) |
| Clio Text '84 (12 and 9) | Geneva 12 and 9, from System 6.0.8 | System 6 and 7 text | MIT (clio.css) |
| Clio Sans '97 (+ Title, Exact, Display) | Charcoal 12 from Mac OS 9.0; Display traced from Charcoal at 72 points | Drawing Board and Platinum chrome | MIT (clio.css) |
| Virtue 3.2.1 | Marty P. Pfeiffer's reworking of Charcoal, © [Scooter Graphics](https://www.scootergraphics.com/) | `data-clio-font="virtue"` | Shipped unchanged by the author's permission, for clio.css only |
| Fusion Pixel Font 12px | TakWolf's pixel font, cut per language | CJK stand-in | SIL OFL 1.1 |
| ChicagoFLF | Robin Casady's outline revival of Chicago | System 6 and 7 `.display` text | Public domain |
| Asap | Omnibus-Type's outline sans | Platinum and Drawing Board fallback | SIL OFL 1.1 |
| Clio Sans NX | Liberation Sans 2 (Red Hat), subset and renamed | NeXTSTEP fallback for Helvetica | SIL OFL 1.1 |

If Charcoal is installed, the Drawing Board and Platinum stacks use it first.
`data-clio-font="truth"` uses Truth FB, which you install or load yourself. Window titles
and button labels use the **Exact** variants, whose antialiasing levels take the colours
the real screen shows; if you recolour them, set `--clio-font-window-title` or
`--clio-font-button` to a stack without "Exact".

## Fidelity

`npm run fidelity` renders specimens in Chromium at 1x and compares them pixel by pixel
with captures of each era. From [FIDELITY.md](FIDELITY.md) (run of 2026-12-22):

| Era | Reference | Specimens at 100.0% same |
| --- | --- | ---: |
| System 6 | System 6.0.8 in Infinite Mac (1-bit) | 26 of 26 |
| System 7 | System 7.5.3 in Infinite Mac | 30 of 30 |
| Drawing Board | Mac OS 8.5 + 8.5b6 theme in Infinite Mac | 59 of 61 |
| Platinum | Mac OS 9.0 in Infinite Mac | 61 of 61 |
| Platinum | GUIdebook Mac OS 9.0 captures | 7 of 7 |
| NeXTSTEP | NeXTStep 3.0 in Infinite Mac | 41 of 41 |

The two Drawing Board specimens below 100% are the open pop-up menu (97.3%), whose text is
antialiased over the paper. NeXTSTEP is measured on 3.0 because Infinite Mac runs no 3.3. The
same file has the WebKit, Firefox, 2x and 3x results (231 specimens compared). Its five
`nx-ais6-*` rows compare with AI System 6's own drawn tiles, a check of agreement rather than
fidelity, and are left out above. The three CJK specimens were not compared in that run: their
frames were not on the machine that ran it.

### What you can check yourself

The captures are Apple's pixels, so they are not in this repository. What is committed instead is
[`test/fidelity-digests.json`](test/fidelity-digests.json): for each specimen, the SHA-256 of
its reference crop (thresholded to 1-bit where the comparison is, masked pixels left out).
225 of 234 specimens are publicly checkable:

```bash
git clone https://github.com/surfine/clio.css && cd clio.css
npm ci && npx playwright install chromium
npm run fidelity:public    # renders each specimen and compares it with its digest
```

A digest proves "identical" or "not identical", nothing in between, so it covers only the
specimens the full run found 100% identical. The 9 it cannot cover, each with its reason in the
digest file: the two Drawing Board pop-up menus (97.3%), three CJK specimens whose frames
were not on the machine that wrote the digests, and the four `nx-ais6-*` specimens, which
compare with AI System 6's own drawn tiles (agreement, not fidelity). The percentages, the
diff images, the 2x/3x runs and the reference captures themselves need `npm run fidelity` and
the author's private AI System 6 checkout.

At whole-number pixel ratios (2x, 3x) the art is magnified by nearest neighbour, so every
Mac pixel becomes a solid block; at fractional ratios the browser's smoothing stays.

### What the era did not have

What the era never had is adapted, not imitated, and labelled **adapted** in EVIDENCE.md:
keyboard focus rings, larger controls on `pointer: coarse` (title-bar boxes get a 45px hit
area while their art stays 11px), solid grey instead of a dithered disabled state, and
system controls in forced-colours mode, a frame round invalid fields, upright sliders outside
NeXTSTEP, mirrored right-to-left menus, and printed pages that keep the state of each control.
The chasing arrows, menu blinks, zoom rectangles
and caret blink honour `prefers-reduced-motion`.

On an iPhone, Safari zooms in when someone taps a field whose text is under 16px, and the eras'
text is 12px. If your page should not zoom, set a larger `--clio-font-size` on its fields.

## Versions and support

**Only 2.x is maintained** (since 2026-11-27). 2.0 has 1.1.1's CSS rules unchanged (checked
by `npm run verify` against the 1.1.1 tarball), so moving from 1.x renders the same; 1.x,
declared the Classic long-term line on 2026-11-18, gets no further releases. 2.x is supported
for at least 12 months from 2.0.1.

Within 2.x these stay compatible: the selectors and aliases in `components.json`; every
`--clio-*` name and its meaning (its value may change when a measurement corrects it, recorded
in the CHANGELOG with its evidence row); each component's markup; the `dist/` file paths and
`exports` keys, whose rules change only as recorded fixes; the shape of `clio.css/contract`
and `clio.css/tokens/<era>.json`; and the keys and types of `window.clio`. Not promised:
values a better measurement corrects, clio.js's internals, the docs site and tooling.
The component packages promise the DOM they render (it is `components.json`'s markup) and
otherwise follow semver only: their component names and props may change in a minor version,
with a CHANGELOG note. Every value that is not a plain measurement is labelled inferred or
adapted in [EVIDENCE.md](EVIDENCE.md), with its reason.

## Browser support

Current Chrome, Edge, Safari and Firefox. Uses `:where()`, `:has()` and custom properties.
Scroll-bar parts drawn by the stylesheet need `::-webkit-scrollbar` (Chromium and Safari);
Firefox gets the era's colours only, or full scroll bars with clio.js.

## Contributing

```bash
npm install
npm run build      # dist/, docs/, llms.txt, EVIDENCE.md from packages/core/src
npm test           # build + static checks
npm run fidelity:public   # pixel check against the committed digests
npm run verify     # the release gate: fresh clone, packs, baselines, docs, links
npm run fidelity   # full pixel check (needs the author's AI System 6 checkout)
```

Commits made with AI tools say so in an `Assisted-by:` trailer, the form Fedora's AI policy uses.
Every new or changed value needs an evidence row with an honest status; see
[AGENTS.md](AGENTS.md). Scope is fixed: Classic Mac OS and NeXTSTEP, no new eras (Mac OS X is a
separate project, clio.wasm). How the eras were measured: [dev/LESSONS.md](dev/LESSONS.md).
`node tooling/readme-eras.ts` re-renders the README image.

## Licence

MIT, see [LICENSE](LICENSE). Bundled fonts and art, and their licences, are listed in
[THIRD-PARTY.md](THIRD-PARTY.md).

clio.css is not affiliated with or endorsed by Apple Inc. Macintosh, Mac OS, Chicago,
Geneva and Charcoal are trademarks of Apple Inc., named only to describe the eras
recreated.
