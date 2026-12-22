// Pixel check: render clio.css Platinum specimens at 1x and compare them with
// the Mac OS 9.0 reference crops (GUIdebook captures) that AI System 6 keeps as
// evidence. The references are Apple screenshots, so they are read from a
// local AI System 6 checkout and never copied into this repository.
//
//   AIS6_DIR=/path/to/AI\ System\ 6 npm run fidelity
//
// Needs Playwright with Chromium: installed here (AIS6_DIR points at reference tiles only).
// Writes side-by-side images to .fidelity/ (git-ignored).
//
// Public mode (`npm run fidelity:public`, CLIO_FIDELITY_PUBLIC=1) needs no references: it
// renders the same specimens and compares a SHA-256 digest of each crop (thresholded to 1-bit
// where the specimen is, masked and ink-box pixels left out) with the reference's digest in
// test/fidelity-digests.json, which a full Chromium run at 1x writes. Only specimens the full
// run found 100% identical are publicly checkable; the file lists the others and why.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import navDialog from "../packages/core/src/components/nav-dialog/nav-dialog.data.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ais6 = process.env.AIS6_DIR || "";
const tiles = join(ais6, "internal/evidence/drafts/theme-lab-fidelity/platinum/tiles");
const PUBLIC = process.env.CLIO_FIDELITY_PUBLIC === "1" || process.argv.includes("--public");
const digestFile = join(root, "test/fidelity-digests.json");
interface Digest { era: string; size: number[]; mono: boolean; digest: string; ink?: string[] }
interface Digests { note: string; generated: string; verifiable: Record<string, Digest>; notVerifiable: Record<string, string> }
if (!PUBLIC && (!ais6 || !existsSync(tiles))) {
  console.error(ais6 ? `No reference tiles at ${tiles}.` : "The full pixel check needs the private reference captures: set AIS6_DIR to an AI System 6 checkout. Without them, run npm run fidelity:public.");
  process.exit(2);
}
import playwright from "playwright";
import type { Page } from "playwright";

// A specimen's markup and the crop that compares it with the reference. The helpers below
// fill in the rest; a specimen may add a held state, a mask, ink boxes or a JS-driven control.
type Box = { x: number; y: number };
interface Specimen {
  id: string;
  era?: string;
  group?: string;
  html: string;
  crop: number[];
  refFile?: string;
  refCrop?: number[];
  mask?: number[][];
  ink?: number[][];
  mono?: boolean;
  js?: boolean;
  viaJs?: boolean;
  baseSelect?: boolean;
  noMetrics?: boolean;
  act?: (page: Page, box: Box) => Promise<void>;
}
interface InkRow { ref: string; clio: string; match: boolean }
interface Metrics {
  name: string;
  size: number[];
  ink?: InkRow[];
  same: number;
  /** Unmasked pixels that are not identical (same is rounded: a few can hide in 1). */
  differ: number;
  exact: number;
  refBytes?: string;
  clioBytes?: string;
  structural: number;
  meanAbs: number;
  misses?: number[][];
  image?: string;
}
type Result = Metrics & { era: string; viaJs?: boolean };

// Each specimen: markup, the element to crop, the crop box, and the reference tile.
// The Appearance control panel has no zoom box: close and WindowShade only.
const W = (width: number, title: string, extra = "", cls = "window", zoom = false): string => `<div class="${cls}" id="s" style="width:${width}px">
  <div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">${title}</h2>${zoom ? '<button class="resize" aria-label="Zoom"></button>' : ""}<button class="shade" aria-label="Collapse"></button></div>
  <div class="window-pane" style="height:40px">${extra}</div></div>`;
// What lies beside a window's shadow in the reference, behind the specimen (no mask needed):
// a flat colour, or System 7's desktop gray (#666 on even pixels, #aaa on odd ones).
const beside = (bg: string, html: string): string => `<div style="width:fit-content;padding:0 2px 2px 0;background:${bg}">${html}</div>`;
// a crisp picture: WebKit dithers a gradient by one level
const S7DESK = "url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%272%27%20height%3D%272%27%20shape-rendering%3D%27crispEdges%27%3E%3Cpath%20fill%3D%27%23666666%27%20d%3D%27M0%200h2v2H0z%27%2F%3E%3Cpath%20fill%3D%27%23aaaaaa%27%20d%3D%27M1%200h1v1H1zM0%201h1v1H0z%27%2F%3E%3C%2Fsvg%3E) 0 0 / 2px 2px";
const specimens: Specimen[] = [
  // GUIdebook's Mac took these with font smoothing on, so its titles are antialiased:
  // the title text is masked here and checked against Infinite Mac (p9-titlebar-*, 100%).
  { id: "active-titlebar", html: beside("#ffffff", W(476, "Appearance")), crop: [0, 0, 477, 22], mask: [[193, 3, 89, 14]] },   // GUIdebook's title in Charcoal
  { id: "inactive-titlebar", html: beside("#63639c", W(423, "Web Sharing", "", "window inactive", true)), crop: [0, 0, 424, 22], mask: [[169, 3, 83, 15]] },
  { id: "default-ok", html: `<div style="padding:12px;background:#ddd"><button class="default" id="s" style="width:65px">OK</button></div>`, crop: [-4, -7, 73, 32], mask: [[27, 10, 20, 13]] },   // the label: GUIdebook's is antialiased
  { id: "button-disabled", html: `<div style="padding:12px;background:#ddd"><button id="s" disabled style="width:80px">Eject</button></div>`, crop: [0, 0, 80, 20], mask: [[29, 4, 27, 12]] },
  { id: "checkbox-checked", html: `<div style="padding:12px;background:#ddd"><input type="checkbox" id="s" checked></div>`, crop: [0, 0, 12, 12] },
  { id: "checkbox-unchecked", html: `<div style="padding:12px;background:#ddd"><input type="checkbox" id="s"></div>`, crop: [0, 0, 12, 12] },
  { id: "selected-tab", html: `<div style="padding:12px;background:#ddd"><div role="tablist"><button role="tab" aria-selected="true" id="s" style="width:103px">Appearance</button></div></div>`, crop: [0, 0, 103, 24], mask: [[12, 5, 80, 13]] },   // the label: GUIdebook's is antialiased differently
];

// System 6: crops of the System 6.0.8 frames from `npm run capture:system6`
// (.fidelity/system6), compared after thresholding to 1-bit. `ref` is the crop
// in the 512x342 frame; `crop` the same box around the clio.css element.
const s6dir = join(root, ".fidelity/system6");
const S6 = (id: string, html: string, crop: number[], file: string, ref: number[]): Specimen => ({ id, era: "system6", html, crop, mono: true, refFile: join(s6dir, file + ".png"), refCrop: ref });
const s6Window = `<div class="window" id="s" style="width:240px;position:relative"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Macintosh HD</h2><button class="resize" aria-label="Zoom"></button></div><div class="details-bar"><span>2 items</span></div><div class="window-pane" style="height:80px"></div></div>`;
const s6Scroll = `<div class="clio-scroll" id="s" style="width:120px;height:120px;overflow:scroll;background:#fff"><div style="width:400px;height:400px"></div></div>`;
specimens.push(
  S6("s6-titlebar", s6Window, [1, 0, 240, 19], "hd-window", [0, 27, 240, 19]),
  S6("s6-default-ok", `<div class="clio" style="padding:12px;background:#fff"><button class="default" id="s" style="width:60px">OK</button></div>`, [-4, -4, 68, 28], "alert", [80, 154, 68, 28]),
  S6("s6-checkbox", `<div style="padding:12px;background:#fff"><input type="checkbox" id="s"></div>`, [0, 0, 12, 12], "get-info", [224, 52, 12, 12]),
  S6("s6-radio-on", `<div style="padding:12px;background:#fff"><input type="radio" id="s" checked></div>`, [0, 0, 12, 12], "control-panel", [359, 109, 12, 12]),
  S6("s6-radio-off", `<div style="padding:12px;background:#fff"><input type="radio" id="s"></div>`, [0, 0, 12, 12], "control-panel", [335, 109, 12, 12]),
  S6("s6-scroll-up", s6Scroll, [106, 0, 14, 14], "system-folder", [414, 102, 14, 14]),
  // clio.js: the scroll box dragged 56px down (frame scroll-box-drag: System Folder's list, the box
  // pressed at 124 and held at 180; the pointer is masked). Its frame XORed with dkGray stays behind.
  { ...S6("s6-js-scroll-drag", `<div class="clio-scroll" id="s" style="width:120px;height:160px;overflow-y:scroll;overflow-x:hidden;background:#fff"><div style="height:2000px"></div></div>`, [105, 15, 15, 90], "scroll-box-drag", [413, 117, 15, 90]), js: true, mask: [[5, 62, 10, 16]],
    act: async (page, b) => { await page.mouse.move(b.x + 113, b.y + 22); await page.mouse.down(); await page.mouse.move(b.x + 113, b.y + 78, { steps: 4 }); } },
  S6("s6-grow-box", s6Scroll, [106, 106, 14, 14], "system-folder", [414, 256, 14, 14]),
  S6("s6-scroll-left", s6Scroll, [0, 106, 14, 14], "hd-window", [0, 137, 14, 14]),
  S6("s6-scroll-right", s6Scroll, [91, 106, 14, 14], "hd-window", [209, 137, 14, 14]),
  S6("s6-checkbox-checked", `<div style="padding:12px;background:#fff"><input type="checkbox" id="s" checked></div>`, [0, 0, 12, 12], "get-info-checked", [224, 52, 12, 12]),
  { ...S6("s6-button-pressed", `<div class="clio" style="padding:12px;background:#fff"><button class="active" id="s" style="width:60px">Cancel</button></div>`, [0, 0, 60, 20], "button-pressed", [164, 158, 60, 20]), mask: [[28, 8, 11, 12]] },
  { ...S6("s6-button-hover", `<div class="clio" style="padding:12px;background:#fff"><button id="s" style="width:60px">Cancel</button></div>`, [0, 0, 60, 20], "button-hover", [164, 158, 60, 20]), mask: [[28, 8, 10, 12]] },
  S6("s6-popup-end", `<div class="clio" style="padding:12px;background:#fff"><select id="s" style="width:116px"><option>Macintosh HD</option></select></div>`, [111, 0, 6, 19], "save-dialog", [248, 107, 6, 19]),   // the frame's end and shadow: the reference is Standard File's disk box (icon + name), so labels differ
  S6("s6-progress-fill", `<div style="padding:12px;background:#fff"><progress id="s" max="100" value="60" style="width:228px"></progress></div>`, [0, 0, 12, 12], "copy-progress", [109, 93, 12, 12]),
  S6("s6-info-line", `<div class="window" id="s" style="width:240px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Macintosh HD</h2><button class="resize" aria-label="Zoom"></button></div><div class="details-bar"><span>2 items</span></div><div class="window-pane" style="height:40px"></div></div>`, [1, 19, 60, 17], "hd-window", [0, 46, 60, 17]),
  // The list view's header (System Folder, View by Name): the underlined name, the double rule; the pointer masked.
  { ...S6("s6-list-header", `<div class="clio" style="padding:12px;background:#fff"><table class="list-view" style="width:200px"><thead><tr><th aria-sort="ascending" id="s" style="padding-left:21px">Name</th></tr></thead></table></div>`, [0, 0, 100, 20], "system-folder", [24, 82, 100, 20]), mask: [[42, 12, 16, 8], [0, 18, 1, 1]] },   // the pointer; a pixel where the frame's rules meet
  S6("s6-geneva-12", `<div style="padding:12px;background:#fff"><div class="text" id="s" style="font-size:12px;line-height:16px;white-space:nowrap">Welcome to Infinite Macintosh!</div></div>`, [0, 0, 160, 16], "teachtext", [9, 42, 160, 16]),
  // "Print", disabled: the label through the 50% pattern. QuickDraw aligns the pattern to the
  // screen; the specimen sits where x + y has the capture's parity (li at 37,38 vs 35,52; the menu has no top line).
  S6("s6-menu-disabled", `<div style="padding:14px 12px 12px;background:#fff"><ul class="menu" role="menu" style="width:146px"><li class="disabled" id="s"><span>Print</span></li></ul></div>`, [0, 0, 60, 16], "file-menu", [35, 52, 60, 16]),
  S6("s6-menu-separator", `<div style="padding:12px;background:#fff"><ul class="menu" role="menu" style="width:146px"><li role="separator" id="s"></li></ul></div>`, [0, 0, 136, 16], "file-menu", [34, 164, 136, 16]),
  // Standard File (TeachText's Open and Save As). Masked: the pop-up (its width follows the
  // label and the browser centres it a pixel apart), the icons (drawn by clio.css, not Apple's),
  // the scroll bar (the Mac leaves it empty when the list fits), Save's selected name, the
  // Mac's one-glyph ellipsis after the disk's name, and dimmed Eject's label (the 50% pattern
  // meets its descender a pixel apart).
  { ...S6("s6-standard-file-open", `<div class="modal-dialog standard-file" id="s" role="dialog" aria-label="Open">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Macintosh HD</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" aria-selected="true" class="sf-folder">System Folder</li>
      <li role="option" class="sf-folder">Utilities Folder</li>
      <li role="option" class="sf-document">Welcome!</li>
    </ul>
  </div>
  <div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Drive</button>
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">Open</button>
  </div>
</div>`, [0, 0, 364, 216], "open-dialog", [82, 92, 364, 216]), mask: [[68, 23, 122, 21], [26, 46, 13, 140], [243, 50, 18, 9], [221, 62, 16, 115], [284, 80, 40, 13]] },
  { ...S6("s6-standard-file-save", `<div class="modal-dialog standard-file" id="s" role="dialog" aria-label="Save">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Macintosh HD</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" class="sf-folder">Copy of System Folder</li>
      <li role="option" class="sf-folder">System Folder</li>
      <li role="option" class="sf-folder">Utilities Folder</li>
      <li role="option" class="sf-document" aria-disabled="true">Welcome!</li>
    </ul>
    <label for="sf-name">Save this document as:</label>
    <input type="text" id="sf-name" value="Welcome!">
  </div>
  <div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Drive</button>
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">Save</button>
  </div>
</div>`, [0, 0, 320, 200], "save-dialog", [82, 92, 320, 200]), mask: [[52, 13, 120, 21], [28, 36, 13, 98], [205, 40, 18, 9], [189, 38, 15, 96], [24, 164, 179, 18], [290, 40, 25, 12], [240, 66, 36, 14]] },
);

