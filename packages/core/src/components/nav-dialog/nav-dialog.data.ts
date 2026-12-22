// Open and Save dialog (Navigation Services): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const files = `<div class="nav-files clio-scroll">
      <table class="list-view">
        <thead><tr><th aria-sort="ascending">Name</th><th>Date Modified</th><th class="sort-direction" aria-label="Sort direction"></th></tr></thead>
        <tbody>
          <tr><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Documents</span></td><td colspan="2">3/16/23</td></tr>
          <tr><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Pictures</span></td><td colspan="2">3/16/23</td></tr>
          <tr><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Projects</span></td><td colspan="2">3/16/23</td></tr>
        </tbody>
      </table>
    </div>`;

const location = (where: string) => `<div class="nav-location">
      <select aria-label="Location"><option>${where}</option></select>
      <div class="nav-shortcuts">
        <button type="button" class="bevel menu" aria-haspopup="menu" aria-label="Shortcuts">☞</button>
        <button type="button" class="bevel menu" aria-haspopup="menu" aria-label="Favorites">★</button>
        <button type="button" class="bevel menu" aria-haspopup="menu" aria-label="Recent" disabled>◷</button>
      </div>
    </div>`;

const component: Component = {
  id: "nav-dialog",
  name: "Open and Save dialog",
  summary: "Navigation Services' Open and Save dialogs (Mac OS 8.5–9): a location pop-up with Shortcuts, Favorites and Recent buttons, a file list, and the help, Cancel and Open buttons.",
  selectors: [".nav-dialog", ".nav-location", ".nav-shortcuts", ".nav-files", ".nav-name", ".nav-options"],
  tokens: ["--clio-list-view-bg"],
  accessibility: "Use a native <dialog class=\"window movable-modal nav-dialog\"> opened with showModal() and aria-labelledby on its title. Label the location pop-up and each icon-only bevel button.",
  html: `<div class="window movable-modal nav-dialog" role="dialog" aria-labelledby="clio-nav-open" style="width: 429px; height: 287px">
  <div class="title-bar"><h2 class="title" id="clio-nav-open">Open</h2></div>
  <div class="window-pane">
    ${location("Desktop Pictures")}
    ${files}
    <div class="nav-options"><button>Show Preview</button></div>
    <hr class="separator">
    <div class="dialog-buttons">
      <button type="button" class="help-button" aria-label="Help"></button>
      <button>Cancel</button>
      <button class="default">Open</button>
    </div>
  </div>
</div>`,
  variants: [
    {
      name: "Save",
      note: "The Save dialog adds a Name field under the list. Not captured: its layout follows the Open dialog's.",
      html: `<div class="window movable-modal nav-dialog" role="dialog" aria-labelledby="clio-nav-save" style="width: 429px; height: 300px">
  <div class="title-bar"><h2 class="title" id="clio-nav-save">Save</h2></div>
  <div class="window-pane">
    ${location("Documents")}
    ${files}
    <div class="nav-name"><label for="clio-nav-name">Name:</label><input id="clio-nav-name" type="text" value="untitled"></div>
    <hr class="separator">
    <div class="dialog-buttons">
      <button type="button" class="help-button" aria-label="Help"></button>
      <button>Cancel</button>
      <button class="default">Save</button>
    </div>
  </div>
</div>`,
    },
  ],
  evidence: [
    { era: "platinum", claim: "Open dialog layout in a 429x287 movable modal window: the location pop-up 200x20 at 15,35; three 36x27 bevel buttons flush right, ending 16px from the right edge, at y 32; the file list framed in black from 15,63 to 412,209; Show Preview right-aligned at y 217; an etched separator at y 243 from 3px to 4px inside the edges; the help button at 15,252; Cancel and Open 83x20 at y 252, 12px apart, their right edge 1px past the list's", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (driven by hand, frames in .fidelity/hig/platinum9), frame nav (Navigation Services Open)", upstream: "positions read from the frame's pixels; the parts themselves are the measured movable modal window, bevel button, pop-up, list view, separator and buttons" },
    { era: "platinum", claim: "File list rows 20px, each ending in a white line; the sorted (Name) column #ddd, the others #eee", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (frames in .fidelity/hig/platinum9), frame nav", upstream: "rows at y 84, 104, 124, 144 with white at 103, 123, 143, 163" },
    { era: "platinum", claim: "The list's scroll bar runs its full height beside the header, where Navigation Services starts it below the header and puts the sort-direction cell above it", status: "adapted", source: "clio.css", upstream: "one scrolling box keeps the markup a plain table; the frame's scroll bar starts at y 84" },
    { era: "drawingboard", claim: "The same layout inside Drawing Board's frame, 2px thinner all round: the window 425x283, the pop-up at 13,33, the bevel buttons at y 30", status: "measured", source: "clio.css capture, Mac OS 8.5 with Drawing Board in Infinite Mac (frames in .fidelity/hig/drawingboard), frame nav (\"Choose a File\")", upstream: "the frame's outline at 186,165; specimen db-nav-dialog-top (the paper and the pop-up)" },
    { era: "platinum", claim: "Save dialog: a Name field under the file list, Save in place of Open, no options row", status: "inferred", source: "clio.css", upstream: "no Save dialog captured; the Open dialog's parts and spacing" },
    { era: "system7", claim: "The same layout in the era's controls; System 7 used Standard File, which had no such dialog", status: "adapted", source: "clio.css", upstream: "keeps the markup working in every Classic era" },
    { era: "system6", claim: "The same as System 7", status: "adapted", source: "clio.css", upstream: "keeps the markup working in every Classic era" },
  ],
};

export default component;
