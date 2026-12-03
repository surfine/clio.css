// Shelf (NeXTSTEP): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "shelf",
  eras: ["nextstep"],
  name: "File Viewer shelf (NeXTSTEP)",
  summary: "The sunken tray at the top of a NeXTSTEP File Viewer window holding pinned folder and disk icons. NeXTSTEP only.",
  selectors: [".shelf"],
  tokens: ["--clio-pane-bg"],
  accessibility: "Give the shelf an aria-label (such as \"Shelf\") and use <button class=\"icon\"> or <figure class=\"icon\"> items inside it.",
  html: `<div class="shelf" aria-label="Shelf" style="width: 280px">
  <figure class="icon"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="4" width="24" height="24" fill="#fff" stroke="#000"/></svg><figcaption>Home</figcaption></figure>
  <figure class="icon"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="6" width="24" height="20" fill="#aaa" stroke="#000"/></svg><figcaption>LocalApps</figcaption></figure>
</div>`,
  evidence: [
    { era: "nextstep", claim: "#aaaaaa tray framed by #555555/#000000 at top and bottom (y=33..122)", status: "measured", source: "clio.css capture, NeXTStep 3.0 in Infinite Mac (frames in .fidelity/ns30), frame boot1", upstream: "File Viewer top shelf above the column browser" },
  ],
};

export default component;