// System 7: crops of the System 7.5.3 frames from `npm run capture:system7`, in colour.
const s7dir = join(root, ".fidelity/system7");
const S7 = (id: string, html: string, crop: number[], file: string, ref: number[]): Specimen => ({ id, era: "system7", html, crop, refFile: join(s7dir, file + ".png"), refCrop: ref });
const s7Window = (cls: string, title: string): string => `<div class="${cls}" id="s" style="width:376px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">${title}</h2><button class="resize" aria-label="Zoom"></button></div><div class="window-pane" style="height:40px"></div></div>`;
specimens.push(
  { ...S7("s7-titlebar", beside(S7DESK, s7Window("window", "Infinite HD")), [0, 0, 377, 19], "hd-window", [29, 55, 377, 19]), mask: [[218, 7, 14, 13]] },   // the pointer
  // The Finder's list view header (frame hig/system7/list) and a list box's selected row (Keyboard; its flag masked).
  S7("s7-list-header", `<div class="clio" style="padding:12px;background:#fff"><table class="list-view" style="width:200px"><thead><tr><th aria-sort="ascending" id="s" style="padding-left:37px">Name</th></tr></thead></table></div>`, [0, 0, 100, 20], "../hig/system7/list", [30, 74, 100, 20]),
  { ...S7("s7-listbox-selected", `<div style="padding:12px;background:#fff"><ul class="listbox" role="listbox" id="s" style="width:190px;height:66px"><li role="option">Swiss French</li><li role="option">Swiss German</li><li role="option" aria-selected="true" style="padding-left:22px">U.S.</li><li role="option">U.S. - System 6</li></ul></div>`, [0, 32, 180, 17], "../hig/system7/keyboard", [113, 169, 180, 17]), mask: [[4, 1, 18, 15]] },   // the flag
  // Standard File (Stickies' Import and Export Text). Masked: the pop-up, the icons, the New
  // button's folder (all drawn by clio.css), the empty scroll track, the frame's outer corners,
  // aliases' names (the Mac sets them in italic); in Save, the list (aliases, dimmed in grey)
  // and the selected name.
  { ...S7("s7-standard-file-open", `<div class="modal-dialog standard-file" id="s" role="dialog" aria-label="Open">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Apple Menu Items</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" aria-selected="true" class="sf-folder">Automated Tasks</li>
      <li role="option" class="sf-folder">Control Panels</li>
      <li role="option" class="sf-folder">Recent Applications</li>
      <li role="option" class="sf-folder">Recent Documents</li>
    </ul>
  </div>
  <div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Desktop</button>
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">Open</button>
  </div>
</div>`, [0, 0, 360, 182], "sf-open", [220, 99, 360, 182]), mask: [[45, 12, 170, 22], [21, 38, 15, 128], [243, 20, 16, 8], [222, 38, 15, 128], [36, 38, 185, 128], [357, 0, 3, 3], [0, 179, 3, 3]] },
  { ...S7("s7-standard-file-save", `<div class="modal-dialog standard-file" id="s" role="dialog" aria-label="Save">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Apple Menu Items</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" class="sf-document" aria-disabled="true">Apple Video Player</li>
      <li role="option" class="sf-document" aria-disabled="true">AppleCD Audio Player</li>
      <li role="option" class="sf-folder">Automated Tasks</li>
      <li role="option" class="sf-document" aria-disabled="true">Calculator</li>
      <li role="option" class="sf-document" aria-disabled="true">Chooser</li>
      <li role="option" class="sf-document" aria-disabled="true">Control Panels</li>
      <li role="option" class="sf-document" aria-disabled="true">Jigsaw Puzzle</li>
    </ul>
    <label for="sf-name7">Save the text of this note as:</label>
    <input type="text" id="sf-name7" value="A collection of classic Macinto">
    <label class="sf-option"><input type="checkbox"> Save As Stationery</label>
  </div>
  <div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Desktop</button>
    <button class="sf-new-folder">New</button>
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">Save</button>
  </div>
</div>`, [0, 0, 360, 227], "sf-save", [220, 95, 360, 227]), mask: [[45, 12, 170, 22], [21, 38, 216, 90], [243, 20, 16, 8], [310, 98, 20, 16], [23, 165, 212, 16], [357, 0, 3, 3], [0, 224, 3, 3]] },
  { ...S7("s7-titlebar-inactive", beside(S7DESK, s7Window("window inactive", "Infinite HD")), [0, 0, 377, 16], "folder-window", [29, 55, 377, 16]) },
  // WindowShade (clicks set to 2, the Infinite HD window double-clicked): the title bar alone, closed by the frame.
  { ...S7("s7-collapsed", beside(S7DESK, `<div class="window collapsed" id="s" style="width:228px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Infinite HD</h2><button class="resize" aria-label="Zoom"></button></div><div class="window-pane" style="height:40px"></div></div>`), [0, 0, 229, 20], "shaded", [109, 171, 229, 20]) },
  S7("s7-scroll-up", s6Scroll, [106, 0, 14, 14], "folder-window", [406, 110, 14, 14]),
  // Content long enough that the scroll box is System 7's 16 rows.
  S7("s7-scroll-thumb", `<div class="clio-scroll" id="s" style="width:120px;height:120px;overflow:scroll;background:#fff"><div style="width:400px;height:562px"></div></div>`, [106, 15, 14, 15], "folder-window", [406, 125, 14, 15]),   // the box's drawing; its length is Chromium's (26px at least, see EVIDENCE: scroll box)
  S7("s7-grow-box", s6Scroll, [106, 106, 14, 14], "folder-window", [406, 234, 14, 14]),
  // The horizontal bar (frame hbar: the Infinite HD window narrowed until it scrolls sideways).
  S7("s7-scroll-left", s6Scroll, [0, 106, 14, 14], "hbar", [110, 394, 14, 14]),
  S7("s7-scroll-right", s6Scroll, [91, 106, 14, 14], "hbar", [307, 394, 14, 14]),
  S7("s7-hscroll-thumb", `<div class="clio-scroll" id="s" style="width:120px;height:120px;overflow:scroll;background:#fff"><div style="width:562px;height:400px"></div></div>`, [15, 106, 15, 14], "hbar", [125, 394, 15, 14]),
  // The lane's pattern keeps to the screen, which only clio.js can follow (it keeps it to the page):
  // the scroller sits where its page position has the frame's screen position's phase (mod 8).
  { ...S7("s7-js-hscroll-lane", `<div style="padding-left:6px"><div class="clio-scroll" id="s" style="width:120px;height:120px;overflow-x:scroll;overflow-y:hidden;background:#fff"><div style="width:4000px;height:20px"></div></div></div>`, [50, 106, 40, 14], "hbar", [160, 394, 40, 14]), js: true },
  S7("s7-alert-frame", `<div class="alert-box" id="s" style="width:200px;height:80px"></div>`, [0, 0, 18, 18], "page-setup", [208, 110, 18, 18]),
  S7("s7-checkbox-on", `<div style="padding:12px;background:#fff"><input type="checkbox" id="s" checked></div>`, [0, 0, 12, 12], "general-controls", [33, 81, 12, 12]),
  S7("s7-checkbox-off", `<div style="padding:12px;background:#fff"><input type="checkbox" id="s"></div>`, [0, 0, 12, 12], "general-controls", [33, 129, 12, 12]),
  S7("s7-radio-on", `<div style="padding:12px;background:#fff"><input type="radio" id="s" checked></div>`, [0, 0, 12, 12], "general-controls", [429, 85, 12, 12]),
  S7("s7-radio-off", `<div style="padding:12px;background:#fff"><input type="radio" id="s"></div>`, [0, 0, 12, 12], "general-controls", [395, 85, 12, 12]),
  S7("s7-popup-end", `<div class="clio" style="padding:12px;background:#fff"><select id="s" style="width:138px"><option>U.S.</option></select></div>`, [114, 0, 26, 20], "numbers", [365, 71, 26, 20]),
  // Dimmed (Memory, virtual memory off: Select Hard Disk): every part through the 50% gray. The end only:
  // the reference shows a disk icon before its name.
  S7("s7-popup-disabled", `<div class="clio" style="padding:12px;background:#fff"><select id="s" style="width:170px;height:21px" disabled><option>Macintosh HD</option></select></div>`, [144, 0, 27, 22], "memory", [416, 134, 27, 22]),
  // clio.js's insertion point in an empty field (Find File, the caret lit; frame caret).
  { ...S7("s7-js-caret", `<div class="window" style="width:200px"><div class="window-pane" style="padding:12px;background:#fff"><input type="text" id="s" style="width:136px;height:20px" value=""></div></div>`, [0, 0, 8, 20], "caret", [477, 174, 8, 20]), js: true,
    act: async (page) => { await page.emulateMedia({ reducedMotion: "reduce" }); await page.focus("#s"); await page.waitForTimeout(120); } },   // lit: no blink under reduced motion
  // The capture holds a bar 2px into the copy: compare its filled start and an unfilled run.
  S7("s7-progress-fill", `<div style="padding:12px;background:#fff"><progress id="s" max="100" value="60" style="width:200px"></progress></div>`, [0, 0, 3, 11], "copy-progress", [270, 181, 3, 11]),
  S7("s7-progress-track", `<div style="padding:12px;background:#fff"><progress id="s" max="100" value="60" style="width:200px"></progress></div>`, [150, 0, 8, 11], "copy-progress", [273, 181, 8, 11]),
  S7("s7-menu-separator", `<div style="padding:12px;background:#fff"><ul class="menu" role="menu" style="width:146px"><li role="separator" id="s"></li></ul></div>`, [0, 0, 100, 16], "file-menu", [34, 84, 100, 16]),
  S7("s7-default-ok", `<div class="clio" style="padding:12px;background:#fff"><button class="default" id="s" style="width:59px">OK</button></div>`, [-4, -4, 67, 28], "page-setup", [511, 198, 67, 28]),
);

