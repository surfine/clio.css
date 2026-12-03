// Standard File's Open and Save dialogs (System 6 and 7): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const side = (extra: string, action: string) => `<div class="sf-side">
    <span class="sf-disk">Macintosh HD</span>
    <button disabled>Eject</button>
    <button>Desktop</button>${extra}
    <hr class="separator">
    <button>Cancel</button>
    <button class="default">${action}</button>
  </div>`;

const S6 = "clio.css capture, System 6.0.8 in Infinite Mac (tooling/capture-system6.ts)";
const S7 = "clio.css capture, System 7.5.3 in Infinite Mac (tooling/capture-system7.ts)";

const component: Component = {
  id: "standard-file",
  name: "Standard File dialog",
  summary: "Standard File's Open and Save dialogs (System 6 and 7): a folder pop-up over a file list, the disk's name, Eject, Desktop (Drive in System 6), Cancel and Open or Save; Save adds a prompt and a name field.",
  selectors: [".standard-file", ".sf-browse", ".sf-side", ".sf-disk", ".sf-folder", ".sf-document", ".sf-new-folder", ".sf-option"],
  tokens: ["--clio-art-frame-s6-button-18"],
  accessibility: "Use a native <dialog class=\"modal-dialog standard-file\"> opened with showModal() and an aria-label (Standard File's dialogs have no title). Label the folder pop-up and the file list; mark files the dialog cannot open with aria-disabled=\"true\" and the chosen one with aria-selected=\"true\". Put Cancel before the default button in the markup: System 6 shows the default button first, System 7 shows Cancel first.",
  html: `<div class="modal-dialog standard-file" role="dialog" aria-label="Open">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Macintosh HD</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" class="sf-folder" aria-selected="true">Documents</li>
      <li role="option" class="sf-folder">System Folder</li>
      <li role="option" class="sf-document">Read Me</li>
      <li role="option" class="sf-document">Shopping List</li>
    </ul>
  </div>
  ${side("", "Open")}
</div>`,
  variants: [
    {
      name: "Save",
      note: "A prompt and a name field under a shorter list. New (a new folder, System 7.5) and the option under the field are optional.",
      html: `<div class="modal-dialog standard-file" role="dialog" aria-label="Save">
  <div class="sf-browse">
    <select aria-label="Folder"><option>Documents</option></select>
    <ul class="listbox clio-scroll" role="listbox" aria-label="Files">
      <li role="option" class="sf-folder">Letters</li>
      <li role="option" class="sf-document" aria-disabled="true">Read Me</li>
      <li role="option" class="sf-document" aria-disabled="true">Shopping List</li>
    </ul>
    <label for="clio-sf-name">Save this document as:</label>
    <input type="text" id="clio-sf-name" value="untitled">
    <label class="sf-option"><input type="checkbox"> Save As Stationery</label>
  </div>
  ${side(`
    <button class="sf-new-folder">New</button>`, "Save")}
</div>`,
    },
  ],
  evidence: [
    { era: "system6", claim: "Open dialog 364x216 (an 8px frame round the content): the folder pop-up centred over the list at y 17; the list 218x146 at 12,39 (its scroll bar inside), 16px rows, the folder icon at x 18 and the name at x 36; the disk icon at 236,44 and its name from x 256; 80x18 buttons from x 256 at y 68 (Eject), 93 (Drive), 138 (Open) and 163 (Cancel); a dotted rule from 252 to 338 at y 124", status: "measured", source: `${S6}, frame open-dialog (TeachText's Open)`, upstream: "positions read from the frame's pixels, content coordinates; masked compare 0 px (.notes, then the fidelity specimen)" },
    { era: "system6", claim: "The default button has no ring and stands above Cancel", status: "measured", source: `${S6}, frames open-dialog and save-dialog`, upstream: "Open at y 138 over Cancel at 163; no ring pixels round Open" },
    { era: "system6", claim: "Save dialog 320x200: the list 183x98 at 14,29; the prompt's cap top at 139; the name field 14..196 x 154..175; 70x18 buttons from x 218 at y 56 (Eject), 82 (Drive), 132 (Save) and 158 (Cancel); no rule", status: "measured", source: `${S6}, frame save-dialog (TeachText's Save As)`, upstream: "positions read from the frame's pixels, content coordinates" },
    { era: "system6", claim: "The 18px button frame: a rounded rectangle whose corners follow its height, tighter than the 20px button's", status: "measured", source: `${S6}, frame open-dialog, the Drive button (346..425 x 193..210 on screen)`, upstream: "cut by tooling/frame-art.py (s6-button-18) into --clio-art-frame-s6-button-18" },
    { era: "system7", claim: "Open dialog 360x182: the pop-up at y 6 with the folder's icon; the list 218x128 at 12,29, 18px rows; the disk icon at 235,13 and its name condensed (letter-spacing -1px); 80x20 buttons from x 252 at y 32 (Eject), 60 (Desktop), 104 (Cancel) and 135 (Open, ringed); a rule of alternating #777777 and #888888 from 251 to 332 at y 91", status: "measured", source: `${S7}, frame sf-open (Stickies' Import Text)`, upstream: "positions and colours read from the frame's pixels, content coordinates" },
    { era: "system7", claim: "Save dialog 360x227: the list 92 tall; the prompt's cap top at 139; the name field 12..229 x 154..175; Save As Stationery's box at 17,191; New with a folder at y 88; Cancel at 130 and Save at 161; the rule from 250 to 333 at y 119", status: "measured", source: `${S7}, frame sf-save (Stickies' Export Text)`, upstream: "positions read from the frame's pixels, content coordinates" },
    { era: "both", claim: "The folder, document and disk icons", status: "adapted", source: "clio.css", upstream: "drawn here at the measured sizes and places (12x9, 9x12, 16x6); not Apple's icons" },
    { era: "both", claim: "The pop-up's width follows its label and is centred by the browser, where the Mac rounded down: it can sit 1px apart", status: "adapted", source: "clio.css", upstream: "the frames' pop-ups against the rendered ones" },
    { era: "both", claim: "The dialog grows when its markup holds more than the Mac's (New and the option in System 6)", status: "adapted", source: "clio.css", upstream: "min-height in place of the fixed size" },
    { era: "platinum", claim: "System 7's layout in Platinum's controls, with a plain grey rule", status: "inferred", source: "clio.css", upstream: "Mac OS 8 and 9 still drew Standard File for older programs; not captured" },
    { era: "drawingboard", claim: "The same as Platinum", status: "inferred", source: "clio.css", upstream: "not captured" },
  ],
};

export default component;
