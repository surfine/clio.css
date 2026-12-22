// List box: markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "listbox",
  bare: true,
  name: "List box",
  summary: "A scrolling list with one or more selected rows, as in the Open dialog.",
  selectors: [".listbox", "[role=listbox]", "[role=option]", "[aria-selected=true]", ".selected"],
  tokens: ["--clio-list-bg", "--clio-list-border", "--clio-list-shadow", "--clio-list-row", "--clio-selection-bg", "--clio-selection-fg"],
  accessibility: "Use role=listbox and role=option with aria-selected; move focus with your script (roving tabindex).",
  html: `<ul class="listbox" role="listbox" aria-label="Documents" style="width: 220px; height: 82px">
  <li role="option" aria-selected="true">Apple DVD Player</li>
  <li role="option">Apple Video Player</li>
  <li role="option">AppleCD Audio Player</li>
  <li role="option">QuickTime</li>
  <li role="option">Security</li>
  <li role="option">SimpleText</li>
</ul>`,
  evidence: [
    { era: "system7", claim: "White list, 1px black frame, 16px rows; a selected row inverts across the whole list width", status: "measured", source: "clio.css capture, System 7.5.3 in Infinite Mac (frames in .fidelity/hig/system7), frame keyboard (Keyboard control panel, the U.S. layout)", upstream: "specimen s7-listbox-selected" },
    { era: "system6", claim: "White list, 1px ink frame, 16px rows; a selected row inverts across the whole list width", status: "measured", source: "clio.css capture, System 6.0.8 in Infinite Mac (npm run capture:system6), frames save-dialog and list-selected (Standard File)", upstream: "System 6.0.8 TeachText Save As" },
    { era: "platinum", claim: "Selection is lavender #ccccff with black text", status: "measured", source: "apps/desktop/styles/65-appearance-themes.css:128", upstream: "GUIdebook Mac OS 9.0 Open dialog (open-list-scrollbar specimen)" },
    { era: "platinum", claim: "Rows carry no divider", status: "measured", source: "apps/desktop/styles/65-appearance-themes.css:860 (P10)", upstream: "Mac OS 9 native list capture 21" },
    { era: "drawingboard", claim: "List boxes: a 2px olive #9c9c63 line, 1px of whatever is behind inside it (the pane's paper), white rows, the chosen row #ccf with black text", status: "measured", source: "clio.css capture, Mac OS 8.5 with the 8.5b6 Drawing Board theme in Infinite Mac (npm run capture:drawingboard), frame desktop-tab", upstream: "pattern list, lower-left corner" },
    { era: "nextstep", claim: "Lists: #aaaaaa in a 2px sunken edge (#555555 then black at the top and left, #aaaaaa then white at the bottom and right, #555555 where the black lines end), 15px rows; a selected row is white with black text", status: "measured", source: "clio.css capture, NeXTStep 3.0 in Infinite Mac (frames in .fidelity/ns30), frame prefs5 (Preferences, System Beep: 108x92 at 500,636)", upstream: "specimen nx-listbox; the scroller sat at the left, clio.css leaves it where the browser puts it" },
  ],
};

export default component;