// Drawing Board: crops of Mac OS 8.5 with the 8.5b6 theme from `npm run capture:drawingboard`.
// The window is the Appearance control panel (outline at 161,68, 476px wide).
const dbdir = join(root, ".fidelity/drawingboard");
const ART = pathToFileURL(join(root, "dist/art/drawingboard")).href;
const DB = (id: string, html: string, crop: number[], file: string, ref: number[]): Specimen => ({ id, era: "drawingboard", html, crop, refFile: join(dbdir, file + ".png"), refCrop: ref });
const dbPlain = `<div class="window" id="s" style="width:376px;height:369px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Date &amp; Time</h2><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="flex:1"></div></div>`;
const dbCollapsed = `<div class=\"window collapsed\" id=\"s\" style=\"width:349px;height:200px\"><div class=\"title-bar\"><button class=\"close\" aria-label=\"Close\"></button><h2 class=\"title\">Infinite HD</h2><button class=\"resize\" aria-label=\"Zoom\"></button><button class=\"collapse\" aria-label=\"Collapse\"></button></div><div class=\"window-pane\" style=\"flex:1\"></div></div>`;
const dbWindow = `<div class="window" id="s" style="width:476px;height:120px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Appearance</h2><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="height:60px"></div></div>`;
specimens.push(
  DB("db-close-box", dbWindow, [5, 5, 11, 11], "appearance", [166, 73, 11, 11]),
  DB("db-collapse-box", dbWindow, [460, 5, 11, 11], "appearance", [621, 73, 11, 11]),
  // Frame corners on a plain window (Date & Time, 376x369): the Appearance
  // window's body under its title is the tab control's, not the window paper.
  // The collapse box clicked (Infinite HD; frame collapsed): the title bar over the frame's foot and shadow.
  // (the box and its shadow only: around it the capture shows other windows)
  { ...DB("db-collapsed-left", dbCollapsed, [0, 0, 40, 31], "collapsed", [104, 168, 40, 31]), mask: [[1, 23, 6, 8]] },   // a window behind, under the foot's start
  DB("db-collapsed-right", dbCollapsed, [309, 0, 40, 31], "collapsed", [413, 168, 40, 31]),
  DB("db-titlebar-left", dbPlain, [0, 0, 40, 26], "date-time", [210, 68, 40, 26]),
  DB("db-titlebar-right", dbPlain, [336, 0, 40, 26], "date-time", [546, 68, 40, 26]),
  { ...DB("db-window-bottom-left", dbPlain, [0, 329, 40, 40], "date-time", [210, 397, 40, 40]), mask: [[16, 4, 22, 21]] },   // the panel's help button
  { ...DB("db-window-bottom-right", dbPlain, [336, 329, 40, 40], "date-time", [546, 397, 40, 40]), mask: [[0, 0, 15, 14]] },   // the panel's own size box
  // A movable modal dialog (Navigation Services' "Choose a File", frame hig/drawingboard/nav): its title
  // bar and the paper's first rows; its foot and shade, the size box (none in clio.css) masked.
  { ...DB("db-movable-modal-top", `<div style="padding:12px"><div class="window movable-modal" id="s" style="width:425px;height:283px;--clio-db-phase:64px"><div class="title-bar"><h2 class="title">Choose a File</h2></div><div class="window-pane" style="flex:1"></div></div></div>`, [0, 0, 425, 30], "../hig/drawingboard/nav", [186, 165, 425, 30]), mask: [[172, 5, 83, 11]] },   // the title: a few of its edge pixels blend otherwise over the paper
  { ...DB("db-movable-modal-foot", `<div style="padding:12px"><div class="window movable-modal" id="s" style="width:425px;height:283px;--clio-db-phase:64px"><div class="title-bar"><h2 class="title">Choose a File</h2></div><div class="window-pane" style="flex:1"></div></div></div>`, [330, 276, 102, 15], "../hig/drawingboard/nav", [516, 441, 102, 15]), mask: [[81, 0, 14, 7]] },   // the size box
  { ...DB("db-nav-dialog-top", `<div style="padding:12px">${navDialog.html.replace('class="window movable-modal nav-dialog"', 'id="s" class="window movable-modal nav-dialog"').replace(/width: *\d+px/, "width:425px;height:283px;--clio-db-phase:64px")}</div>`, [0, 24, 300, 34], "../hig/drawingboard/nav", [186, 189, 300, 34]), mask: [[16, 10, 130, 16], [16, 28, 1, 1]] },   // the pop-up in its place on the paper; its folder and label, and one pixel of its pencil line (#444444 for #555555)
  // The sort-direction cell inside its lines, and the bevel button's menu arrow (same frame).
  DB("db-sort-direction", `<div style="padding:12px"><table class="list-view" style="width:200px"><thead><tr><th aria-sort="ascending">Name</th><th class="sort-direction" id="s"></th></tr></thead></table></div>`, [1, 3, 13, 15], "../hig/drawingboard/nav", [582, 229, 13, 15]),
  { ...DB("db-bevel-menu-arrow", `<div style="padding:12px"><button class="bevel menu" id="s" style="width:36px;height:27px" aria-label="Shortcuts"></button></div>`, [27, 20, 5, 3], "../hig/drawingboard/nav", [516, 215, 5, 3]), mask: [[0, 1, 1, 2], [1, 2, 1, 1], [3, 2, 2, 1], [4, 1, 1, 1]] },   // the hatch beside it
  DB("db-popup-end", `<div style="padding:12px;background:#e7ded6"><select id="s" style="width:180px"><option>Drawing Board</option></select></div>`, [140, 0, 40, 20], "appearance", [428, 143, 40, 20]),
  DB("db-menubar", `<ul class="menu-bar" role="menubar" id="s" style="width:600px"><li role="none"><button role="menuitem">File</button></li></ul>`, [300, 0, 200, 22], "file-menu", [300, 0, 200, 22]),
  // Themes tab: the "Save Theme…" button (518..619 x 370..389) and the theme list's scroll bar (192..585 x 297..312).
  DB("db-button-whole", `<div style="padding:12px;background:#e7ded6"><button id="s" style="width:103px">Save Theme…</button></div>`, [0, 0, 103, 21], "themes-tab", [518, 370, 103, 21]),
  DB("db-button-end", `<div style="padding:12px;background:#e7ded6"><button id="s" style="width:103px">Save Theme…</button></div>`, [88, 0, 16, 21], "themes-tab", [606, 370, 16, 21]),
  // The Themes tab's list scroll bar (Mac OS drew its track half a tile along). Chromium will not draw
  // a scroll box shorter than 26px (the theme's is 15 here; WebKit and Firefox with clio.js draw 15), so the
  // box's ends and grip are compared apart, without the track lines above and below them, which differ along
  // the track. The content is 5486px wide so the box is 26px long by proportion in every engine.
  DB("db-scroll-arrow", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:5486px;height:20px"></div></div>`, [0, 44, 16, 16], "themes-tab", [192, 297, 16, 16]),
  DB("db-scroll-thumb-start", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:5486px;height:20px"></div></div>`, [16, 44, 6, 16], "themes-tab", [208, 297, 6, 16]),
  DB("db-scroll-thumb-grip", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:5486px;height:20px"></div></div>`, [28, 45, 2, 14], "themes-tab", [214, 298, 2, 14]),
  DB("db-scroll-thumb-end", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:5486px;height:20px"></div></div>`, [35, 45, 7, 14], "themes-tab", [216, 298, 7, 14]),
  DB("db-scroll-track", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:5486px;height:20px"></div></div>`, [100, 44, 100, 16], "themes-tab", [292, 297, 100, 16]),
  // The same bar drawn by clio.js, which keeps the theme's 15px box: compared whole.
  { ...DB("db-js-scroll-arrow", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:40000px;height:20px"></div></div>`, [0, 44, 16, 16], "themes-tab", [192, 297, 16, 16]), js: true },
  { ...DB("db-js-scroll-thumb", `<div class="clio-scroll" id="s" style="width:394px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff;--clio-db-phase:64px"><div style="width:40000px;height:20px"></div></div>`, [16, 45, 15, 14], "themes-tab", [208, 298, 15, 14]), js: true },
  // Smart Scrolling on (Appearance > Options), Infinite HD (frame smart-scroll): the arrows together at the far
  // end of the horizontal bar as one picture.
  { ...DB("db-js-smart-arrows", `<div data-clio-scrolling="smart"><div class="clio-scroll" id="s" style="width:339px;height:120px;overflow:scroll;background:#fff;--clio-db-phase:64px"><div style="width:452px;height:40px"></div></div></div>`, [291, 104, 32, 16], "smart-scroll", [401, 463, 32, 16]), js: true, mask: [[0, 15, 32, 1]] },   // the last row is the window's frame there
  // The pair held (Mac OS 8.5, Smart Scrolling on, Macintosh HD made small; frames smart-held-left, -right):
  // each arrow of the one picture lights alone. Masked: the pointer on it, and the window's frame on the last row.
  { ...DB("db-js-smart-held-left", `<div data-clio-scrolling="smart"><div class="clio-scroll" id="s" style="width:339px;height:120px;overflow:scroll;background:#fff;--clio-db-phase:64px"><div style="width:452px;height:40px"></div></div></div>`, [291, 104, 32, 16], "smart-held-left", [291, 292, 32, 16]), js: true, mask: [[7, 6, 12, 10], [0, 15, 32, 1]],
    act: async (page, b) => { await page.mouse.move(b.x + 299, b.y + 111); await page.mouse.down(); await page.waitForTimeout(100); } },
  { ...DB("db-js-smart-held-right", `<div data-clio-scrolling="smart"><div class="clio-scroll" id="s" style="width:339px;height:120px;overflow:scroll;background:#fff;--clio-db-phase:64px"><div style="width:452px;height:40px"></div></div></div>`, [291, 104, 32, 16], "smart-held-right", [291, 292, 32, 16]), js: true, mask: [[23, 6, 9, 10], [0, 15, 32, 1]],
    act: async (page, b) => { await page.mouse.move(b.x + 315, b.y + 111); await page.mouse.down(); await page.waitForTimeout(100); } },
  // The open pop-up menu (Appearance > Appearance held, the pointer on the current item; frame popup-open):
  // clio.js draws it with the theme's paper and pens, and so does base-select.
  { ...DB("db-js-popup-open", `<script>{ const f = CSS.supports.bind(CSS); CSS.supports = (a, b) => (a === "appearance" && b === "base-select") ? false : f(a, b); }</script><div class="clio" style="padding:30px 0 60px 12px;background:#e7ded6;width:300px;--clio-db-phase:64px"><select id="s" style="width:180px"><option>Apple platinum</option><option selected>Drawing Board</option></select></div>`, [0, -18, 162, 40], "popup-open", [288, 125, 162, 40]), js: true, mask: [[78, 26, 20, 14]],
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 84, b.y + 12, { steps: 2 }); } },
  { ...DB("db-popup-open", `<div class="clio" style="padding:30px 0 60px 12px;background:#e7ded6;width:300px;--clio-db-phase:64px"><select id="s" style="width:180px"><option>Apple platinum</option><option selected>Drawing Board</option></select></div>`, [0, -18, 162, 40], "popup-open", [288, 125, 162, 40]), js: true, baseSelect: true, mask: [[78, 26, 20, 14]],
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 84, b.y + 12, { steps: 2 }); } },
  // Energy Saver's start-up notice: an alert framed 164..632 x 201..412, "Close Message" the default button (441..579 x 375..394).
  { ...DB("db-default-button", `<div style="padding:12px;background:#e7ded6"><button class="default" id="s" style="width:140px">Close Message</button></div>`, [-3, -3, 16, 24], "energy-saver-alert", [438, 372, 16, 24]), mask: [[0, 0, 16, 1], [0, 0, 1, 24]] },   // masked: the alert's paper beyond the band
  // Alert at Energy Saver's notice place on screen: Mac OS draws its paper half a tile along (--clio-db-phase).
  { ...DB("db-alert-corner", `<div style="padding:12px;background:#ffffff"><div class="alert-box" id="s" style="width:469px;height:212px;--clio-db-phase:64px"></div></div>`, [-1, 0, 20, 12], "energy-saver-alert", [163, 201, 20, 12]), mask: [[9, 9, 11, 3]] },   // masked: the message's first line
  DB("db-alert-shadow", `<div style="padding:12px;background:#ffffff"><div class="alert-box" id="s" style="width:469px;height:212px;--clio-db-phase:64px"></div></div>`, [455, 200, 14, 12], "energy-saver-alert", [619, 401, 14, 12]),
  DB("db-popup-disabled", `<div style="padding:12px;background:#e7ded6"><select id="s" style="width:180px" disabled><option>Variation</option></select></div>`, [140, 0, 40, 20], "appearance", [428, 225, 40, 20]),
  DB("db-button-held", `<div style="padding:12px;background:#e7ded6"><button class="active" id="s" style="width:103px">Save Theme…</button></div>`, [88, 0, 16, 21], "button-held", [606, 370, 16, 21]),
  DB("db-listbox-corner", `<div style="padding:12px;display:flex;align-items:flex-start;background:url(${ART}/tab-paper.png) -226px 12px"><div class="listbox" role="listbox" id="s" style="width:198px;height:134px"></div></div>`, [0, 126, 8, 8], "desktop-tab", [405, 280, 8, 8]),   // lower-left: the top row is the chosen one
  // General Controls and Date & Time.
  DB("db-checkbox-on", `<div style="padding:12px;background:#eeeeee"><input type="checkbox" id="s" checked></div>`, [0, 0, 14, 11], "general-controls", [33, 83, 14, 11]),
  DB("db-checkbox-off", `<div style="padding:12px;background:#eeeeee"><input type="checkbox" id="s"></div>`, [0, 0, 14, 11], "general-controls", [33, 131, 14, 11]),
  DB("db-checkbox-disabled", `<div style="padding:12px;display:flex;align-items:flex-start;background:url(${ART}/paper.png) -12px 0"><input type="checkbox" id="s" style="margin:0" disabled></div>`, [0, 0, 14, 11], "date-time", [240, 230, 14, 11]),   // on the window paper as Date & Time has it there
  DB("db-field-end", `<div style="padding:12px;background:url(${ART}/paper.png) -23px -19px"><input type="text" id="s" style="width:106px;height:25px;--clio-db-phase:64px" value=""></div>`, [94, 0, 12, 25], "date-time", [345, 121, 12, 25]),
  DB("db-radio-on", `<div style="padding:12px;background:#eeeeee"><input type="radio" id="s" checked></div>`, [0, 0, 16, 12], "general-controls", [266, 267, 16, 12]),
  DB("db-radio-off", `<div style="padding:12px;background:#eeeeee"><input type="radio" id="s"></div>`, [0, 0, 16, 12], "general-controls", [266, 250, 16, 12]),
  // On the window paper as Date & Time has it there; Mac OS draws this field's rows half a tile along.
  { ...DB("db-field-corner", `<div style="padding:12px;background:url(${ART}/paper.png) -23px -19px"><input type="text" id="s" style="width:106px;height:25px;--clio-db-phase:64px" value=""></div>`, [0, 0, 12, 25], "date-time", [251, 121, 12, 25]), mask: [[5, 6, 7, 13]] },   // masked: the date's "11"
  // Control Panels submenu (194..350), Energy Saver chosen: row 175..192, underline 210..333 x 189..191.
  // Menus at the item's place in the real menu: the paper and pens run from the menu's corner.
  { ...DB("db-menu-underline", `<div style="padding:12px;background:#fff"><ul class="menu" role="menu" style="width:157px"><li role="none" style="height:145px;min-height:0;padding:0"></li><li role="none" class="active" id="s"><span role="menuitem">Energy Saver</span></li></ul></div>`, [15, 14, 124, 3], "control-panels-menu", [209, 189, 124, 3]), mask: [[30, 0, 17, 3]] },   // masked: the pointer, and the icon's place (clio's item has no icon)
  DB("db-menu-separator", `<div style="padding:12px;background:#fff"><ul class="menu" role="menu" style="width:150px;--clio-menu-border-top-width:0px;--clio-db-phase:64px"><li role="none" style="height:89px;min-height:0;padding:0"></li><li role="separator" id="s"></li></ul></div>`, [-1, 0, 100, 9], "file-menu", [35, 111, 100, 9]),
  { ...DB("db-menu-corner", `<div style="padding:12px;background:#ccccff"><ul class="menu" role="menu" id="s" style="width:150px;height:289px;--clio-menu-border-top-width:0px;--clio-db-phase:64px"></ul></div>`, [130, 270, 24, 23], "file-menu", [165, 292, 24, 23]), mask: [[22, 0, 2, 14]] },   // the File menu's lower right, shade included; masked: the Finder window behind
  { ...DB("db-menu-corner-left", `<div style="padding:12px;background:#ccccff"><ul class="menu" role="menu" id="s" style="width:150px;height:289px;--clio-menu-border-top-width:0px;--clio-db-phase:64px"></ul></div>`, [-2, 270, 24, 23], "file-menu", [33, 292, 24, 23]), mask: [[0, 0, 2, 14], [22, 3, 2, 9]] },   // masked: the window behind, "Print Desktop…"
  { ...DB("db-menu-corner-top", `<div style="padding:12px;background:#9999cc"><ul class="menu" role="menu" id="s" style="width:150px;height:289px;--clio-menu-border-top-width:0px;--clio-db-phase:64px"></ul></div>`, [130, 0, 24, 12], "file-menu", [165, 22, 24, 12]), mask: [[0, 3, 6, 9], [22, 3, 2, 9]] },   // masked: the ⌘N shortcut, the window behind
);

// System 7.5.3's Control Strip (same frame as the scroll bar specimens).
specimens.push(
  S7("s7-strip-start", `<div class="control-strip" id="s"><button class="control-strip-scroll control-strip-scroll-back" disabled aria-label="Scroll back"></button><div class="control-strip-modules" role="toolbar" aria-label="Control Strip"><div class="control-strip-module-track"><button class="control-strip-module" aria-haspopup="menu" aria-label="Module"></button></div></div><button class="control-strip-scroll control-strip-scroll-forward" disabled aria-label="Scroll forward"></button><button class="control-strip-handle" aria-label="Collapse"></button></div>`, [0, 0, 29, 24], "folder-window", [0, 576, 29, 24]),
);

// Platinum, re-measured: crops of Mac OS 9.0 from `npm run capture:platinum`.
const p9dir = join(root, ".fidelity/platinum9");
const P9 = (id: string, html: string, crop: number[], file: string, ref: number[], opt: Partial<Specimen> = {}): Specimen => ({ id, era: "platinum", group: "platinum9", html, crop, refFile: join(p9dir, file + ".png"), refCrop: ref, ...opt });
const strip = (cls = "", id = ""): string => `<div class="control-strip${cls}" ${id === "strip" ? 'id="s"' : ""}><button class="control-strip-scroll control-strip-scroll-back" disabled aria-label="Scroll back"></button><div class="control-strip-modules" role="toolbar" aria-label="Control Strip"><div class="control-strip-module-track">${'<button class="control-strip-module" aria-haspopup="menu" aria-label="Module"></button>'.repeat(4)}</div></div><button class="control-strip-scroll control-strip-scroll-forward" disabled aria-label="Scroll forward"></button><button class="control-strip-handle" ${id === "handle" ? 'id="s"' : ""} aria-label="Collapse"></button></div>`;
specimens.push(
  P9("p9-checkbox-on", `<div style="padding:12px;background:#eeeeee"><input type="checkbox" id="s" checked></div>`, [0, 0, 14, 12], "general-controls", [33, 81, 14, 12]),
  P9("p9-checkbox-off", `<div style="padding:12px;background:#eeeeee"><input type="checkbox" id="s"></div>`, [0, 0, 12, 12], "general-controls", [33, 129, 12, 12]),
  P9("p9-radio-on", `<div style="padding:12px;background:#eeeeee"><input type="radio" id="s" checked></div>`, [0, 0, 12, 12], "general-controls", [268, 265, 12, 12]),
  P9("p9-radio-off", `<div style="padding:12px;background:#eeeeee"><input type="radio" id="s"></div>`, [0, 0, 12, 12], "general-controls", [268, 282, 12, 12]),
  // Appearance control panel (window outline 161..636 x 68..): title bar ends, "Set Desktop", the disabled pop-up.
  // The whole bar with its title: Charcoal's antialiasing comes from window titles (capture:charcoal-ui).
  { ...P9("p9-titlebar", beside("#ffff99", `<div class="window" id="s" style="width:476px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Appearance</h2><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:40px"></div></div>`), [0, 0, 477, 22], "appearance", [161, 68, 477, 22]) },
  P9("p9-titlebar-left", `<div class="window" id="s" style="width:476px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Appearance</h2><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:40px"></div></div>`, [0, 0, 30, 22], "appearance", [161, 68, 30, 22]),
  // The collapse box clicked (Games, Mac OS 9.0; frame collapsed): the title bar alone, closed by the
  // frame. The title (a folder icon and "Games") and the desktop by the shadow's notches are masked.
  { ...P9("p9-collapsed", beside("#9999cc", `<div class="window collapsed" id="s" style="width:386px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Games</h2><button class="resize" aria-label="Zoom"></button><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:40px"></div></div>`), [0, 0, 387, 23], "collapsed", [40, 68, 387, 23]), mask: [[150, 2, 90, 18]] },   // the title: a folder icon and "Games"
  // The same title with its icon's place (the icon masked): the name stands where the Mac's does.
  { ...P9("p9-title-icon", beside("#9999cc", `<div class="window collapsed" id="s" style="width:386px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">Games</h2><button class="resize" aria-label="Zoom"></button><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:40px"></div></div>`), [0, 0, 387, 23], "collapsed", [40, 68, 387, 23]), mask: [[163, 3, 16, 16]] },   // the icon
  P9("p9-titlebar-right", `<div class="window" id="s" style="width:476px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Appearance</h2><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:40px"></div></div>`, [438, 0, 36, 22], "appearance", [599, 68, 36, 22]),
  P9("p9-button-end", `<div style="padding:12px;background:#eeeeee"><button id="s" style="width:86px">Set Desktop</button></div>`, [0, 0, 86, 20], "appearance", [534, 369, 86, 20]),
  P9("p9-popup-disabled", `<div style="padding:12px;background:#eeeeee"><select id="s" style="width:194px" disabled><option>Position Automatically</option></select></div>`, [160, 0, 34, 20], "appearance", [567, 337, 34, 20]),
  P9("p9-group-corner", `<div style="padding:12px;background:#eeeeee;--clio-pane-bg:#eeeeee"><fieldset id="s" style="width:200px;height:60px"><legend>Desktop</legend></fieldset></div>`, [0, 0, 12, 30], "general-controls", [18, 51, 12, 30], { noMetrics: true }),
  P9("p9-menu-separator", `<div style="padding:12px;background:#fff"><ul class="menu" role="menu" style="width:176px"><li><span>Close Window</span></li><li role="separator" id="s"></li><li><span>Get Info</span></li></ul></div>`, [0, 0, 100, 6], "file-menu", [38, 100, 100, 6]),
  P9("p9-popup-end", `<div style="padding:12px;background:#eeeeee"><select id="s" style="width:180px"><option>Apple platinum</option></select></div>`, [156, 0, 24, 20], "appearance-tab", [444, 143, 24, 20]),
  { ...P9("p9-button-held", `<div style="padding:12px;background:#eeeeee"><button class="active" id="s" style="width:86px">Set Desktop</button></div>`, [0, 0, 86, 20], "button-held", [534, 369, 86, 20]), mask: [[25, 1, 13, 19]] },   // the pointer, held on the label
  // Finder list view (Mac OS 9.0, frames hig/platinum9/list, list-open): headers, a disclosure triangle.
  { ...P9("p9-list-header", `<table class="list-view" id="s" style="width:374px;table-layout:fixed"><colgroup><col style="width:214px"><col style="width:145px"><col style="width:15px"></colgroup><thead><tr><th aria-sort="ascending"></th><th></th><th class="sort-direction"></th></tr></thead></table>`, [0, 0, 374, 21], "../hig/platinum9/list", [30, 95, 374, 21]), mask: [[40, 3, 40, 13], [216, 3, 90, 13]] },   // the header labels left out: the Finder's Geneva 10 is not among clio.css's fonts
  // Mouse control panel, "Mouse Tracking" slider (frame hig/platinum9/mouse).
  P9("p9-slider", `<div style="padding:12px;background:#dddddd;display:flex"><input type="range" id="s" min="0" max="141" value="78" style="width:156px"></div>`, [0, 0, 156, 16], "../hig/platinum9/mouse", [53, 127, 156, 16]),
  // The same slider dragged to each end (frames slider-min, slider-max): the thumb stops 3px inside the track.
  P9("p9-slider-min", `<div style="padding:12px;background:#dddddd;display:flex"><input type="range" id="s" min="0" max="141" value="0" style="width:156px"></div>`, [0, 0, 156, 16], "slider-min", [53, 127, 156, 16]),
  P9("p9-slider-max", `<div style="padding:12px;background:#dddddd;display:flex"><input type="range" id="s" min="0" max="141" value="141" style="width:156px"></div>`, [0, 0, 156, 16], "slider-max", [53, 127, 156, 16]),
  // Navigation Services, the Shortcuts bevel button (frame hig/platinum9/nav); its icon masked.
  { ...P9("p9-bevel-menu", `<div style="padding:12px;background:#dddddd"><button class="bevel menu" id="s" style="width:36px;height:27px" aria-label="Shortcuts"></button></div>`, [0, 0, 36, 27], "../hig/platinum9/nav", [490, 198, 36, 27]), mask: [[9, 5, 23, 16]] },   // the icon
  // The Recent button, dimmed (same frame): flat, its arrow #777; its icon masked.
  { ...P9("p9-bevel-menu-dimmed", `<div style="padding:12px;background:#dddddd"><button class="bevel menu" id="s" style="width:36px;height:27px" aria-label="Recent" disabled></button></div>`, [0, 0, 36, 27], "../hig/platinum9/nav", [562, 198, 36, 27]), mask: [[10, 6, 16, 16]] },   // the icon
  // The Open dialog's foot (same frame): Show Preview, the separator, help, Cancel and Open, the
  // window's lower edge; the grow box masked (the dialog has none in clio.css).
  { ...P9("p9-nav-dialog-foot", `<div style="padding:12px;background:#eeeeee">${navDialog.html.replace('class="window movable-modal nav-dialog"', 'id="s" class="window movable-modal nav-dialog"')}</div>`, [0, 240, 429, 47], "../hig/platinum9/nav", [185, 406, 429, 47]), mask: [[411, 28, 18, 19]] },
  // A selected file (same frame): the name's box; the name masked (Geneva 10 is not among clio.css's fonts).
  { ...P9("p9-list-view-selected", `<div style="padding:12px;background:#eeeeee"><table class="list-view" style="width:200px"><tbody><tr aria-selected="true"><td class="sorted" id="s"><span class="name" style="width:60px;margin-left:36px">&nbsp;</span></td></tr></tbody></table></div>`, [30, 0, 78, 19], "../hig/platinum9/nav", [230, 250, 78, 19]), mask: [[0, 0, 6, 19], [10, 5, 60, 11]] },   // the icon and the name
  // Date & Time while its date is edited (frame hig/platinum9/date-time-edit): the focus ring, the little arrows.
  { ...P9("p9-focus-field", `<div style="padding:12px;background:#dddddd"><input type="text" id="s" style="width:104px;height:23px" value=""></div><script>document.getElementById("s").focus()</script>`, [-2, -2, 40, 27], "../hig/platinum9/date-time-edit", [251, 114, 40, 27]), mask: [[5, 4, 35, 19]] },   // the date's digits
  { ...P9("p9-little-arrows", `<div style="padding:12px;background:#dddddd"><span class="little-arrows" id="s" role="group" aria-label="Date"><button class="up" aria-label="Later"></button><button class="down" aria-label="Earlier"></button></span></div>`, [0, 0, 13, 23], "../hig/platinum9/date-time-edit", [359, 116, 13, 23]), mask: [[0, 0, 13, 1], [0, 0, 1, 23], [12, 0, 1, 23], [0, 22, 13, 1]] },   // the focus ring round the pair (drawn by its field)
  P9("p9-little-arrows-dimmed", `<div style="padding:12px;background:#dddddd"><span class="little-arrows" id="s" role="group" aria-label="Date" aria-disabled="true"><button class="up" aria-label="Later"></button><button class="down" aria-label="Earlier"></button></span></div>`, [0, 0, 13, 23], "date-time", [359, 116, 13, 23]),
  // Network Browser looking for servers (frame hig/platinum9/netb-0): the first frame, stopped.
  P9("p9-chasing-arrows", `<div style="padding:12px;background:#dddddd"><span class="chasing-arrows" id="s" role="status" aria-label="Looking" style="--clio-chasing-arrows-frames:3"></span><style>.chasing-arrows::before{animation:none!important}</style></div>`, [0, 0, 16, 16], "../hig/platinum9/netb-0", [20, 56, 16, 16]),
  P9("p9-separator", `<div style="padding:12px;background:#dddddd"><hr class="separator" id="s" style="width:185px;margin:0"></div>`, [0, 0, 185, 2], "../hig/platinum9/mouse", [36, 172, 185, 2]),
  P9("p9-help-button", `<div style="padding:12px;background:#dddddd"><button class="help-button" id="s" aria-label="Help"></button></div>`, [0, 0, 21, 20], "../hig/platinum9/keyboard", [110, 331, 21, 20]),
  // Application Switcher (frame hig/platinum9/switcher): a utility window's title bar ends.
  P9("p9-utility-left", `<div style="padding:12px;background:#eeeeee"><div class="window utility" id="s" style="width:158px;height:110px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title"></h2><button class="zoom" aria-label="Zoom"></button><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="flex:1;background:#888"></div></div></div>`, [0, 0, 40, 15], "../hig/platinum9/switcher", [612, 240, 40, 15]),
  P9("p9-utility-right", `<div style="padding:12px;background:#9999cc"><div class="window utility" id="s" style="width:158px;height:110px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title"></h2><button class="zoom" aria-label="Zoom"></button><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="flex:1;background:#888"></div></div></div>`, [124, 0, 35, 15], "../hig/platinum9/switcher", [736, 240, 35, 15]),
  // Navigation Services "Open" (frame hig/platinum9/nav): a movable modal window is a window with no close box.
  P9("p9-movable-modal-left", `<div style="padding:12px;background:#eeeeee"><div class="window movable-modal" id="s" style="width:429px;height:285px"><div class="title-bar"><h2 class="title"></h2></div><div class="window-pane" style="flex:1"></div></div></div>`, [0, 0, 40, 22], "../hig/platinum9/nav", [185, 166, 40, 22]),
  // The right end of the same window: the ridges end 4px before the edge over solid #cccccc,
  // the #999999 line inside the black border. Two junction cells are masked: the capture
  // draws the #999 line's first row and the rule's last column one row differently.
  { ...P9("p9-movable-modal-right", `<div style="padding:12px;background:#eeeeee"><div class="window movable-modal" id="s" style="width:429px;height:285px"><div class="title-bar"><h2 class="title"></h2></div><div class="window-pane" style="flex:1"></div></div></div>`, [389, 0, 40, 22], "../hig/platinum9/nav", [574, 166, 40, 22]), mask: [[38, 1, 1, 1], [38, 21, 1, 1]] },
  // Balloon Help over Infinite HD (frame hig/platinum9/balloon): the balloon's top and bottom corners.
  { ...P9("p9-balloon-top", `<div style="padding:30px 12px 12px;background:#eeeeee"><div class="balloon" id="s" style="width:160px;height:121px"></div></div>`, [0, 0, 140, 12], "../hig/platinum9/balloon", [594, 149, 140, 12]), mask: [[0, 0, 5, 5]] },   // the window behind, touching the corner
  { ...P9("p9-balloon-bottom", `<div style="padding:30px 12px 12px;background:#eeeeee"><div class="balloon" id="s" style="width:160px;height:121px"></div></div>`, [0, 109, 160, 12], "../hig/platinum9/balloon", [594, 258, 160, 12]), mask: [[0, 8, 5, 4], [0, 0, 160, 3], [155, 7, 5, 5]] },   // what lies behind the corners
  P9("p9-disclosure", `<div style="padding:12px;background:#dddddd"><button class="disclosure" id="s" aria-label="Show"></button></div>`, [0, 0, 13, 13], "../hig/platinum9/list", [34, 120, 13, 13]),
  P9("p9-disclosure-open", `<div style="padding:12px;background:#dddddd"><button class="disclosure" id="s" aria-expanded="true" aria-label="Hide"></button></div>`, [0, 0, 13, 13], "../hig/platinum9/list-open", [34, 120, 13, 13]),
  // Control Strip, Finder desktop: end cap and the idle back-scroll cell (0..28), a module's frame, the tab.
  P9("p9-strip-start", strip("", "strip"), [0, 0, 29, 24], "strip-expanded", [0, 576, 29, 24]),
  P9("p9-strip-handle", `<div style="padding:12px;background:#9999cc">${strip("", "handle")}</div>`, [0, 0, 18, 24], "strip-expanded", [164, 576, 18, 24]),
  P9("p9-strip-collapsed", `<div style="padding:12px;background:#9999cc">${strip(" is-collapsed", "strip")}</div>`, [0, 0, 18, 24], "strip-collapsed", [0, 576, 18, 24]),
);

// Standard File under the Appearance Manager (Stickies' Import and Export Text): Mac OS 9.0,
// frames platinum9/sf-open and sf-save, and Mac OS 8.5 in Drawing Board, frames
// drawingboard/sf-open and sf-save. Masked as in System 7: the pop-up, the icons (drawn by
// clio.css), the list (aliases' italic names, the scroll bar the Mac leaves empty or sizes
// to its own count), the selected name, what lies behind the frame's corners; in Platinum,
// the bevel's two far corner pixels (one #bbbbbb pixel past each #999999 line); in Drawing
// Board, the dimmed Eject (its pens do not dim in clio.css), the default ring's right end
// and the pixel where Desktop's "p" meets the hatch. Text on white is in ink boxes: clio.css
// blends Charcoal's levels one step lighter there. Rows are [class, name, dimmed?]; the
// first Open row is chosen.
const sf = (id: string, action: string, rows: [string, string, boolean?][], save = ""): string => `<div class="modal-dialog standard-file" id="s" role="dialog" aria-label="${action}">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Apple Menu Items</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
${rows.map(([cls, name, dim], i) => `      <li role="option" class="sf-${cls}"${dim ? ' aria-disabled="true"' : ""}${!save && i === 0 ? ' aria-selected="true"' : ""}>${name}</li>`).join("\n")}
    </ul>${save && `
    <label for="${id}-name">Save the text of this note as:</label>
    <input type="text" id="${id}-name" value="${save}">
    <label class="sf-option"><input type="checkbox"> Save As Stationery</label>`}
  </div>
  <div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Desktop</button>${save && `
    <button class="sf-new-folder">New</button>`}
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">${action}</button>
  </div>
</div>`;
const p9Save: [string, string, boolean?][] = [["document", "Apple System Profiler", true], ["document", "Calculator", true], ["document", "Chooser", true], ["folder", "Control Panels"], ["folder", "Favorites"]];
const dbSave: [string, string, boolean?][] = [["document", "Apple FM Radio", true], ["document", "Apple System Profiler", true], ["document", "Apple Video Player", true], ["document", "AppleCD Audio Player", true], ["folder", "Automated Tasks"]];
specimens.push(
  { ...P9("p9-standard-file-open", sf("p9o", "Open", [["folder", "Control Panels"], ["folder", "Favorites"], ["folder", "Recent Applications"]]), [0, 0, 357, 179], "sf-open", [221, 100, 357, 179]), mask: [[42, 12, 170, 19], [19, 36, 15, 128], [34, 36, 185, 128], [220, 35, 15, 129], [241, 18, 16, 8], [353, 2, 1, 1], [2, 175, 1, 1], [356, 0, 1, 2], [0, 178, 2, 1]], ink: [[258, 16, 78, 11], [286, 42, 30, 14]] },
  { ...P9("p9-standard-file-save", sf("p9s", "Save", p9Save, "Welcome to Infinite Macintosh!"), [0, 0, 357, 224], "sf-save", [221, 95, 357, 224]), mask: [[42, 12, 170, 19], [19, 36, 216, 90], [241, 18, 16, 8], [303, 96, 22, 16], [21, 163, 212, 16], [353, 2, 1, 1], [2, 220, 1, 1], [356, 0, 1, 2], [0, 223, 2, 1]], ink: [[258, 16, 78, 11], [286, 42, 30, 14], [22, 144, 180, 12], [38, 196, 122, 14]] },
  { ...DB("db-standard-file-open", sf("dbo", "Open", [["folder", "Automated Tasks"], ["folder", "Control Panels"], ["folder", "Favorites"], ["folder", "Internet Access"], ["folder", "Recent Applications"], ["folder", "Recent Documents"]]), [-1, 0, 360, 182], "sf-open", [221, 107, 360, 182]), mask: [[41, 9, 172, 20], [18, 34, 15, 128], [33, 34, 185, 128], [218, 32, 17, 131], [239, 15, 18, 9], [255, 34, 86, 27], [317, 77, 1, 2], [335, 135, 7, 30], [0, 174, 8, 8], [353, 0, 7, 7]], ink: [[257, 14, 80, 12]] },
  { ...DB("db-standard-file-save", sf("dbs", "Save", dbSave, "# CHANGELOG"), [-1, 0, 360, 227], "sf-save", [221, 102, 360, 227]), mask: [[41, 9, 172, 20], [18, 33, 217, 92], [239, 15, 18, 9], [255, 34, 86, 27], [300, 94, 22, 17], [317, 77, 1, 2], [20, 160, 212, 17], [335, 160, 7, 30], [0, 219, 8, 8], [353, 0, 7, 7]], ink: [[257, 14, 80, 12], [20, 142, 180, 12], [38, 194, 122, 14]] },
);

// clio.js scroll bars (fixed-size scroll box, Smart Scrolling): Finder windows in
// System 7.5.3 and Mac OS 9.0, frames hig/*/finder-scroll*.
const jsScroll = (h: number, extra = ""): string => `<div class="clio-scroll" id="s" ${extra} style="width:200px;height:${h}px;overflow-x:hidden;overflow-y:scroll;background:#fff"><div style="height:4000px"></div></div>`;
specimens.push(
  { ...S7("s7-js-scroll-top", jsScroll(124), [185, 0, 15, 41], "../hig/system7/finder-scroll", [405, 110, 15, 41]), js: true },
  { ...P9("p9-js-scroll-fixed", jsScroll(122), [185, 0, 15, 122], "../hig/platinum9/finder-scroll-fixed", [405, 111, 15, 122]), js: true },
  { ...P9("p9-js-scroll-off-h", `<div class="clio-scroll" id="s" style="width:359px;height:60px;overflow-x:scroll;overflow-y:hidden;background:#fff"><div style="height:20px"></div></div>`, [0, 45, 359, 15], "../hig/platinum9/finder-scroll-fixed", [46, 233, 359, 15]), js: true },
  { ...P9("p9-js-scroll-smart", jsScroll(122, 'data-clio-scrolling="smart"'), [185, 0, 15, 122], "../hig/platinum9/finder-scroll-smart", [405, 111, 15, 122]), js: true },
  // An open pop-up menu (Appearance > Fonts, Large System Font held, the pointer moved off the menu; frame
  // popup-open): clio.js draws it (base-select hidden from it), and where the browser draws it, base-select.
  // Masked: only the panel behind the shadow's notch (#eeeeee there; the backdrop here is #dddddd).
  { ...P9("p9-js-popup-open", `<script>{ const f = CSS.supports.bind(CSS); CSS.supports = (a, b) => (a === "appearance" && b === "base-select") ? false : f(a, b); }</script><div class="clio" style="padding:12px 0 140px 12px;background:#dddddd;width:400px"><select id="s" style="width:161px"><option selected>Charcoal</option><option>Chicago</option><option>Capitals</option><option>Gadget</option><option>Sand</option><option>Techno</option><option>Textile</option></select></div>`, [0, 0, 142, 115], "fonts-popup-open", [333, 143, 142, 115]), mask: [[0, 114, 2, 1]], js: true,
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 380, b.y + 10, { steps: 3 }); } },
  { ...P9("p9-popup-open", `<div class="clio" style="padding:12px 0 140px 12px;background:#dddddd;width:400px"><select id="s" style="width:161px"><option selected>Charcoal</option><option>Chicago</option><option>Capitals</option><option>Gadget</option><option>Sand</option><option>Techno</option><option>Textile</option></select></div>`, [0, 0, 142, 115], "fonts-popup-open", [333, 143, 142, 115]), mask: [[0, 114, 2, 1]], js: true, baseSelect: true,
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 380, b.y + 10, { steps: 3 }); } },
  // The same moment, the button's end: its arrows drawn pressed (the menu's frame and shadow at the left).
  // Masked: only the panel behind the button's rounded corners (#eeeeee there).
  { ...P9("p9-js-popup-open-arrows", `<script>{ const f = CSS.supports.bind(CSS); CSS.supports = (a, b) => (a === "appearance" && b === "base-select") ? false : f(a, b); }</script><div class="clio" style="padding:12px 0 140px 12px;background:#dddddd;width:400px"><select id="s" style="width:161px"><option selected>Charcoal</option><option>Chicago</option><option>Capitals</option><option>Gadget</option><option>Sand</option><option>Techno</option><option>Textile</option></select></div>`, [140, 0, 21, 20], "fonts-popup-open", [473, 143, 21, 20]), mask: [[19, 0, 2, 2], [20, 18, 1, 2], [19, 19, 1, 1]], js: true,
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 380, b.y + 10, { steps: 3 }); } },
  { ...P9("p9-popup-open-arrows", `<div class="clio" style="padding:12px 0 140px 12px;background:#dddddd;width:400px"><select id="s" style="width:161px"><option selected>Charcoal</option><option>Chicago</option><option>Capitals</option><option>Gadget</option><option>Sand</option><option>Techno</option><option>Textile</option></select></div>`, [140, 0, 21, 20], "fonts-popup-open", [473, 143, 21, 20]), mask: [[19, 0, 2, 2], [20, 18, 1, 2], [19, 19, 1, 1]], js: true, baseSelect: true,
    act: async (page, b) => { await page.mouse.move(b.x + 80, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 380, b.y + 10, { steps: 3 }); } },
  // The down arrow held (Mac OS 9.0 Finder, Smart Scrolling as Infinite Mac sets it; frame arrow-held,
  // the pointer in its corner masked).
  { ...P9("p9-js-scroll-arrow-held", jsScroll(122, 'data-clio-scrolling="smart"'), [186, 108, 14, 14], "arrow-held", [390, 305, 14, 14]), js: true, mask: [[10, 11, 4, 3]],
    act: async (page, b) => { await page.mouse.move(b.x + 190, b.y + 112); await page.mouse.down(); } },
);

