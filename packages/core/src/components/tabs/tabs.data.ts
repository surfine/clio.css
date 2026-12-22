// Tabs: markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "tabs",
  name: "Tabs",
  summary: "A tab strip over a panel. Native in Platinum; an adaptation in System 6, which had no tab control.",
  selectors: ["[role=tablist]", "[role=tab]", "[aria-selected=true]", "[role=tab][aria-disabled=true]", "[role=tabpanel]", ".tabs", ".tab-panel"],
  tokens: ["--clio-tab-height", "--clio-tab-panel-bg", "--clio-tab-panel-border"],
  accessibility: "Use role=tablist, role=tab with aria-selected and aria-controls, and role=tabpanel; switching panes is up to your script or framework, or to clio.js where the tablist carries data-clio-tabs: a click on a tab with aria-controls then shows its panel, and the arrow keys, Home and End move between tabs.",
  html: `<div style="width: 320px">
  <div role="tablist" aria-label="Appearance">
    <button type="button" role="tab" aria-selected="true">Appearance</button>
    <button type="button" role="tab" aria-selected="false">Fonts</button>
    <button type="button" role="tab" aria-selected="false">Sound</button>
  </div>
  <div role="tabpanel">
    <div class="field-row"><label for="clio-theme">Theme:</label>
      <select id="clio-theme"><option>Mac OS Default</option></select>
    </div>
  </div>
</div>`,
  variants: [
    {
      name: "Panes switched by clio.js",
      note: "data-clio-tabs on the tablist asks clio.js to switch: each tab names its panel with aria-controls. Leave it off where your framework keeps the tabs.",
      html: `<div style="width: 320px">
  <div role="tablist" aria-label="Sound" data-clio-tabs>
    <button type="button" role="tab" id="clio-tab-alerts" aria-selected="true" aria-controls="clio-pane-alerts">Alerts</button>
    <button type="button" role="tab" id="clio-tab-volumes" aria-selected="false" aria-controls="clio-pane-volumes">Volumes</button>
  </div>
  <div role="tabpanel" id="clio-pane-alerts" aria-labelledby="clio-tab-alerts">
    <p style="margin: 0">Choose an alert sound.</p>
  </div>
  <div role="tabpanel" id="clio-pane-volumes" aria-labelledby="clio-tab-volumes" hidden>
    <p style="margin: 0">Set the volume of each output.</p>
  </div>
</div>`,
    },
  ],
  evidence: [
    { era: "platinum", claim: "clio.js, on a tablist marked data-clio-tabs: clicking a tab brings its pane to the front", status: "inferred", source: "Mac OS 8 Human Interface Guidelines, tab controls", upstream: "opt-in, because a framework may already switch the panes" },
    { era: "both", claim: "clio.js, on a tablist marked data-clio-tabs: the row is one Tab stop; Left, Right, Home and End move along it and switch", status: "adapted", source: "WAI-ARIA Authoring Practices, tabs pattern", upstream: "the Mac had no keyboard tabs" },
    { era: "system7", claim: "System 7 had no tab control; the System 6 adaptation is used", status: "adapted", source: "clio.css", upstream: "System 7.5.3" },
    { era: "system6", claim: "Boxed labels that join the panel", status: "adapted", source: "clio.css", upstream: "System 6 had no tab control" },
    { era: "platinum", claim: "Tab art: sloped caps, #ccc tabs, the front tab #eee and 2px taller, drawn by tooling/tab-art.py from the measured geometry", status: "measured", source: "tooling/tab-art.py, from AI System 6 specimen selected-tab (GUIdebook Mac OS 9.0 Appearance)", upstream: "95.7% identical against GUIdebook (selected-tab)" },
    { era: "drawingboard", claim: "Tabs: the theme's left end (6px) and right end (17px, 2px taller) with the right end's first column stretched between; the front tab is the content colour and opens into the panel", status: "measured", source: "clio.css capture, Mac OS 8.5 with the 8.5b6 Drawing Board theme in Infinite Mac (npm run capture:drawingboard), frame appearance; the theme file's pxm# pixmaps, decoded by tooling/theme-resources.py and redrawn by tooling/db-art.py", upstream: "NTabLeft and NTabRight found 1:1 at (244,96) and (327,94)" },
    { era: "nextstep", claim: "NeXTSTEP 3.3 had no tab control; tabs take the button's bevel", status: "adapted", source: "clio.css", upstream: "NeXTSTEP User Interface Guidelines, Release 3 has no tab view" },
    { era: "both", claim: "A disabled tab (disabled, .disabled or aria-disabled=\"true\") keeps its shape and dims its label as the era's buttons do: the 50% gray in System 6, the era's disabled grey elsewhere; it does not press", status: "inferred", source: "clio.css", upstream: "the measured dimmed push button; no dimmed tab was captured" },
    { era: "nextstep", claim: "A disabled tab's label is #555555", status: "inferred", source: "clio.css", upstream: "the measured dimmed push button; NeXTSTEP 3.3 had no tabs" },
    { era: "both", claim: "Tabs that do not fit their row make a second row", status: "adapted", source: "clio.css", upstream: "Mac OS 8 HIG asks for fewer tabs or shorter labels; before, the labels overlapped" },
  ],
};

export default component;
