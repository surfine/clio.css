// List view: markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "list-view",
  name: "List view",
  summary: "The Finder's list view: column headers with the sorted column marked, and rows of names and details.",
  selectors: [".list-view", ".list-view th[aria-sort]", ".list-view th.sort-direction", ".list-view td.sorted", ".list-view tr[aria-selected=true]", ".list-view .name"],
  tokens: ["--clio-list-view-row", "--clio-list-view-header-height", "--clio-list-view-sorted-bg", "--clio-list-view-selection-bg", "--clio-list-view-selection-fg", "--clio-level"],
  accessibility: "A real <table>: give the sorted header aria-sort, keep scope on headers; the disclosure buttons need labels. If rows can be selected, aria-selected on a <tr> needs role=\"grid\" on the table (and your script to move the selection); an outline's levels are drawn by --clio-level and told by role=\"treegrid\" with aria-level.",
  html: `<table class="list-view" style="width: 340px">
  <thead><tr><th aria-sort="ascending">Name</th><th>Date Modified</th><th class="sort-direction" aria-label="Sort direction"></th></tr></thead>
  <tbody>
    <tr><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Developer</span></td><td colspan="2">Thu, Apr 14, 2022</td></tr>
    <tr><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Games</span></td><td colspan="2">Thu, Apr 14, 2022</td></tr>
  </tbody>
</table>`,
  variants: [
    {
      name: "Outline with a selected row",
      note: "The name goes in <span class=\"name\">, so a selected row lights the name alone, as the Finder does. --clio-level on a row moves its name in; the triangles stay in one column.",
      html: `<table class="list-view" role="treegrid" aria-label="Infinite HD" style="width: 340px">
  <thead><tr><th aria-sort="ascending">Name</th><th>Date Modified</th><th class="sort-direction" aria-label="Sort direction"></th></tr></thead>
  <tbody>
    <tr aria-level="1" aria-expanded="true"><td class="sorted"><button type="button" class="disclosure" aria-expanded="true" aria-label="Hide"></button> <span class="name">Developer</span></td><td colspan="2">Thu, Apr 14, 2022</td></tr>
    <tr aria-level="2" aria-selected="true" style="--clio-level: 1"><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Tools</span></td><td colspan="2">Thu, Apr 14, 2022</td></tr>
    <tr aria-level="1"><td class="sorted"><button type="button" class="disclosure" aria-expanded="false" aria-label="Show"></button> <span class="name">Games</span></td><td colspan="2">Thu, Apr 14, 2022</td></tr>
  </tbody>
</table>`,
    },
  ],
  evidence: [
    { era: "system7", claim: "Headers in the small font on the window's white, the sorted one underlined, a double rule (black, white, black) below", status: "measured", source: "clio.css capture, System 7.5.3 in Infinite Mac (frames in .fidelity/hig/system7), frame list", upstream: "Finder, View by Name; specimen s7-list-header" },
    { era: "system6", claim: "Headers as System 7's: the small font on white, the sorted one underlined 2px below its letters, a double rule (black, white, black) at the foot", status: "measured", source: "clio.css capture, System 6.0.8 in Infinite Mac (npm run capture:system6), frame system-folder (System Folder, View by Name)", upstream: "specimen s6-list-header" },
    { era: "platinum", claim: "21px bevelled headers: #666 above, white light, #ccc, #888 shade, a #333 rule; the sorted header sunk dark (#111/#444 frame, #555/#aaa bevel, #888); #666 dividers; a sort-direction cell with its mark; rows #eee, the sorted column #ddd, 19px", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (driven by hand, frames in .fidelity/hig/platinum9), frame list", upstream: "100% identical (labels left out: Geneva 10 is not among clio.css's fonts)" },
    { era: "drawingboard", claim: "#cdc6bd headers and a #9f9a94 sorted one, each line in its dominant colour; the theme draws these lines with pattern pens, not reproduced", status: "adapted", source: "clio.css capture, Mac OS 8.5 with Drawing Board in Infinite Mac (frames in .fidelity/hig/drawingboard), frame list-open", upstream: "Finder list view" },
    { era: "platinum", claim: "A selected row lights its name alone: white on a black box 13px high, 2px wider than the text at each side; the icon at half brightness; the rest of the row unchanged", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (frames in .fidelity/hig/platinum9), frame nav (Navigation Services, x 238-301, y 253-265)", upstream: "needs the name in .name" },
    { era: "drawingboard", claim: "A selected row: white on a #29394a box 13px high round the name, the icon darkened", status: "measured", source: "clio.css capture, Mac OS 8.5 with Drawing Board in Infinite Mac (frames in .fidelity/hig/drawingboard), frame nav (Choose a File, 3D Graphics)", upstream: "the box is #293942 to #31395a in the frame (16-bit colour); #29394a is its commonest" },
    { era: "system7", claim: "A selected row lights its name alone, in the highlight colour, black", status: "inferred", source: "clio.css", upstream: "Mac OS 9's list view; no frame shows a selected row" },
    { era: "system6", claim: "As System 7", status: "inferred", source: "clio.css", upstream: "no frame shows a selected row" },
    { era: "nextstep", claim: "A selected row lights its name alone, in the selection's light grey", status: "adapted", source: "clio.css", upstream: "the Classic list view; NeXTSTEP's File Viewer lists in a browser" },
    { era: "both", claim: "With no .name in the row the whole sorted cell is lit", status: "adapted", source: "clio.css", upstream: "CSS cannot reach a bare text; the Mac lit the name" },
    { era: "drawingboard", claim: "The sort-direction cell's mark is Platinum's, 4px in and 6px down", status: "measured", source: "clio.css capture, Mac OS 8.5 with Drawing Board in Infinite Mac (frames in .fidelity/hig/drawingboard), frame nav (x 585-592, y 232-238)", upstream: "all 56 pixels equal art/platinum/sort-direction.png on the cell's #cdc6bd" },
    { era: "both", claim: "Descending (aria-sort=\"descending\"): the mark turned over", status: "inferred", source: "tooling/hig-art.py", upstream: "no frame shows a descending sort" },
    { era: "both", claim: "An outline's level (--clio-level on a row) moves the icon and the name in by 24px; the triangles stay in one column", status: "measured", source: "clio.css captures in Infinite Mac, frame list-open of System 7.5.3, Mac OS 9.0 and Mac OS 8.5 with Drawing Board (a folder opened in place)", upstream: "names at x 66 and 90 (System 7), 71 and 95 (the other two); System 6 and NeXTSTEP take the same step" },
    { era: "both", claim: "In a scroller (.clio-scroll, .window-pane, .nav-files) the headers stay at the top and the rows pass under them", status: "adapted", source: "clio.css", upstream: "the Mac kept them out of the scrolling area; sticky headers keep the markup one table" },
  ],
};

export default component;