// CJK (design decisions 9 and 10): frames from tooling/emulator/measure-cjk.sh in .fidelity/cjk,
// KanjiTalk 7.5.3 (System 7) and Mac OS 9.0 with the Chinese Language Kits. Clio's stand-in
// (Fusion Pixel 12px) is not Osaka or Taipei, so each glyph run is an `ink` box: left out of
// the pixel count, and checked instead for the rows that carry ink (the row height, the
// baseline and the ink's band). The frame and the backgrounds around them are compared as usual.
const cjkdir = join(root, ".fidelity/cjk");
const CJ = (id: string, era: string, html: string, crop: number[], file: string, ref: number[]): Specimen => ({ id, era, group: "cjk", html, crop, refFile: join(cjkdir, file + ".png"), refCrop: ref });
// The stand-in alone: a Mac with an Osaka installed (current macOS has one) would draw the
// Japanese specimens in it, ahead of the stand-in, as the stack intends for real pages.
const standIn = `<style>:lang(ja) { --clio-font-cjk: "Clio Pixel JA"; } :lang(zh) { --clio-font-cjk: "Clio Pixel SC"; } :is(:lang(zh-Hant), :lang(zh-TW)) { --clio-font-cjk: "Clio Pixel TC"; }</style>`;
const noBaseSelect = `<script>{ const f = CSS.supports.bind(CSS); CSS.supports = (a, b) => (a === "appearance" && b === "base-select") ? false : f(a, b); }</script>`;
specimens.push(
  // ファイル open: the first two items, the menu's left edge at 33 under the bar; the pointer, left on the title, masked.
  { ...CJ("s7-ja-menu-items", "system7", `${standIn}<div style="padding:12px;background:#fff"><ul class="menu" role="menu" lang="ja" id="s" style="width:157px"><li role="none"><span role="menuitem">新規フォルダ</span></li><li role="none"><span role="menuitem">開く</span></li></ul></div>`, [0, 0, 90, 32], "kt-file-menu", [33, 20, 90, 32]), mask: [[27, 0, 9, 4]], ink: [[13, 0, 77, 16], [13, 16, 77, 16]] },
  // The alert Page Setup gives without a printer: three lines of the system font, 16px apart.
  { ...CJ("s7-ja-alert-text", "system7", `${standIn}<div style="padding:12px;background:#fff"><div lang="ja" id="s" style="font-family:var(--clio-font-chrome);font-size:12px;line-height:16px;white-space:nowrap;background:#fff">プリンタが選択されていません。セレクタを使って<br>プリンタを選択してください。したがって、用紙設<br>定ウインドウ は開くことができませんでした。</div></div>`, [0, 0, 280, 48], "kt-page-setup", [290, 128, 280, 48]), ink: [[0, 0, 280, 16], [0, 16, 280, 16], [0, 32, 280, 16]] },
  // The Text control panel's Script pop-up held open on Roman (Charcoal), over 繁體中文 and 简体中文.
  // Masked: the pointer, and a gap that is not CJK's: Mac OS 9 lights the top line of a highlighted
  // first item (102,102,204) and the corner beside it, which clio.css's pop-ups do not draw yet.
  { ...CJ("p9-zh-popup-open", "platinum", `${standIn}${noBaseSelect}<div class="clio" style="padding:12px 0 140px 12px;background:#dddddd;width:400px"><select id="s" style="width:116px"><option selected>Roman</option><option lang="zh-Hant">繁體中文</option><option lang="zh-Hans">简体中文</option></select></div>`, [0, 0, 97, 50], "p9-script-popup-open", [189, 138, 97, 50]), js: true,
    ink: [[5, 17, 91, 16], [5, 33, 91, 16]], mask: [[44, 6, 13, 18], [1, 1, 95, 1], [96, 0, 1, 2]],
    act: async (page, b) => { await page.mouse.move(b.x + 40, b.y + 10); await page.mouse.down(); await page.mouse.move(b.x + 47, b.y + 9, { steps: 3 }); } },
);

