# Coverage against Apple's guidelines

Every interface element the classic Mac OS guidelines define, and where clio.css draws it.
Sources:

- **HIG87**: *Human Interface Guidelines: The Apple Desktop Interface* (Apple, 1987), System 6.
- **HIG92**: *Macintosh Human Interface Guidelines* (Apple, 1992), System 7.
- **IM-TE**: *Inside Macintosh: Macintosh Toolbox Essentials* (Apple, 1992): window, control,
  dialog item and menu types.
- **HIG8**: *Mac OS 8 Human Interface Guidelines* (Apple, 1997), chapter 2 "Control Guidelines",
  and the *Mac OS 8 Toolbox Reference* control and window definition IDs (Appearance Manager).
  Drawing Board is an Appearance theme: it has the same controls as Platinum, drawn with
  its own art.

Status: **yes** (in clio.css, measured from that era's screens), **inferred** (in
clio.css, drawn from documents or other parts because no captured screen shows it),
**adapted** (the era did not have it; clio.css lends it another era's, so a page
keeps working when it switches era), **—** (not in clio.css, or not in that era).
Era columns: S6 = System 6, S7 = System 7, DB = Mac OS 8.5 Drawing Board,
P = Mac OS 8/9 Platinum. 0.10.0 added every row marked new in CHANGELOG.md.

