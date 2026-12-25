// English: the source text of the site.
import type { Text } from "./types.ts";

export const en: Text = {
  title: "clio.css — Classic Mac OS and NeXTSTEP in CSS: System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP 3.3",
  description:
    "Classic Mac OS and NeXTSTEP in CSS: System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP 3.3 windows, menus and controls, measured from real pixels. MIT.",
  pageTitle: (name) => `${name} — clio.css`,
  pageDescription: (name, summary) => `${name} in clio.css, for System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP. ${summary}`,
  ogAlt: "A System 6 window and a Mac OS 9 Platinum window drawn with clio.css",
  skip: "Skip to the page",
  menu: { home: "Home", readMe: "Read Me", installer: "Installer", evidence: "Evidence policy", retro: "For 1990s browsers", find: "Find…", about: "About clio.css…" },
  groups: {
    windows: { menu: "Windows", title: "Windows and desktop" },
    controls: { menu: "Controls", title: "Controls" },
    lists: { menu: "Lists", title: "Lists and type" },
  },
  contents: "Contents",
  components: "Components",
  era: "Era:",
  eraSlide: "Drag from System 6 to Platinum:",
  copy: "Copy",
  copied: "Copied",
  copyHtml: "Copy HTML",
  example: "Example: ",
  readMe: {
    title: "clio.css Read Me",
    lede: (
      <>
        clio.css draws the windows, menus and controls of Classic Mac OS and NeXTSTEP on plain HTML elements. It has five eras: <strong>System 6</strong>,{" "}
        <strong>System 7</strong>, Mac OS 8.5’s withdrawn <strong>Drawing Board</strong> theme, <strong>Mac OS 9 Platinum</strong> and <strong>NeXTSTEP 3.3</strong>.
      </>
    ),
    packageTitle: "In the package",
    packageItems: (n) => [
      <>{n.components} components. Each has a page with a live example, its markup, its tokens and its evidence.</>,
      <>
        {n.rows} values, each with a source: {n.measured} measured from real pixels of the era, {n.inferred} inferred, {n.adapted} adapted for the web and {n["third-party"]}{" "}
        third-party.
      </>,
      <>
        CSS and small SVGs. <code>clio.js</code> is optional: it adds held controls, Return and Esc in dialogs, and scroll bars with the era's fixed scroll box.
      </>,
      <>
        Every value is a <code>--clio-*</code> custom property. Import clio.css with <code>layer(clio)</code> and your own classes win in every era.
      </>,
      <>No screenshots, icons or Apple fonts. MIT.</>,
    ],
    erasTitle: "Eras",
    erasHead: ["Era", "data-era", "Measured from", "Year"],
    erasDefault: "the default",
    erasOwnFile: "its own file",
    measuredFrom: {
      system6: "System 6.0.8",
      nextstep: "NeXTStep 3.0, for NeXTSTEP 3.3's look",
      system7: "System 7.5.3",
      drawingboard: "Mac OS 8.5 with the 8.5b6 Drawing Board theme",
      platinum: "Mac OS 9.0",
    },
    erasNote: (
      <>
        Put <code>data-era</code> on <code>{"<html>"}</code>, or on any element, to switch everything inside it. NeXTSTEP is <code>clio.nextstep.css</code>, a file of its own.
      </>
    ),
    systemCss: (
      <>
        Coming from system.css? Its markup works unchanged: <code>.window</code>, <code>.title-bar</code> with <code>button.close</code> and <code>button.resize</code>,{" "}
        <code>.details-bar</code>, <code>.window-pane</code>, <code>.btn</code>, <code>.btn-default</code>, <code>.standard-dialog</code>, <code>.modal-dialog</code>,{" "}
        <code>.alert-box</code>, <code>.field-row</code> and <code>role="menu-bar"</code> menus.
      </>
    ),
    agents: ({ root }) => (
      <>
        For AI agents: <a href={`${root}llms.txt`}>llms.txt</a> (summary and links), <a href={`${root}llms-full.txt`}>llms-full.txt</a> (every component's markup and the full
        stylesheet) and <a href={`${root}components.json`}>components.json</a> (selectors, tokens, markup and evidence per component).
      </>
    ),
  },
  installer: {
    title: "Installer",
    mode: "Install:",
    easy: "Easy Install",
    custom: "Custom Install",
    options: "Custom Install",
    use: "Use as:",
    uses: { html: "A stylesheet link", esm: "ES modules with a bundler", preact: "Preact components", react: "React components" },
    sheet: "Eras:",
    sheets: {
      all: "The four Mac OS eras",
      system6: "System 6 only",
      system7: "System 7 only",
      drawingboard: "Drawing Board only",
      platinum: "Platinum only",
      nextstep: "NeXTSTEP 3.3",
    },
    js: "clio.js: held controls, Return and Esc in dialogs, scroll bars",
    easyNote: (
      <>
        Easy Install is one line for your page's <code>{"<head>"}</code>. The page draws System 6 until you set <code>data-era</code>.
      </>
    ),
    filesNote: (
      <>
        <code>clio.system6.css</code>, <code>clio.system7.css</code>, <code>clio.drawingboard.css</code> and <code>clio.platinum.css</code> each hold one era. Fonts and art load
        from <code>dist/fonts/</code> and <code>dist/art/</code> beside the stylesheet, so serve the <code>dist</code> folder whole. The CDNs do.
      </>
    ),
  },
  policy: {
    title: "Evidence policy",
    body: ({ repo }) => (
      <>
        <p>
          The values come from <a href="https://github.com/surfine/AI-System-6">AI System 6</a>, a writing desktop that recreates these eras and measures them against real
          screens: System 6.0.8, System 7.5.3 and Mac OS 8.5 (with the 8.5b6 Drawing Board theme) in the Infinite Mac emulator, and Mac OS 9.0 in Infinite Mac and from
          GUIdebook captures. Each value carries one of four labels:
        </p>
        <ul>
          <li>
            <span class="status status-measured">Measured</span> read from real pixels of the era.
          </li>
          <li>
            <span class="status status-inferred">Inferred</span> reasoned from documentation or behaviour, not yet measured.
          </li>
          <li>
            <span class="status status-adapted">Adapted</span> a deliberate change for the web: touch sizes, keyboard focus, contrast.
          </li>
          <li>
            <span class="status status-third-party">Third-party</span> art or a font from a named, licensed project.
          </li>
        </ul>
        <p>
          clio.css ships no screenshots, icons, logos or Apple fonts; screenshots stay evidence only. Small control parts for System 7, Mac OS 9 and Drawing Board (boxes,
          arrows, check boxes, tab ends) are redrawn pixel for pixel by a script, from measured pixels or the theme’s own resources, and labelled in the evidence; large
          textures are not reproduced. The full table is in <a href={`${repo}/blob/main/EVIDENCE.md`}>EVIDENCE.md</a>.
        </p>
      </>
    ),
  },
  status: { measured: "Measured", inferred: "Inferred", adapted: "Adapted", "third-party": "Third-party" },
  about: {
    title: "About clio.css",
    version: (v) => `Version ${v}`,
    body: ({ repo }) => (
      <>
        <p>
          Made by <a href="https://aaronlau.me/">Aaron Lau</a>. MIT licence. <a href={repo}>Source on GitHub</a>.
        </p>
        <p>
          Fonts: Clio Sans '84, Clio Text '84 and Clio Sans '97 are new fonts built from measured bitmaps. ChicagoFLF is by Robin Casady (public domain). Asap is by Omnibus-Type,
          Clio Sans NX comes from Liberation Sans 2, and Clio Pixel comes from Fusion Pixel Font by TakWolf (all three: SIL Open Font License 1.1). Details are in{" "}
          <a href={`${repo}/blob/main/THIRD-PARTY.md`}>THIRD-PARTY.md</a>.
        </p>
        <p>
          Not affiliated with or endorsed by Apple Inc. Macintosh, Mac OS and Chicago are trademarks of Apple Inc., named here only to describe the eras recreated.
        </p>
      </>
    ),
    ok: "OK",
  },
  info: {
    title: (name) => `${name} Info`,
    selectors: "Selectors",
    tokens: "Tokens",
    tokenHead: ["Token", "Value in this era"],
    accessibility: "Accessibility",
    aliasesLead: "Also accepts:",
    aliases: (kit, codes) => (
      <>
        {kit} markup ({codes})
      </>
    ),
    evidence: (n) => `Evidence (${n})`,
    caption: "Where each value comes from",
    head: ["Era", "Value", "Status", "Source"],
  },
  compare: "The four Mac OS eras side by side",
  find: {
    title: "Find",
    label: "Find:",
    hint: "Type a component, a selector, a token or a value.",
    none: "Nothing found.",
    failed: "The index did not load.",
    done: "Done",
    kinds: { component: "Component", token: "Token", evidence: "Evidence" },
  },
};