// The rare controls, measured in Infinite Mac.
// Rounded-corner window: the Calculator desk accessory, 106x168, in each system
// (frames rdoc-calc*: System 6 over the Finder's white window, the others over the
// desktop). The Calculator's own content (its keys, its heavy right and bottom
// edge) is not the window's: crops keep to the title bar, the left frame and the
// bottom-left corner. Pixels outside a corner's curve show what lay behind.
const rdoc = (cls = "", bg = "#ffffff"): string => `<div style="padding:12px;background:${bg}"><div class="rounded-window${cls}" id="s" style="width:106px;height:168px"><div class="rounded-title"><button class="close" aria-label="Close"></button><h2>Calculator</h2></div></div></div>`;
const rdocOut = [[0, 0, 5, 1], [0, 1, 3, 1], [0, 2, 2, 1], [0, 3, 1, 2], [101, 0, 5, 1], [103, 1, 3, 1], [104, 2, 2, 1], [105, 3, 1, 2]];
const rdocIn = [[2, 0, 4, 2], [3, 2, 3, 1], [4, 3, 2, 1]];   // the Calculator's content inside the bottom-left curve
// Mac OS 8.5 and 9.0 antialias the title: ten of its faintest edge pixels (level 3 of 15)
// are not in Clio Sans '97 Title, whose levels were read from other captures.
const rdocFaint = rdocOut.concat([[30, 5], [29, 6], [36, 9], [67, 9], [39, 10], [70, 10], [58, 11], [38, 12], [69, 12], [77, 12]].map(([x, y]) => [x, y, 1, 1]));
specimens.push(
  S6("s6-rdoc-title", rdoc(), [0, 0, 106, 19], "rdoc-calc", [203, 89, 106, 19]),
  { ...S6("s6-rdoc-title-inactive", rdoc(" inactive"), [0, 0, 106, 19], "rdoc-calc-inactive", [203, 89, 106, 19]), mask: rdocOut },
  S6("s6-rdoc-left", rdoc(), [0, 19, 1, 143], "rdoc-calc", [203, 108, 1, 143]),
  { ...S6("s6-rdoc-bottom-left", rdoc(), [0, 162, 6, 6], "rdoc-calc", [203, 251, 6, 6]), mask: rdocIn },
  { ...S7("s7-rdoc-title", rdoc(), [0, 0, 106, 19], "rdoc-calc", [587, 424, 106, 19]), mask: rdocOut },
  S7("s7-rdoc-left", rdoc(), [0, 19, 1, 143], "rdoc-calc", [587, 443, 1, 143]),
  { ...P9("p9-rdoc-title", rdoc(), [0, 0, 106, 19], "rdoc-calc", [547, 431, 106, 19]), mask: rdocFaint },
  { ...P9("p9-rdoc-title-inactive", rdoc(" inactive"), [0, 0, 106, 19], "rdoc-calc-inactive", [547, 431, 106, 19]), mask: rdocFaint },
  { ...DB("db-rdoc-title", rdoc(), [0, 0, 106, 19], "rdoc-calc", [347, 127, 106, 19]), mask: rdocFaint },
);
// Side-title utility window: the Appearance SDK's "Side Utility Window" in Mac OS 9.0
// (frame side-utility: active at 490,454, 255x92 over the desktop; inactive at 90,129,
// 315x82). Its content is the sample's list (a sunken frame), so crops keep to the
// window's frame, bar and drop.
const dbUtility = `<div style="padding:12px;background:#9999cc"><div class="window utility" id="s" style="width:163px;height:99px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Applications</h2><button class="zoom" aria-label="Zoom"></button><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="flex:1"></div></div></div>`;
const side = (cls: string, w: number, h: number, bg: string): string => `<div style="padding:12px;background:${bg}"><div class="window utility side${cls}" id="s" style="width:${w}px;height:${h}px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Tools</h2><button class="collapse" aria-label="Collapse"></button></div><div class="window-pane" style="flex:1;background:#ffffff"></div></div></div>`;
specimens.push(
  P9("p9-side-bar", side("", 255, 92, "#9999cc"), [0, 0, 12, 92], "side-utility", [490, 454, 12, 92]),
  P9("p9-side-top", side("", 255, 92, "#9999cc"), [12, 0, 230, 2], "side-utility", [502, 454, 230, 2]),
  P9("p9-side-right", side("", 255, 92, "#9999cc"), [253, 0, 4, 85], "side-utility", [743, 454, 4, 85]),
  P9("p9-side-bottom", side("", 255, 92, "#9999cc"), [0, 90, 240, 4], "side-utility", [490, 544, 240, 4]),
  P9("p9-side-inactive", side(" inactive", 315, 82, "#9999cc"), [0, 0, 12, 82], "side-utility", [90, 129, 12, 82]),
  // Drawing Board: the same sample in Mac OS 8.5 (rc8 run, frame side3: the frame's
  // top-left at 486,454, content 237x84 at 504,463). The sample draws its own scroll bars
  // and size box in the content's foot and right, so the crops keep to the frame's bands.
  DB("db-side-bar", side("", 260, 101, "#9999cc"), [0, 0, 18, 101], "../rc8/side3", [486, 454, 18, 101]),
  DB("db-side-top", side("", 260, 101, "#9999cc"), [18, 0, 244, 9], "../rc8/side3", [504, 454, 244, 9]),
  DB("db-side-right", side("", 260, 101, "#9999cc"), [255, 0, 7, 83], "../rc8/side3", [741, 454, 7, 83]),
  DB("db-side-bottom", side("", 260, 101, "#9999cc"), [0, 93, 240, 8], "../rc8/side3", [486, 547, 240, 8]),
  // Top-title utility window: the Application Switcher's palette (163x99 at 606,210 in
  // hig/drawingboard/switcher). Its content is the switcher's list and other windows sit
  // behind the frame's open pixels, so the crops keep to opaque frame (checked against
  // theme-layout.py's drawing): the title bar either side of the title (clio.css sets the title wider than 8.5,
  // a font matter of its own), the edges, the foot.
  DB("db-utility-titlebar-left", dbUtility, [19, 5, 17, 13], "../hig/drawingboard/switcher", [625, 215, 17, 13]),
  DB("db-utility-titlebar-right", dbUtility, [120, 5, 38, 13], "../hig/drawingboard/switcher", [726, 215, 38, 13]),
  DB("db-utility-left", dbUtility, [3, 19, 5, 72], "../hig/drawingboard/switcher", [609, 229, 5, 72]),
  DB("db-utility-right", dbUtility, [158, 19, 5, 20], "../hig/drawingboard/switcher", [764, 229, 5, 20]),
  DB("db-utility-bottom", dbUtility, [20, 91, 138, 5], "../hig/drawingboard/switcher", [626, 301, 138, 5]),
);
// Placard: the CDEF Tester's 100x50 placard (frames placard, placard-disabled) on the
// window's #ddd. Drawing Board's pencil frame drifts in shade: its face is compared.
const placard = (attr = "", bg = "#dddddd"): string => `<div style="padding:12px;background:${bg}"><span class="placard" id="s"${attr} style="width:100px;height:50px"></span></div>`;
specimens.push(
  P9("p9-placard", placard(), [0, 0, 100, 50], "placard", [204, 169, 100, 50]),
  P9("p9-placard-disabled", placard(' aria-disabled="true"'), [0, 0, 100, 50], "placard-disabled", [204, 169, 100, 50]),
  DB("db-placard-face", placard(), [1, 1, 98, 48], "placard", [205, 170, 98, 48]),
  DB("db-placard-disabled-face", placard(' aria-disabled="true"'), [1, 1, 98, 48], "placard-disabled", [205, 170, 98, 48]),
);
// Split bar (BBEdit 5.1 in Mac OS 9.0): unsplit above the vertical scroll bar (frame
// split-bar, rows 80..85 beside the white text area), and the split line of a window
// split in two (frame split-line, rows 300..306).
const splitView = (line: boolean): string => `<div class="split-view" id="s" style="width:200px;height:100px"><div class="split-bar" role="separator"></div><div class="window-pane" style="flex:1;background:#ffffff"></div>${line ? '<div class="split-line" role="separator"></div><div class="window-pane" style="flex:1;background:#ffffff"></div>' : ""}</div>`;
specimens.push(
  P9("p9-split-bar", splitView(false), [184, 1, 16, 6], "split-bar", [678, 80, 16, 6]),
  P9("p9-split-line", `<div style="height:7px;width:200px"></div>` + splitView(true).replace('id="s" ', "").replace('<div class="split-line" role="separator">', '<div class="split-line" id="s" role="separator">'), [85, 0, 115, 7], "split-line", [579, 300, 115, 7]),
);