| Element | Defined in | clio.css | S6 | S7 | DB | P |
| --- | --- | --- | --- | --- | --- | --- |
| Desktop and icons | HIG87 p.40; HIG92 ch. 8 | `.desktop`, `.icon` | yes | yes | yes | yes |
| Document window: title bar, close, zoom, collapse (WindowShade) boxes, size box | HIG87 p.42-46; HIG92 ch. 5; IM-TE `documentProc`, `zoomDocProc` | `.window`, `.title-bar` | yes | yes | yes | yes |
| Window without size box / zoom only (`noGrowDocProc`, `zoomNoGrow`) | IM-TE ch. 4 | `.window` (leave the boxes out) | yes | yes | yes | yes |
| Rounded-corner window (`rDocProc`, desk accessories) | IM-TE ch. 4 | `.rounded-window`, `.rounded-title` | yes | yes | yes | yes |
| Utility (floating) window | HIG92 ch. 5; HIG8 ch. 5; `kWindowFloat*` | `.window.utility` | inferred | inferred | inferred | yes |
| Side-title utility window (`kWindowFloatSide*`) | Toolbox Ref. | `.window.utility.side` | adapted | adapted | yes | yes |
| Modal dialog (`dBoxProc`), plain box, shadowed box | HIG87 p.58; IM-TE ch. 4/6 | `.modal-dialog`, `.standard-dialog` | yes | yes | yes | yes |
| Movable modal dialog (`movableDBoxProc`) | HIG92 ch. 6; HIG8 ch. 3 | `.window.movable-modal` | inferred | inferred | yes | yes |
| Alert: note, caution, stop | HIG87 p.60; IM-TE ch. 6 | `.alert-box`, `.alert-icon.note/.caution/.stop` | yes | yes | yes | yes |
| Modeless dialog | HIG92 ch. 6; HIG8 ch. 2 | `.modeless-dialog` | yes | yes | yes | yes |
| Standard File Open and Save (`SFGetFile`, `SFPutFile`) | IM-I, The Standard File Package | `.standard-file` | yes | yes | yes | yes |
| Navigation Services Open and Save | Mac OS 8.5 Navigation Services | `.nav-dialog` | adapted | adapted | yes | yes |
| Push button, default button | HIG87 p.56; IM-TE `pushButProc` | `button`, `.default` | yes | yes | yes | yes |
| Check box (incl. mixed), radio button | HIG87 p.56; HIG8 ch. 2 | `input[type=checkbox]`, `input[type=radio]` | yes | yes | yes | yes |
| Pop-up menu button | HIG92 ch. 4; IM-TE `popupMenuProc` | `select` | yes | yes | yes | yes |
| Editable pop-up menu (combo box) | HIG8 ch. 2 | `.combo-box` | adapted | adapted | inferred | inferred |
| Scroll bar, scroll arrows, scroll box, size box | HIG87 p.49; IM-TE `scrollBarProc` | `::-webkit-scrollbar`, `.clio-scroll` | yes | yes | yes | yes |
| Text field (edit text), static text, password | HIG87 p.120; HIG8 ch. 2 | `input`, `textarea`, `label` | yes | yes | yes | yes |
| Keyboard focus ring | HIG8 ch. 3 | `:focus-visible` on fields and lists | inferred | inferred | inferred | yes |
| List box | HIG92 ch. 7; HIG8 ch. 2 | `.listbox`, `select[multiple]` | yes | yes | yes | yes |
| List view: column headers, sorted column, sort direction | HIG8 (window headers); Finder | `.list-view` | yes | yes | yes | yes |
| Disclosure (outline) triangle | HIG92 ch. 7; HIG8 ch. 2 | `.disclosure`, `details > summary` | adapted | yes | yes | yes |
| Slider and tick marks | HIG92 ch. 7; HIG8 ch. 2 | `input[type=range]`, `.ticks` | adapted | adapted | yes | yes |
| Little arrows | HIG92 ch. 7; HIG8 ch. 2 | `.little-arrows` | adapted | yes | yes | yes |
| Clock control (date, time) | HIG8 ch. 2 | a text field with `.little-arrows` | adapted | yes | yes | yes |
| Bevel button (push, toggle, menu) | HIG8 ch. 2 | `.bevel`, `.bevel.menu` | adapted | adapted | inferred | yes |
| Tab control | HIG8 ch. 2 | `[role=tablist]`, `[role=tabpanel]` | adapted | adapted | yes | yes |
| Group box (primary, secondary, titled by a check box or pop-up) | HIG8 ch. 2 | `fieldset`, `fieldset.secondary` | yes | yes | yes | yes |
| Separator line | HIG8 ch. 2 | `.separator`, `hr.separator` | inferred | yes | inferred | yes |
| Placard | HIG8 ch. 2 | `.placard` | adapted | adapted | yes | yes |
| Image well | HIG8 ch. 2 | `.image-well` | inferred | inferred | inferred | inferred |
| Window header (Finder info line) | HIG8 ch. 2 | `.details-bar` | yes | yes | yes | yes |
| Progress bar, determinate and indeterminate | HIG8 ch. 2 | `progress` | yes | yes | yes | yes |
| Chasing (asynchronous) arrows | HIG8 ch. 2 | `.chasing-arrows` | adapted | adapted | yes | yes |
| Help button | HIG8 ch. 3 | `.help-button` | adapted | adapted | yes | yes |
| Help balloon (Balloon Help) | HIG92 ch. 11 | `.balloon` | adapted | yes | yes | yes |
| Menu bar, pull-down menus, check marks, dividers, disabled items, keyboard equivalents | HIG87 p.65-72; IM-TE ch. 3 | `.menu-bar`, `.menu` | yes | yes | yes | yes |
| Hierarchical menu | HIG87 p.87; IM-TE ch. 3 | nested `.menu` | yes | yes | yes | yes |
| Pop-up menu (open) | HIG87 p.88 | `.menu` under a `select` | yes | yes | yes | yes |
| Scrolling menu (scroll arrows) | HIG92 ch. 4; IM-TE ch. 3 | `li.scroll-down`, `li.scroll-up` | inferred | yes | yes | inferred |
| Menu item icons; Help, Keyboard and Application menus | HIG92 ch. 4; IM-TE ch. 3 | `img` in items, `li.menu-extras` | yes | yes | yes | yes |
| Contextual menu | HIG8 ch. 4 | `.menu` on its own | — | — | yes | yes |
| Tear-off menu / palette | HIG87 p.90-91; HIG92 ch. 4 | `.window.utility` | inferred | inferred | inferred | yes |
| Control Strip | Mac OS 7.5-9 | `.control-strip` | — | yes | yes | yes |
| Split window: split bar, split line, panes (panels) | HIG87 p.53-57; HIG92 ch. 5 | `.split-view`, `.split-bar`, `.split-line` | inferred | inferred | inferred | yes |
| Dial (HIG92: "a slider (sometimes called a dial)") | HIG87 p.53-57; HIG92 ch. 7 | `input[type=range]` | adapted | adapted | yes | yes |
| Cursors: arrow, I-beam | HIG87 p.93 | `--clio-cursor-arrow`, `--clio-cursor-text` (on by default) | inferred | yes | inferred | yes |
| Cursor: watch | HIG87 p.93 | `aria-busy="true"` (clio.js spins it) | yes | yes | inferred | yes |
| Window dragging (grey outline), zoom rects, collapse | HIG92 ch. 5; HIG8 ch. 5 | clio.js | inferred | yes | inferred | yes |
| Chinese, Japanese, Korean text (WorldScript, Language Kits) | *Inside Macintosh: Text* (Script Manager, WorldScript) | `:lang()` font stacks (96-cjk.css), stand-in fonts | inferred | yes (ja) | inferred | yes (zh) |

The rare controls were found in software running in Infinite Mac: the Calculator's
rounded-corner window in all four eras, the Appearance SDK's sample application for the
side-title window and placards (Mac OS 8.5 and 9.0), BBEdit 5.1's split bar (Mac OS 9.0).
No System 6 or 7 application with a split bar was found, so there it is drawn from HIG92;
side-title windows and placards came with the Appearance Manager, so the earlier eras
adapt them. A dial is the guidelines' other name for a slider. The watch
cursors are redrawn from the System files' cursor resources. Evidence for every row is
in EVIDENCE.md; the pixel checks are in FIDELITY.md.

