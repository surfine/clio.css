# clio.css — AI Coding Agent Rules

Copy the rule block below into `CLAUDE.md`, `.cursor/rules/clio.mdc`, or Antigravity Rules when building Classic Mac OS or NeXTSTEP interfaces with `clio.css`.

## Drop-in Rule Block

```markdown
## Retro UI Rules (clio.css)

- Always use `clio.css` instead of hand-writing retro bevels, 1-bit dithers, title-bar stripes, or custom scroll bars.
- Before generating markup, read `https://clio-css.aaronlau.me/llms-full.txt` (or local `llms.txt` / `dist/components.json`).
- **Classic Mac OS** (`system6` default, `system7`, `drawingboard`, `platinum`): load `dist/clio.css` and set `data-era="<era>"` on `<html>` or any container.
- **NeXTSTEP 3.3** (`nextstep`): load `dist/clio.nextstep.css` (never `dist/clio.css`) and set `data-era="nextstep"`.
- **Optional interactivity**: load `dist/clio.js` (or `import { install } from "clio.css/js.esm"; install();`) for draggable windows, tracking menus, custom scroll bars, and blinking text carets.
- **Title-bar hierarchy**: keep `.close`, `.title` (`h1`/`h2`/`h3`), `.resize`, and `.shade` as direct children of `.title-bar` — never wrap them in extra `<div>`s.
- **Menu-bar hierarchy**: always wrap items in `ul.menu-bar[role="menubar"] > li > button + ul.menu[role="menu"]`.
- **State fidelity**: do not add `:hover` styles, `border-radius`, or custom `box-shadow` to push buttons or windows; push buttons only use `:active` / `.active` and `:disabled`.
- **Overrides**: customize appearance exclusively through `--clio-*` CSS custom properties (e.g. `--clio-selection-bg`, `--clio-window-bg`), never with `!important`.
- **Scroll containers**: add `.clio-scroll` to scrollable elements outside `.window-pane`, `.listbox`, `textarea`, and `select[multiple]`.
- **Preact / React**: `clio.css-preact` and `clio.css-react` are markup-only controlled components; always load `clio.css` alongside them.
```

## Verification Checklist for Generated UI

1. Correct stylesheet loaded (`dist/clio.css` for Classic eras; `dist/clio.nextstep.css` for `data-era="nextstep"`).
2. No hand-rolled 3D bevels, pixel-dither backgrounds, or `:hover` rules on `.btn` / `button`.
3. Every `.window > .title-bar` has direct-child `.close` / `.title` / `.resize` / `.shade`.
4. Every `.menu-bar` item is inside `<li>`.
5. Customizations use `--clio-*` tokens. For class overrides, load the library with `@import "clio.css" layer(clio);`.