// NeXTSTEP (dist/clio.nextstep.css). "nextstep": crops of NeXTStep 3.0 frames read 1:1 from
// Infinite Mac (tooling/emulator/drive.ts, frames in .fidelity/ns30; Infinite Mac has no 3.3).
// "nextstep-ais6": AI System 6's five Theme Lab tiles, which AI System 6 authored itself (no
// native frame behind them): a first-pass agreement check with the values ported from it.
const nxdir = join(root, ".fidelity/ns30");
const nxTiles = join(ais6, "internal/evidence/drafts/theme-lab-fidelity/nextstep/tiles");
const NX = (id: string, html: string, crop: number[], file: string, ref: number[], opt: Partial<Specimen> = {}): Specimen => ({ id, era: "nextstep", html, crop, refFile: join(nxdir, file + ".png"), refCrop: ref, ...opt });
const AX = (id: string, html: string, crop: number[], tile: string, ref: number[], opt: Partial<Specimen> = {}): Specimen => ({ id, era: "nextstep", group: "nextstep-ais6", html, crop, refFile: join(nxTiles, tile + "-reference.png"), refCrop: ref, ...opt });
const nxWindow = (w: number, title: string, buttons = '<button class="shade" aria-label="Miniaturize"></button>') => `<div class="window" id="s" style="width:${w}px"><div class="title-bar">${buttons}<h2 class="title">${title}</h2></div><div class="window-pane" style="height:40px"></div></div>`;
const nxMenu = `<ul class="menu-bar" role="menubar" aria-label="Workspace" id="s" style="width:93px"><li role="none"><button role="menuitem" aria-haspopup="true">Info</button></li><li role="none"><button role="menuitem" aria-haspopup="true">File</button></li><li role="none"><button role="menuitem">Hide <kbd>h</kbd></button></li></ul>`;
specimens.push(
  // The Workspace main menu at the screen's top left (frame boot1); the text is Helvetica set by
  // Display PostScript, masked: the browser's Helvetica cannot match it pixel for pixel (D3).
  NX("nx-menu-title", nxMenu, [0, 0, 93, 22], "boot1", [0, 0, 93, 22], { mask: [[4, 4, 70, 14]] }),
  NX("nx-menu-cell", nxMenu, [0, 22, 93, 20], "boot1", [0, 22, 93, 20], { mask: [[4, 3, 30, 14]] }),
  // The File Viewer (frame boot1: the key window, its frame at x 152-755, y 12): both ends of the
  // title bar, the miniaturize button in the left one; File Viewer has no close button.
  NX("nx-titlebar-left", nxWindow(604, "File Viewer"), [0, 0, 40, 23], "boot1", [152, 12, 40, 23]),
  NX("nx-titlebar-right", nxWindow(604, "File Viewer"), [578, 0, 26, 23], "boot1", [730, 12, 26, 23]),
  // Workspace Manager Preferences (frame prefs-dock): the panel's close button, the File Viewer
  // behind it now the main window, the pop-up list, the two dimmed buttons (Set is the Return
  // button), the switches of the Dock list. Labels are masked (Helvetica, D3).
  // The File Viewer's resize bar and its two ends (frame boot1, rows 471-479).
  NX("nx-resizebar-left", nxWindow(604, "File Viewer", '<button class="shade" aria-label="Miniaturize"></button><button class="resize" aria-label="Resize"></button>'), [0, 63, 40, 9], "boot1", [152, 471, 40, 9]),
  NX("nx-resizebar-right", nxWindow(604, "File Viewer", '<button class="shade" aria-label="Miniaturize"></button><button class="resize" aria-label="Resize"></button>'), [564, 63, 40, 9], "boot1", [716, 471, 40, 9]),
  // clio.js's scroller on the left, against the File Viewer's browser column (frame browser-small:
  // the window shrunk until the list scrolls; lane x 163-180, black line 181, rows 227-325).
  { ...NX("nx-js-scroller", `<div class="clio-scroll" id="s" style="width:150px;height:99px;overflow-y:scroll;overflow-x:hidden;background:#aaa"><div style="height:108px"></div></div>`, [0, 0, 19, 99], "browser-small", [163, 227, 19, 99]), js: true },
  // The browser (frame browser): the end of the selected branch "me" in the first column, the
  // black line, and the second column's empty lane. Its box's black corner is at 162,226.
  { ...NX("nx-browser", `<div class="browser" id="s" style="width:420px;height:244px"><ul class="listbox" role="listbox" style="overflow-y:scroll">${["Infinite HD", "me", "NextAdmin", "NextApps", "NextDeveloper", "NextLibrary", "Saved HD"].map((t) => `<li role="option" class="branch"${t === "me" ? ' aria-selected="true"' : ""}>${t}</li>`).join("")}</ul><ul class="listbox" role="listbox" style="overflow-y:scroll"><li role="option" class="branch">Apps</li><li role="option" class="branch">Library</li><li role="option" class="branch">Mailboxes</li><li role="option">Welcome!</li></ul></div>`, [128, 12, 40, 15], "browser", [290, 238, 40, 15]), js: true },
  // Workspace's Log Out attention panel (frame logout-alert, 364x185 at 378,185): the empty title
  // bar's left end, the groove, and the buttons' lower right corner.
  NX("nx-alert-titlebar", `<div class="alert-box" id="s" role="alertdialog" aria-label="Log Out" style="width:364px"><span class="alert-icon note" aria-hidden="true"></span><p>Do you really want to log out?</p><div class="dialog-buttons"><button style="width:78px;min-width:0">Cancel</button><button class="default" style="width:78px;min-width:0">Log Out</button></div></div>`, [0, 0, 30, 24], "logout-alert", [378, 185, 30, 24]),
  NX("nx-alert-groove", `<div class="alert-box" id="s" role="alertdialog" aria-label="Log Out" style="width:364px"><span class="alert-icon note" aria-hidden="true"></span><p>Do you really want to log out?</p><div class="dialog-buttons"><button style="width:78px;min-width:0">Cancel</button><button class="default" style="width:78px;min-width:0">Log Out</button></div></div>`, [0, 84, 60, 6], "logout-alert", [378, 269, 60, 6]),
  NX("nx-alert-buttons", `<div class="alert-box" id="s" role="alertdialog" aria-label="Log Out" style="width:364px"><span class="alert-icon note" aria-hidden="true"></span><p>Do you really want to log out?</p><div class="dialog-buttons"><button style="width:78px;min-width:0">Cancel</button><button class="default" style="width:78px;min-width:0">Log Out</button></div></div>`, [180, 145, 184, 40], "logout-alert", [558, 330, 184, 40], { mask: [[20, 9, 60, 18], [100, 9, 50, 18]] }),
  // Workspace's windows behind Edit (frame edit-launch): inactive title bars, with and without
  // the close button.
  NX("nx-titlebar-inactive", nxWindow(604, "File Viewer").replace('class="window"', 'class="window inactive"'), [579, 0, 25, 23], "edit-launch", [731, 12, 25, 23]),
  NX("nx-close-inactive", nxWindow(395, "Prefs", '<button class="close" aria-label="Close"></button>').replace('class="window"', 'class="window inactive"'), [367, 0, 28, 23], "edit-launch", [985, 112, 28, 23]),
  // Edit's Open panel (frame open-panel): the Name field's two ends (241x21 at 459,378).
  // Preferences, System Beep: the list's sunken edge and its rows; the scroller at its left and the names masked.
  { ...NX("nx-listbox", `<div style="padding:12px;background:#aaaaaa"><ul class="listbox" role="listbox" id="s" style="width:108px;height:92px;overflow:hidden"><li role="option" aria-selected="true">Basso</li><li role="option">Bonk</li><li role="option">Frog</li></ul></div>`, [0, 0, 108, 92], "prefs5", [500, 636, 108, 92]), mask: [[2, 2, 88, 89]] },
  NX("nx-field-left", `<div style="padding:12px;background:#aaa"><input type="text" id="s" style="width:241px"></div>`, [0, 0, 10, 21], "open-panel", [459, 378, 10, 21]),
  NX("nx-field-right", `<div style="padding:12px;background:#aaa"><input type="text" id="s" style="width:241px"></div>`, [231, 0, 10, 21], "open-panel", [690, 378, 10, 21]),
  // Preferences, Mouse (frame prefsapp-moved): the Menu Button radios (Enabled on, Disabled
  // off), the pushed-in Right button, the Menu Button box's lower right corner.
  NX("nx-radio-on", `<div style="padding:12px;background:#aaa"><input type="radio" id="s" checked></div>`, [0, 0, 15, 15], "prefsapp-moved", [476, 667, 15, 15]),
  NX("nx-radio-off", `<div style="padding:12px;background:#aaa"><input type="radio" id="s"></div>`, [0, 0, 15, 15], "prefsapp-moved", [546, 667, 15, 15]),
  NX("nx-button-on", `<div style="padding:12px;background:#aaa"><button aria-pressed="true" id="s" style="width:59px;min-width:0">Right</button></div>`, [0, 0, 59, 24], "prefsapp-moved", [549, 748, 59, 24], { mask: [[14, 4, 36, 16]] }),
  NX("nx-box-corner", `<div style="padding:12px;background:#aaa"><fieldset id="s" style="width:146px;height:130px;box-sizing:border-box;padding:0"><legend>Menu Button</legend></fieldset></div>`, [137, 120, 11, 11], "prefsapp-moved", [608, 770, 11, 11]),
  // Preferences, Display (frame prefs3): the Automatic Dimming slider, 170x16 at 292,647, its
  // knob 67px along (value 67 of 148: one step a pixel in every engine).
  NX("nx-slider", `<div style="padding:12px;background:#aaa"><input type="range" id="s" min="0" max="148" step="1" value="67" style="width:170px"></div>`, [0, 0, 170, 16], "prefs3", [292, 647, 170, 16]),
  // Workspace's Info submenu torn off (frame ns30b/tornoff, 107 wide at 393,549): its top
  // left, and the title bar's close button.
  ...["left", "right"].map((end) => NX(`nx-tornoff-${end}`, `<ul class="menu torn-off" role="menu" aria-label="Info" id="s" style="width:107px">${["Info Panel...", "Legal...", "Preferences..."].map((t) => `<li role="none"><button role="menuitem">${t}</button></li>`).join("")}<li role="none"><button role="menuitem">Help... <kbd>?</kbd></button></li></ul>`, end === "left" ? [0, -1, 11, 26] : [81, -1, 26, 24], "../ns30b/tornoff", end === "left" ? [393, 549, 11, 26] : [474, 549, 26, 24], end === "left" ? { mask: [[5, 3, 30, 16]] } : {})),
  // Workspace's Info panel (frame ns30b/infopanel, 380x264 at 304,224): a panel is a window
  // with a close button and no resize bar; its details sit in a box without a title.
  NX("nx-panel-top", `<div class="window" id="s" style="width:380px"><div class="title-bar"><h2 class="title">Info</h2><button class="close" aria-label="Close"></button></div><div class="window-pane" style="height:240px"></div></div>`, [0, 0, 10, 24], "../ns30b/infopanel", [304, 224, 10, 24]),
  NX("nx-panel-foot", `<div class="window" id="s" style="width:380px"><div class="title-bar"><h2 class="title">Info</h2><button class="close" aria-label="Close"></button></div><div class="window-pane" style="height:240px"></div></div>`, [0, 254, 12, 10], "../ns30b/infopanel", [304, 478, 12, 10]),
  NX("nx-box-plain", `<div style="padding:12px;background:#aaa"><fieldset id="s" style="width:361px;height:58px;box-sizing:border-box;padding:0"></fieldset></div>`, [0, 0, 8, 8], "../ns30b/infopanel", [314, 401, 8, 8]),
  NX("nx-close-held", `<div class="window" id="s" style="width:380px"><div class="title-bar"><h2 class="title">Info</h2><button class="close active" aria-label="Close"></button></div><div class="window-pane" style="height:40px"></div></div>`, [361, 4, 15, 15], "../ns30b/close-held", [665, 228, 15, 15], { mask: [[7, 7, 8, 8]] }),   // the pointer
  NX("nx-close-edited", `<div class="window edited" id="s" style="width:380px"><div class="title-bar"><h2 class="title">UNTITLED.rtf</h2><button class="close" aria-label="Close"></button></div><div class="window-pane" style="height:40px"></div></div>`, [361, 4, 15, 15], "../ns30b/edited", [658, 31, 15, 15]),
  // The File Viewer's horizontal scroller with arrows (frame ns30b/hb4: the browser walked five
  // columns deep): both arrows at its left, in 17px cells, the lane after a 1px gap.
  { ...NX("nx-js-hscroller", `<div class="clio-scroll" id="s" style="width:300px;height:80px;overflow-x:scroll;overflow-y:hidden;background:#aaa"><div style="width:900px;height:20px"></div></div>`, [0, 61, 60, 19], "../ns30b/hb4", [163, 199, 60, 19]), js: true,
    act: async (page) => { await page.evaluate(() => { document.querySelector("#s")!.scrollLeft = 1e6; }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); } },   // the box at the far end, the lane clear
  { ...NX("nx-js-arrow-held", `<div class="clio-scroll" id="s" style="width:300px;height:80px;overflow-x:scroll;overflow-y:hidden;background:#aaa"><div style="width:900px;height:20px"></div></div>`, [18, 63, 16, 16], "../ns30b/arrow-held", [181, 201, 16, 16]), js: true, mask: [[12, 12, 4, 4]],   // the pointer
    act: async (page, b) => { await page.mouse.move(b.x + 26, b.y + 71); await page.mouse.down(); await page.waitForTimeout(60); } },
  // Log Out's Cancel held, the pointer moved off before release (frame ns30b/button-held, 78x24 at 569,337).
  NX("nx-button-held", `<div style="padding:12px;background:#aaa"><button class="active" id="s" style="width:78px;min-width:0">Cancel</button></div>`, [0, 0, 78, 24], "../ns30b/button-held", [569, 337, 78, 24], { mask: [[18, 4, 44, 16], [70, 4, 8, 17]] }),   // the label; the pointer
  NX("nx-close", nxWindow(395, "Prefs", '<button class="close" aria-label="Close"></button>'), [368, 0, 27, 23], "prefs-dock", [986, 112, 27, 23]),
  NX("nx-titlebar-main", nxWindow(604, "File Viewer").replace('class="window"', 'class="window main"'), [588, 0, 16, 23], "prefs-dock", [740, 12, 16, 23]),
  NX("nx-popup", `<div style="padding:12px;background:#aaa"><select id="s" style="width:130px"><option>Dock</option></select></div>`, [0, 0, 130, 20], "prefs-dock", [754, 139, 130, 20], { mask: [[5, 3, 45, 14]] }),
  NX("nx-button-disabled", `<div style="padding:12px;background:#aaa"><button id="s" disabled style="width:63px;min-width:0">Revert</button></div>`, [0, 0, 63, 24], "prefs-dock", [907, 303, 63, 24], { mask: [[10, 4, 40, 15]] }),
  NX("nx-default-disabled", `<div style="padding:12px;background:#aaa"><button class="default" id="s" disabled style="width:63px;min-width:0">Set</button></div>`, [0, 0, 63, 24], "prefs-dock", [907, 336, 63, 24], { mask: [[10, 4, 30, 15]] }),
  NX("nx-switch-on", `<div style="padding:12px;background:#aaa"><input type="checkbox" id="s" checked></div>`, [0, 0, 15, 15], "prefs-dock", [650, 194, 15, 15]),
  NX("nx-switch-off", `<div style="padding:12px;background:#aaa"><input type="checkbox" id="s"></div>`, [0, 0, 15, 15], "prefs-dock", [650, 224, 15, 15]),
  // The Info submenu open from the main menu (frame info-open): where it hangs, and the
  // highlighted cell.
  NX("nx-submenu-join", nxMenu.replace('<li role="none"><button role="menuitem" aria-haspopup="true">Info</button></li>', '<li role="none" class="open"><button role="menuitem" aria-haspopup="true" aria-expanded="true">Info</button><ul class="menu" role="menu" aria-label="Info"><li role="none"><button role="menuitem">Info Panel...</button></li><li role="none"><button role="menuitem">Legal...</button></li></ul></li>'), [86, 0, 13, 62], "info-open", [86, 0, 13, 62]),
  // The View submenu (frame view-open): opened from the fifth cell, it still hangs level with
  // the main menu's top. The pointer over the View cell is masked.
  NX("nx-submenu-top", `<ul class="menu-bar" role="menubar" aria-label="Workspace" id="s" style="width:93px">${["Info", "File", "Edit", "Disk"].map((t) => `<li role="none"><button role="menuitem" aria-haspopup="true">${t}</button></li>`).join("")}<li role="none" class="open"><button role="menuitem" aria-haspopup="true" aria-expanded="true">View</button><ul class="menu" role="menu" aria-label="View"><li role="none"><button role="menuitem">Browser</button></li><li role="none"><button role="menuitem" aria-disabled="true">Icon</button></li><li role="none"><button role="menuitem">Listing</button></li><li role="none"><button role="menuitem" aria-disabled="true">Sort Icons</button></li><li role="none"><button role="menuitem" aria-disabled="true">Clean Up Icons</button></li><li role="none"><button role="menuitem">New Viewer</button></li><li role="none"><button role="menuitem">Update Viewers</button></li></ul></li>${["Tools", "Windows", "Services"].map((t) => `<li role="none"><button role="menuitem" aria-haspopup="true">${t}</button></li>`).join("")}<li role="none"><button role="menuitem">Hide <kbd>h</kbd></button></li></ul>`, [86, 0, 13, 162], "view-open", [86, 0, 13, 162], { mask: [[0, 105, 13, 16]] }),
  NX("nx-menu-cell-lit", nxMenu.replace('<li role="none"><button role="menuitem" aria-haspopup="true">Info</button></li>', '<li role="none" class="open"><button role="menuitem" aria-haspopup="true" aria-expanded="true">Info</button></li>'), [0, 22, 93, 20], "info-open", [0, 22, 93, 20], { mask: [[4, 3, 30, 14], [40, 9, 12, 11]] }),
  AX("nx-ais6-titlebar", nxWindow(476, ""), [30, 1, 200, 22], "active-titlebar", [0, 0, 200, 22]),
  AX("nx-ais6-default-ok", `<div style="padding:12px;background:#aaa"><button class="default" id="s" style="width:82px">OK</button></div>`, [0, 0, 82, 24], "default-ok", [0, 0, 82, 24], { mask: [[20, 4, 50, 16]] }),
  AX("nx-ais6-scroll-thumb", `<div class="clio-scroll" id="s" style="width:120px;height:120px;overflow-y:scroll;overflow-x:hidden;background:#fff"><div style="height:300px"></div></div>`, [102, 0, 18, 32], "scroll-thumb", [0, 0, 18, 32]),
  AX("nx-ais6-popup-end", `<div style="padding:12px;background:#aaa"><select id="s" style="width:228px"><option>Helvetica</option></select></div>`, [214, 0, 14, 19], "popup-normal", [214, 0, 14, 19]),
  AX("nx-ais6-checkbox", `<div style="padding:12px;background:#aaa"><input type="checkbox" id="s" checked></div>`, [0, 0, 12, 12], "checkbox-checked", [0, 0, 12, 12]),
);

