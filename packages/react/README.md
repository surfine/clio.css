# clio.css-react

clio.css's 39 components (windows, menus, controls, dialogs, the NeXTSTEP dock…) as React
components. Each renders exactly the markup documented at https://clio-css.aaronlau.me/,
so the look comes from [clio.css](https://www.npmjs.com/package/clio.css) itself and the
behaviour (menu tracking, scroll bars, dragged outlines) from its optional clio.js. The
components are controlled: props in, events out, no state or behaviour of their own.

```bash
npm install clio.css clio.css-react react react-dom
```

```tsx
import "clio.css";                          // with a bundler; or link dist/clio.css
import { install } from "clio.css/js.esm"; // optional: clio.js's behaviour
import { Window, Button, FieldRow } from "clio.css-react";

install();

export const App = () => (
  <div data-era="platinum">
    <Window title="Macintosh HD" style={{ width: "300px" }}>
      <FieldRow>
        <Button>Cancel</Button>
        <Button default>OK</Button>
      </FieldRow>
    </Window>
  </div>
);
```

Set the era with `data-era` on any ancestor: `system6` (default), `system7`, `drawingboard`,
`platinum`. NeXTSTEP needs `clio.css/nextstep` instead of the default stylesheet; `Browser`,
`ColorWell`, `Dock`, `DockItem`, `Form`, `Miniwindow`, `PullDown` and `Shelf` are drawn only there.

### Server-rendered pages

clio.js adds elements and classes to windows and scroll areas. If it starts before hydration, the
page no longer matches the server's HTML and the framework reports a mismatch. So in a
server-rendered app, don't call `install()` at module level and don't load `dist/clio.js` with a
`<script>`. Start it from an effect in the root component, which runs after hydration:

```tsx
import { useEffect } from "react";
import type { ReactNode } from "react";
import { install } from "clio.css/js.esm";

export function Root({ children }: { children: ReactNode }) {
  useEffect(install, []);
  return <div data-era="platinum">{children}</div>;
}
```

`install()` is safe to call twice, and clio.js picks up windows added later. Parts that hydrate
after the root (under `<Suspense>`, or streamed) can still be reached too early: put
`data-clio-js="off"` on them, or call `install()` once they are in place.

The package is marked `"use client"`, so a React Server Component can import and render any of its
components. As with every client component, it cannot pass them event handlers.

### Lightning CSS

Vite's default CSS pipeline and esbuild build every stylesheet. Lightning CSS (Vite's
`css.transformer: "lightningcss"`; Parcel uses it too) rejects a relative `url()` inside a custom
property, which decides what you can import under it:

| Import | With Lightning CSS |
| --- | --- |
| `clio.css/system6`, `/system7`, `/platinum`, `/nextstep`, and their `.min` files | builds |
| `clio.css`, `clio.css/min`, `clio.css/drawingboard`, `clio.css/drawingboard.min` | does not build: their Drawing Board art stays in files |

For the second row, keep Vite's default transformer, or copy the package's `dist` folder to your
static files and link the stylesheet from HTML.

## Components

`AlertBox`, `Balloon`, `BevelButton`, `Browser`, `Button`, `ChasingArrows`, `Checkbox`, `ClioScope`, `ColorWell`, `ComboBox`, `ControlStrip`, `ControlStripModule`, `Desktop`, `DesktopIcon`, `Disclosure`, `Dock`, `DockItem`, `FieldRow`, `Fieldset`, `Form`, `HelpButton`, `ImageWell`, `ListView`, `ListViewCell`, `ListViewHeader`, `ListViewRow`, `Listbox`, `ListboxOption`, `LittleArrows`, `MenuBar`, `MenuBarItem`, `MenuItem`, `MenuSeparator`, `Miniwindow`, `NavDialog`, `Placard`, `Progress`, `PullDown`, `Radio`, `RoundedWindow`, `ScrollArea`, `Select`, `Shelf`, `Slider`, `SortDirectionHeader`, `SplitBar`, `SplitLine`, `SplitView`, `StandardDialog`, `StandardFile`, `Tab`, `TabList`, `TabPanel`, `Text`, `TextArea`, `TextField`, `UtilityWindow`, `Window`.

Props are typed (`dist/types`); each component's markup, tokens and evidence are on the docs
site under the same name, and `clio.css/components.json` lists them for tools.

- **Forms.** Only `Button` submits the form around it. Every other control (title-bar boxes, tabs,
  little arrows, menu items, …) is `type="button"`; pass `type` to change one that takes props.
- **Collapsing a window.** Without the `collapsed` prop, clio.js folds a `Window` or
  `UtilityWindow` when its box is clicked, and your next render that changes the window's classes
  (`inactive`, say) unfolds it. Pass `collapsed` to own the state; clio.js then leaves the box alone:

  ```tsx
  <Window title="Notes" shade collapsed={folded} onShade={() => setFolded(!folded)} />
  ```

  clio.js still folds the window on a double click where you set `data-clio-shade="dblclick"`, and
  from `clio.collapse()`. It then sends a bubbling `clio:collapse` event with `detail.collapsed`;
  copy that into your state.
- **Boxes.** `closable={false}` and `zoomable={false}` leave out a `Window`'s close and zoom boxes. In
  NeXTSTEP `zoomable={false}` removes the resize bar, the look of a window with a fixed size.
- **Labels.** `label` on `TextField`, `TextArea` and `Select` is tied to the control by `id`, or by a
  generated one.
- **`ComboBox`** passes `value`, `onChange`, `name`, `disabled`, `id`, `ref` and the rest to its
  `<input>`; `className` and `style` go to the box around it. Name the field with `inputLabel`, or
  with `id` and a label of your own.
- **`Checkbox`** takes `indeterminate` for the mixed state.
- **`ListViewRow`** takes `selected`, and `level` for an outline's depth. To light only the name of a
  selected row, put it in `<span className="name">`.

## Versions

- Same version number as clio.css; the peer range is `clio.css >= 2.0.0` and react >= 19 (and react-dom to render).
- The DOM each component renders is part of clio.css's markup: it changes only with
  clio.css's, and both are checked to match `components.json` in `npm test` and, from the
  packed tarballs, in `npm run verify`.
- Component names and props follow semver only and are not part of clio.css's long-term
  promise: they may change in a minor version, with a CHANGELOG note. The rendered DOM is.

## Source

Written once in JSX in [`packages/components`](https://github.com/surfine/clio.css/tree/main/packages/components),
which builds this package and its Preact twin (`clio.css-preact`). Both are checked to render the
markup in clio.css's `components.json`; where each value comes from is in
[EVIDENCE.md](https://github.com/surfine/clio.css/blob/main/EVIDENCE.md).

MIT, see [LICENSE](LICENSE). Not affiliated with or endorsed by Apple Inc. or NeXT.