## NeXTSTEP 3.3

`data-era="nextstep"`, shipped only in `dist/clio.nextstep.css` (D14). One row per element
of NeXTSTEP's interface. Source: **NXUG3**, *NeXTSTEP User Interface
Guidelines, Release 3* (NeXT, November 1993). Status as above: **yes** (measured from NeXTStep
3.0 running in Infinite Mac, standing in for 3.3's look),
**inferred** (ported from AI System 6 or drawn from NXUG3, not measured), **adapted** (a web
change), **—** (not in clio.css).

| Element | Defined in | clio.css | NeXTSTEP |
| --- | --- | --- | --- |
| Window title bar, key window | NXUG3 p.55, 62 | `.window > .title-bar` | yes |
| Window title bar, main window (not key) | NXUG3 p.63 | `.window.main` | yes |
| Window title bar, inactive window | NXUG3 p.59-60 (not drawn there) | `.window.inactive` | yes |
| Miniaturize button | NXUG3 p.6, 55, 70 | `.shade`, `.collapse` (alias `.nextstep-miniaturize`) | yes |
| Close button (and the edited document's broken X) | NXUG3 p.55, 71 | `.close`, `.window.edited` | yes |
| Resize bar | NXUG3 p.56, 70 | a window with a `.resize` box | yes |
| Panel: Open | NXUG3 p.90, 96 | `.window` with `.browser`, a field and buttons | inferred (from primitives: its field, browser and buttons measured) |
| Panel: Save | NXUG3 p.91, 98 | `.window` with `.browser`, a field and buttons | inferred (from primitives, as the Open panel) |
| Panel: attention (alert) | NXUG3 p.4, 77, 84-87 | `.alert-box` | yes |
| Panel: Info | NXUG3 p.89, 95 | `.window` without a `.resize` box | yes |
| Main menu as a vertical panel | NXUG3 p.5, 100 | `.menu-bar` (titled by `aria-label`) | yes |
| Submenus | NXUG3 p.102-104 | `.menu` in a menu cell | yes |
| Tear-off (detached) submenu | NXUG3 p.103-104 | `.menu.torn-off` | yes |
| Key equivalents in menus ("keyboard alternatives") | NXUG3 p.5, 23, 100 | `kbd` in an item | yes |
| Push button | NXUG3 p.8, 135 | `button`, `.btn` | yes |
| Default button (the Return symbol) | NXUG3 p.139 | `.default` | yes |
| Switch (check box) | NXUG3 p.8, 154 | `input[type=checkbox]` | yes |
| Radio button | NXUG3 p.135, 155 | `input[type=radio]` | yes |
| Text field | NXUG3 p.9, 143-145 | `input`, `textarea` | yes |
| Slider | NXUG3 p.9, 145 | `input[type=range]` | yes |
| Scroller on the left, arrows together | NXUG3 p.10, 147-151 | `.clio-scroll`, `.window-pane` (left side with clio.js) | yes (clio.js, both directions; the browser's own bar adapted) |
| Browser | NXUG3 p.11, 152 | `.browser` | yes |
| Pop-up list | NXUG3 p.136, 141 | `select` | yes |
| Pull-down list | NXUG3 p.137, 141 | `.pull-down` | inferred (none found in NeXTStep 3.0's Workspace, Edit, Preferences or Print panel) |
| Workspace dock (application icons) | NXUG3 p.6, 54, 169 | `.dock` | yes (the tile face adapted) |
| Shelf (File Viewer) | not in NXUG3 (Workspace Manager) | `.shelf` | yes |
| Miniwindow | NXUG3 ch. 4 | `.miniwindow` | inferred |
| Color well | NXUG3 ch. 7 | `.color-well` | inferred |
| Form (labelled fields) | NXUG3 ch. 7 | `.form` | inferred |
| Icon view (File Viewer) | not in NXUG3 (Workspace Manager, p.161) | `.icon` | inferred (selected label measured) |
| Key-window and focus states | NXUG3 p.59-66, 79-80 | `.window` / `.window.main` / `.window.inactive`; dotted focus frame | yes (dotted keyboard focus adapted) |

Pages are the printed ones, read from the Internet Archive's OCR text of the November 1993
printing (`bitsavers_nextReleasInterfaceGuidelinesRelease3Nov93_9141848`); a few running
footers were garbled, so a page can be one off. The guidelines do not say in words which
side the vertical scroller sits on (their figures put it on the left, as NeXTStep 3.0 does),
do not draw an inactive title bar, and leave the File Viewer to the Workspace Manager's own
manual.