const css = pathToFileURL(join(root, "dist/clio.css")).href;
const nxcss = pathToFileURL(join(root, "dist/clio.nextstep.css")).href;
const js = pathToFileURL(join(root, "dist/clio.js")).href;
const out = join(root, ".fidelity"), out0 = out;
mkdirSync(out, { recursive: true });
// CLIO_ENGINE=webkit|firefox renders in that engine (default chromium). Other engines
// write results-<engine>[-<n>x].json and leave FIDELITY.md, which is the Chromium table.
type Engine = "chromium" | "webkit" | "firefox";
const ENGINE = (process.env.CLIO_ENGINE || "chromium") as Engine;
if (!["chromium", "webkit", "firefox"].includes(ENGINE)) { console.error(`CLIO_ENGINE must be chromium, webkit or firefox, not ${ENGINE}`); process.exit(2); }
// GPU rasterisation is off: with it Chrome draws some black borders as rgb(1,1,1), on some loads only.
const browser = await playwright[ENGINE].launch(ENGINE === "chromium" ? { ignoreDefaultArgs: ["--hide-scrollbars"], args: ["--disable-gpu-rasterization"] } : {});
const tag = (ENGINE === "chromium" ? "" : "-" + ENGINE);
// FIDELITY_DPR=2 (or 3) renders at that device pixel ratio and compares against the
// reference scaled up by nearest neighbour: every Mac pixel must become a solid 2x2
// (3x3) block. Results go to results-<n>x.json; FIDELITY.md stays the 1x table.
const DPR = Number(process.env.FIDELITY_DPR || 1);
const page = await browser.newPage({ viewport: { width: 800, height: 400 }, deviceScaleFactor: DPR });
const results: Result[] = [];
// The three progress bars' wrappers keep the page's font: with Clio's metrics WebKit lays
// them on half pixels at 2x (s6-progress-fill 78.5%, s7-progress-fill 89.4%, s7-progress-track
// 86.4%). Firefox does not render those three at 2x either way, so nothing is lost there.
for (const id of ["s6-progress-fill", "s7-progress-fill", "s7-progress-track"]) {
  specimens.find((x) => x.id === id)!.noMetrics = true;
}
const ONLY = process.env.FIDELITY_ONLY ? new RegExp(process.env.FIDELITY_ONLY) : null;   // a quick look; writes no report
const sha = (b64: string, size: number[]): string => createHash("sha256").update(`${size.join("x")}:`).update(Buffer.from(b64, "base64")).digest("hex");
const published: Digests | null = PUBLIC ? JSON.parse(readFileSync(digestFile, "utf8")) : null;
if (PUBLIC && DPR !== 1) { console.error("fidelity:public compares at 1x only (the digests are 1x)"); process.exit(2); }
const digests: Record<string, Digest> = {};
const publicRows: { id: string; era: string; pass: boolean; why?: string }[] = [];
const skippedHere: Record<string, string> = {};
for (const s of specimens) {
  if (ONLY && !ONLY.test(s.id)) continue;
  await page.mouse.up().catch(() => {});
  const want = published?.verifiable[s.id];
  if (PUBLIC && !want) continue;
  if (!PUBLIC && s.refFile && !existsSync(s.refFile)) { console.log(`${s.id}: no reference (run npm run capture:system6)`); skippedHere[s.id] = "no reference frame on the machine that wrote the digests"; continue; }
  // Firefox has no ::-webkit-scrollbar: there the era's scroll bars are the ones clio.js
  // draws, so scroll-bar specimens load it (and say so in the table).
  // clio.js keeps the theme's 15px Drawing Board box, so the crops set for the browser's
  // 26px box do not apply; db-js-scroll-thumb compares that 15px box whole.
  // clio.js comes with every specimen that does not test the browser's own scroll bars: it
  // aligns centred labels as the Mac did (CLIO_CSS_ONLY=1 renders without it, where it is optional).
  if (!process.env.CLIO_CSS_ONLY && !/overflow|clio-scroll|listbox|textarea/.test(s.html)) s.js = true;
  if (ENGINE === "firefox" && /^db-scroll-thumb-(grip|end)$/.test(s.id)) { console.log(`${s.id}: n/a in firefox (see db-js-scroll-thumb)`); if (PUBLIC) publicRows.push({ id: s.id, era: want!.era, pass: true, why: "n/a in this engine" }); continue; }
  if (ENGINE === "firefox" && !s.js && /scroll|grow-box/.test(s.id)) s.js = s.viaJs = true;
  if (s.baseSelect && !(await page.goto("about:blank").then(() => page.evaluate(() => CSS.supports("appearance", "base-select"))))) { console.log(`${s.id}: n/a in ${ENGINE} (no base-select)`); if (PUBLIC) publicRows.push({ id: s.id, era: want!.era, pass: true, why: "n/a in this engine (no base-select)" }); else skippedHere[s.id] = "needs appearance: base-select"; continue; }
  // Firefox puts an inline control on a fractional baseline when its line box comes from the
  // page's default font (Times 16px): a check box at y 41.25 against the Mac's 40 at 2x and 3x.
  // The specimen's wrapper therefore carries Clio's metrics, as a Mac window would; specimens
  // that moved at 1x with them keep the default wrapper (s.noMetrics).
  const wrapFont = s.noMetrics || process.env.FIDELITY_NO_WRAPFONT ? "" : s.era === "nextstep" ? "font-family:Helvetica,sans-serif;font-size:12px;line-height:16px;" : `font-family:"Clio Sans '84",sans-serif;font-size:12px;line-height:16px;`;
  const html = `<!doctype html><html data-era="${s.era || "platinum"}"><head><meta charset="utf-8"><link rel="stylesheet" href="${s.era === "nextstep" ? nxcss : css}"><style>body{margin:0;padding:24px;background:#4a71ab;${wrapFont}${process.env.FIDELITY_CSS || ""}</style></head><body>${s.html}${s.js ? `<script src="${js}"></script>` : ""}</body></html>`;
  const file = join(out, `${s.id}${tag}.html`);
  writeFileSync(file, html);
  await page.goto(pathToFileURL(file).href);
  // Lay out first so the faces the specimen uses start loading, then wait for them and
  // for two frames: fonts.ready alone could resolve before the first face was asked for.
  await page.evaluate(async () => { void document.body.offsetHeight; await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
  if (s.js) await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const box = await page.locator("#s").boundingBox();
  if (!box) throw new Error(`${s.id}: #s has no box`);
  // act(page, box): a held state the frame shows (the button stays down for the shot).
  if (s.act) { await s.act(page, box); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); }
  const [x, y, w, h] = s.crop;
  // Engines snap a box at a fractional position to the pixel grid in their own way, and
  // a fractional clip is rounded differently again: crop at the pixel the box snapped to.
  const shot = await page.screenshot({ clip: { x: Math.round(box.x) + x, y: Math.round(box.y) + y, width: w, height: h } });
  // Public mode has no reference: the shot stands in for it, so the same code reads the
  // pixels the digest is taken of (the reference side is then the shot itself, uncropped).
  const ref = PUBLIC ? shot : readFileSync(s.refFile || join(tiles, `${s.id}-reference.png`));
  const metrics: Metrics = await page.evaluate(async ([a, b, name, refCrop, mono, mask, dpr, ink]: [string, string, string, number[] | null, boolean, number[][], number, number[][]]) => {
    const load = (b64: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = "data:image/png;base64," + b64; });
    let [ia, ib] = await Promise.all([load(a), load(b)]);
    if (refCrop) {
      const c = document.createElement("canvas"); c.width = refCrop[2]; c.height = refCrop[3];
      c.getContext("2d")!.drawImage(ib, refCrop[0], refCrop[1], refCrop[2], refCrop[3], 0, 0, refCrop[2], refCrop[3]);
      ib = await load(c.toDataURL("image/png").split(",")[1]);
    }
    if (dpr !== 1) {
      const c = document.createElement("canvas"); c.width = ib.width * dpr; c.height = ib.height * dpr;
      const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(ib, 0, 0, c.width, c.height);
      ib = await load(c.toDataURL("image/png").split(",")[1]);
    }
    const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
    const px = (img: HTMLImageElement): Uint8ClampedArray => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const A = px(ia), B = px(ib);
    if (mono) for (const P of [A, B]) for (let i = 0; i < P.length; i += 4) { const v = (P[i] + P[i + 1] + P[i + 2]) / 3 < 128 ? 0 : 255; P[i] = P[i + 1] = P[i + 2] = v; }
    // Masked pixels (the mouse pointer in a held-state frame, say) are not part of the
    // interface: they are left out of every count.
    // Ink boxes: for each, the rows holding ink (pixels more than 64 from the box's commonest
    // colour, masked pixels left out), in the reference and in clio.css. They must be the same rows.
    const hidden = (x: number, y: number) => mask.some(([mx, my, mw, mh]) => x >= mx && x < mx + mw && y >= my && y < my + mh);
    const inkRows = (P: Uint8ClampedArray, [bx, by, bw, bh]: number[]) => {
      const n = new Map<number, number>(); const at = (x: number, y: number) => (y * w + x) * 4;
      for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) { if (hidden(x, y)) continue; const i = at(x, y), k = P[i] << 16 | P[i + 1] << 8 | P[i + 2]; n.set(k, (n.get(k) || 0) + 1); }
      const bg = [...n].sort((p, q) => q[1] - p[1])[0][0], br = bg >> 16, bgc = bg >> 8 & 255, bb = bg & 255;
      const rows: number[] = [];
      for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) { if (hidden(x, y)) continue; const i = at(x, y); if (Math.max(Math.abs(P[i] - br), Math.abs(P[i + 1] - bgc), Math.abs(P[i + 2] - bb)) > 64) { rows.push(y - by); break; } }
      return rows;
    };
    const inkResult = ink.map((box) => { const r = inkRows(B, box), c = inkRows(A, box); return { ref: r.join(","), clio: c.join(","), match: r.join() === c.join() }; });
    mask = mask.concat(ink);
    const masked = (i: number) => { const p = i / 4, x = p % w, y = Math.floor(p / w); return mask.some(([mx, my, mw, mh]) => x >= mx && x < mx + mw && y >= my && y < my + mh); };
    // The bytes a public digest is taken of: RGB of every pixel not masked, after thresholding.
    const kept = (P: Uint8ClampedArray): string => { const o: number[] = []; for (let i = 0; i < P.length; i += 4) if (!masked(i)) o.push(P[i], P[i + 1], P[i + 2]); let t = ""; for (let i = 0; i < o.length; i += 8192) t += String.fromCharCode(...o.slice(i, i + 8192)); return btoa(t); };
    const refBytes = kept(B), clioBytes = kept(A);
    let exact = 0, same = 0, off = 0, sum = 0, n = 0;
    const misses: number[][] = [];
    const diff = document.createElement("canvas"); diff.width = w * 3; diff.height = h; const g = diff.getContext("2d")!;
    const put = (P: Uint8ClampedArray, x: number) => { const d = g.createImageData(w, h); d.data.set(P); g.putImageData(d, x, 0); };
    put(B, 0); put(A, w);
    const d = g.createImageData(w, h);
    for (let i = 0; i < A.length; i += 4) {
      if (masked(i)) { d.data[i] = 128; d.data[i + 1] = 128; d.data[i + 2] = 255; d.data[i + 3] = 255; continue; }
      n++;
      const m = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
      if (m > 8 && misses.length < 400) misses.push([(i / 4) % w, Math.floor(i / 4 / w), B[i], B[i + 1], B[i + 2], A[i], A[i + 1], A[i + 2]]);
      sum += (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3;
      if (m <= 8) exact++;
      if (m === 0) same++;
      if (m > 48) off++;
      d.data[i] = 255; d.data[i + 1] = m > 48 ? 0 : m > 8 ? 200 : 255; d.data[i + 2] = m > 48 ? 0 : m > 8 ? 0 : 255; d.data[i + 3] = 255;
    }
    g.putImageData(d, w * 2, 0);
    const inkOk = inkResult.every((r) => r.match);
    if (!n) { n = 1; same = exact = inkOk ? 1 : 0; }   // all ink: the rows decide
    else if (!inkOk) same = 0;   // a geometry miss fails the specimen
    return { name, size: [w, h], refBytes, clioBytes, ...(ink.length ? { ink: inkResult } : {}), same: +(same / n).toFixed(4), differ: n - same, exact: +(exact / n).toFixed(4), structural: +(off / n).toFixed(4), meanAbs: +(sum / n).toFixed(2), misses, image: diff.toDataURL("image/png").split(",")[1] };
  }, [shot.toString("base64"), ref.toString("base64"), s.id, PUBLIC ? null : s.refCrop || null, !!s.mono, (s.mask || []).map((m) => m.map((v) => v * DPR)), DPR, (s.ink || []).map((m) => m.map((v) => v * DPR))] as [string, string, string, number[] | null, boolean, number[][], number, number[][]]);
  writeFileSync(join(out, `${s.id}${tag}${DPR === 1 ? "" : "@" + DPR + "x"}-compare.png`), Buffer.from(metrics.image!, "base64"));
  delete metrics.image;
  writeFileSync(join(out, `${s.id}${tag}${DPR === 1 ? "" : "@" + DPR + "x"}-misses.json`), JSON.stringify(metrics.misses));   // [x, y, ref rgb, clio rgb]
  delete metrics.misses;
  const era0 = s.group || s.era || "platinum";
  if (PUBLIC) {
    const got = sha(metrics.clioBytes!, metrics.size);
    const inkGot = (metrics.ink || []).map((k) => k.clio);
    const why = metrics.size.join() !== want!.size.join() ? `size ${metrics.size.join("x")}, digest's ${want!.size.join("x")}`
      : got !== want!.digest ? "pixels differ from the reference digest"
      : inkGot.join("|") !== (want!.ink || []).join("|") ? `ink rows ${inkGot.join(" / ")}, reference ${(want!.ink || []).join(" / ")}` : undefined;
    publicRows.push({ id: s.id, era: era0, pass: !why, ...(why ? { why } : {}) });
    delete metrics.refBytes; delete metrics.clioBytes;
    continue;
  }
  // Only a specimen with no differing pixel gets a digest: the rounded share can read 1 with a few.
  if (DPR === 1 && ENGINE === "chromium" && metrics.differ === 0) digests[s.id] = { era: era0, size: metrics.size, mono: !!s.mono, digest: sha(metrics.refBytes!, metrics.size), ...(metrics.ink ? { ink: metrics.ink.map((k) => k.ref) } : {}) };
  else if (DPR === 1 && ENGINE === "chromium") skippedHere[s.id] = `${(metrics.same * 100).toFixed(1)}% identical in the full run: a digest can only prove 100%`;
  delete metrics.refBytes; delete metrics.clioBytes;
  results.push({ ...metrics, era: era0, ...(s.viaJs ? { viaJs: true } : {}) });
}
await browser.close();
if (PUBLIC) {
  const fail = publicRows.filter((r) => !r.pass);
  writeFileSync(join(out, `public-results${tag}.json`), JSON.stringify(publicRows, null, 2));
  for (const r of fail) console.log(`FAIL ${r.id}: ${r.why}`);
  const na = publicRows.filter((r) => r.why && r.pass).length;
  const missing = Object.keys(published!.verifiable).filter((id) => !publicRows.some((r) => r.id === id) && (!ONLY || ONLY.test(id)));
  for (const id of missing) console.log(`FAIL ${id}: in the digests but no longer a specimen`);
  console.log(`fidelity:public (${ENGINE} ${browser.version()}, 1x): ${publicRows.length - fail.length - na} of ${publicRows.length - na} publicly checkable specimens identical to their reference digests${na ? `; ${na} n/a in this engine` : ""}; ${Object.keys(published!.notVerifiable).length} not publicly checkable (test/fidelity-digests.json)`);
  process.exit(fail.length || missing.length ? 1 : 0);
}
if (!ONLY && DPR === 1 && ENGINE === "chromium") {
  const notVerifiable: Record<string, string> = { ...skippedHere };
  for (const s of specimens) if (!digests[s.id] && !notVerifiable[s.id]) notVerifiable[s.id] = "not run";
  writeFileSync(digestFile, JSON.stringify({ note: "SHA-256 of each reference crop's RGB bytes (thresholded to 1-bit for mono specimens; masked and ink-box pixels left out), prefixed with its size. The reference images stay private; npm run fidelity:public compares clio.css's render with these digests.", generated: new Date().toISOString().slice(0, 10), verifiable: digests, notVerifiable } satisfies Digests, null, 2) + "\n");
  console.log(`test/fidelity-digests.json: ${Object.keys(digests).length} publicly checkable, ${Object.keys(notVerifiable).length} not`);
}
console.log("specimen              size      same    exact   off>48  meanAbs   (reference | clio.css | diff in .fidelity/)");
for (const r of results) if (r.ink) console.log(`${r.name}: ink rows ${r.ink.map((k) => k.match ? "same" : `ref ${k.ref} / clio ${k.clio}`).join("; ")}`);
for (const r of results) console.log(`${r.name.padEnd(21)} ${r.size.join("x").padEnd(9)} ${String(r.same).padEnd(7)} ${String(r.exact).padEnd(7)} ${String(r.structural).padEnd(7)} ${r.meanAbs}${r.viaJs ? "  (clio.js bars)" : ""}`);
if (ONLY) process.exit(0);
writeFileSync(join(out, DPR === 1 ? `results${tag}.json` : `results${tag}-${DPR}x.json`), JSON.stringify(results, null, 2));
if (DPR !== 1 || ENGINE !== "chromium") { console.log(`${results.filter((r) => r.same === 1).length} of ${results.length} identical at ${DPR}x in ${ENGINE} ${browser.version()}`); process.exit(0); }
const date = new Date().toISOString().slice(0, 10);
// The other engines' last runs, if any, summarised for FIDELITY.md.
function others(): string {
  const out: string[] = [];
  const ran = (f: string): string => statSync(f).mtime.toISOString().slice(0, 10);
  for (const e of ["webkit", "firefox"]) {
    const f = join(out0, `results-${e}.json`);
    if (!existsSync(f)) { out.push(`- ${e}: not run`); continue; }
    const r: Result[] = JSON.parse(readFileSync(f, "utf8"));
    const off = r.filter((x) => x.same !== 1);
    out.push(`- ${e === "webkit" ? "WebKit" : "Firefox"} (run ${ran(f)}): ${r.length - off.length} of ${r.length} identical` + (off.length ? `; not identical: ${off.map((x) => `${x.name} (${(x.same * 100).toFixed(1)}%)`).join(", ")}` : ""));
  }
  // The 2x/3x runs write results<engine>-<n>x.json; summarise the last ones beside the 1x table.
  for (const d of [2, 3]) {
    const line: string[] = [];
    for (const [tag2, label] of [["", "Chromium"], ["-webkit", "WebKit"], ["-firefox", "Firefox"]]) {
      const f = join(out0, `results${tag2}-${d}x.json`);
      if (!existsSync(f)) continue;
      const r: Result[] = JSON.parse(readFileSync(f, "utf8"));
      line.push(`${label} ${r.filter((x) => x.same === 1).length}/${r.length} (run ${ran(f)})`);
    }
    if (line.length) out.push(`- ${d}x: ${line.join(", ")}`);
  }
  return `Each line is that engine's last run, dated; a run older than the tables above covers
fewer specimens.

` + out.join("\n") + `

Firefox's wrapper carries Clio's metrics (a Mac window's line box) instead of the page's
default Times, so its inline controls no longer land on quarter-pixel baselines: 142 and 130 at
2x and 3x, against 111 and 105 with the default wrapper (the three progress bars keep the old
wrapper: with the metrics WebKit lays them on half pixels at 2x).

Few differences are left. The Drawing Board pop-up menu (below) is text antialiased over the paper.
The Open and Save dialogs differ in button labels that start on half a pixel, which clio.js moves and
these specimens do without. Firefox draws a list view's header text 1px lower.
WebKit's dimmed System 7 pop-up menu has no shadow: the shadow lies outside the border box, and
WebKit does not honour \`mask-clip: no-clip\`, so the 50% gray mask cuts it off. A centred label
whose text starts on a half pixel (each engine rounds it its own way) is moved onto a whole pixel by
clio.js; the specimens load it.`;
}
const row = (r: Result): string => "| " + r.name + " | " + r.size.join("×") + " | " + (r.same * 100).toFixed(1) + "% | " + (r.exact * 100).toFixed(1) + "% | " + (r.structural * 100).toFixed(1) + "% | " + r.meanAbs + " |";
const table = (era: string): string => {
  const rows = results.filter((r) => r.era === era);
  if (!rows.length) return "Not compared in this run: the reference frames were not found on the machine that ran it.";
  return "| Specimen | Size | same | exact | off | mean |\n| --- | --- | ---: | ---: | ---: | ---: |\n" + rows.map(row).join("\n");
};
writeFileSync(join(root, "FIDELITY.md"), `# Pixel check

Generated by \`npm run fidelity\` on ${date}. clio.css specimens are rendered at 1x in Chromium
and compared pixel by pixel with real screens of each era. The real screens are Apple's pixels:
they are evidence only and are not part of this repository.

- **same**: share of pixels identical to the reference.
- **exact**: share of pixels within 8/255 of the reference on every channel.
- **off**: share of pixels more than 48/255 away (a different shape, not a shade).
- **mean**: mean absolute difference per channel, 0–255.

## System 6

Reference: System 6.0.8 running in Infinite Mac, the emulator's 512×342 canvas read 1:1
(\`npm run capture:system6\`). Both sides are thresholded to 1-bit before comparing, because
Infinite Mac tints black and white as #222222 and #eeeeee.

${table("system6")}

## System 7

Reference: System 7.5.3 running in Infinite Mac, the 800×600 colour canvas read 1:1
(\`npm run capture:system7\`), compared in colour.

${table("system7")}

## Mac OS 8.5 Drawing Board

Reference: Mac OS 8.5 with the 8.5b6 Drawing Board theme installed, running in Infinite Mac,
the 800×600 colour canvas read 1:1 (\`npm run capture:drawingboard\`), compared in colour.

${table("drawingboard")}

## Mac OS 9 Platinum, re-measured

Reference: Mac OS 9.0 running in Infinite Mac, the 800×600 colour canvas read 1:1
(\`npm run capture:platinum\`): General Controls and the Control Strip.

${table("platinum9")}

## Mac OS 9 Platinum

Reference: GUIdebook Mac OS 9.0 captures, cropped by AI System 6 (\`AIS6_DIR\`).

${table("platinum")}

## NeXTSTEP

Reference: NeXTStep 3.0 running in Infinite Mac (the Previous emulator), the 1120×832 canvas
read 1:1 (frames in \`.fidelity/ns30\`). Infinite Mac has no NeXTSTEP 3.3; 3.0 is the nearest
real 3.x system it runs, and it stands in as the
source for 3.3's look (D15). Helvetica text is masked: Display PostScript set it 1-bit, and the
browser's Helvetica cannot match it (D3); its rows are checked by eye.

${table("nextstep")}

Reference: AI System 6's own Theme Lab tiles for its NeXTSTEP appearance. AI System 6 authored
them (it had no native frame), so they check agreement with the values ported from it, not
fidelity; where they and the NeXTStep 3.0 frames disagree, the frames win.

${table("nextstep-ais6")}

## Chinese, Japanese and Korean

Reference: KanjiTalk 7.5.3, and Mac OS 9.0 with the Chinese Language Kits from its install CD,
running in Infinite Mac (\`tooling/emulator/measure-cjk.sh\`). The stand-in font's glyphs are
not Osaka's or Taipei's, so each run of CJK text is an ink box: left out of the pixel count and
checked for the rows that carry ink (row height, baseline, the ink's band), which must be the
same; a different row fails the specimen. In p9-zh-popup-open the rest is the pop-up itself:
the pointer, and the lit top line of a highlighted first item that clio.css's pop-ups do not
draw yet, are masked; Roman's antialiasing on the highlight is within 2/255.

${table("cjk")}

## WebKit and Firefox

\`CLIO_ENGINE=webkit|firefox npm run fidelity\` renders the same specimens in Playwright's WebKit
and Firefox (results in \`.fidelity/results-<engine>.json\`). Firefox has no \`::-webkit-scrollbar\`:
its scroll-bar specimens load clio.js, whose element bars take the same rules.

${others()}

## What the remaining difference is

- System 6: text is drawn in Clio Sans '84, Chicago 12 rebuilt from the emulator, so labels
  match too. The mouse pointer in the pressed and hovered button references is masked.
- Drawing Board's open pop-up menu (db-js-popup-open, db-popup-open): its text is antialiased over
  the paper's texture, so no palette can give every edge level; they land within a step.
- Drawing Board: control parts, frames and papers are the theme's own pixmaps and patterns
  (\`dist/art/drawingboard/\`, THIRD-PARTY.md). The mouse pointer in the menu-underline
  reference is masked.
- Platinum: chrome text is drawn in Clio Sans '97, Charcoal 12 rebuilt from Mac OS 9.0 (or
  Charcoal itself where it is installed). GUIdebook's Mac took its captures with font smoothing
  on, so the title and label text in those specimens is masked and checked instead against
  Infinite Mac (p9-titlebar-*).
`);
