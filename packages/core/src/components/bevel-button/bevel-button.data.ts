// Bevel button: markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "bevel-button",
  name: "Bevel button",
  summary: "A square bevelled button for an icon or a short label: push button, toggle (aria-pressed) or menu (class menu).",
  selectors: [".bevel", ".bevel.menu", ".bevel[aria-pressed=true]", ".bevel:active", ".bevel:disabled", ".bevel[aria-disabled=true]"],
  tokens: ["--clio-art-bevel", "--clio-art-bevel-held", "--clio-bevel-slice"],
  accessibility: "A real button: label icon-only ones; a menu bevel needs aria-haspopup and aria-expanded.",
  html: `<button type="button" class="bevel menu" style="width: 36px; height: 27px" aria-label="Shortcuts" aria-haspopup="menu">☞</button>
<button type="button" class="bevel" aria-pressed="true" style="width: 36px; height: 27px">B</button>`,
  evidence: [
    { era: "platinum", claim: "#666/#333 outline, white light, #ccc face, #999/#777 shade, 3px corners; held dark; a 5x3 menu arrow 4px from the right and 4px up", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (driven by hand, frames in .fidelity/hig/platinum9), frames nav and nav-bevel-held (Navigation Services)", upstream: "normal with its menu arrow 100% identical; the held frame's bottom row was under the opened menu and is the right edge's #444 (inferred)" },
    { era: "platinum", claim: "Dimmed: flat and square, #aaa top and left, #999 right and bottom, the #ddd face, the menu arrow #777", status: "measured", source: "clio.css capture, Mac OS 9.0 in Infinite Mac (frames in .fidelity/hig/platinum9), frame nav (the Recent button, x 377-412, y 32-58 of the window); the arrow redrawn by tooling/hig-art.py", upstream: "earlier releases drew the dimmed push button's rounded frame" },
    { era: "drawingboard", claim: "Drawn as the theme's push button (pens, corner pixels, hatch)", status: "inferred", source: "clio.css", upstream: "the Navigation Services bevel buttons were not matched pen for pen" },
    { era: "drawingboard", claim: "No pencil overruns at the corners; the menu arrow is Platinum's 5x3, black, 4px from the right and 4px up; #777 on a dimmed button", status: "measured", source: "clio.css capture, Mac OS 8.5 with Drawing Board in Infinite Mac (frames in .fidelity/hig/drawingboard), frame nav (Shortcuts and Recent)", upstream: "over the button's hatch" },
    { era: "nextstep", claim: "NeXTSTEP had none: the push button's face and edge, held and on as a push button, with Platinum's menu arrow", status: "adapted", source: "clio.css", upstream: "keeps the markup working in every era" },
    { era: "system7", claim: "Earlier eras had none; they use Platinum's", status: "adapted", source: "clio.css", upstream: "Mac OS 8 Human Interface Guidelines (1997), ch. 2 (Bevel Buttons)" },
    { era: "system6", claim: "System 6 had none; it uses Platinum's", status: "adapted", source: "clio.css", upstream: "—" },
    { era: "both", claim: "aria-disabled=\"true\" draws as disabled", status: "inferred", source: "clio.css", upstream: "the measured dimmed bevel button" },
  ],
};

export default component;
