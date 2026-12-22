// Color well (NeXTSTEP): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "color-well",
  eras: ["nextstep"],
  name: "Color well (NeXTSTEP)",
  summary: "A bevelled swatch button that shows a chosen colour in a sunken well and opens the Colors panel. NeXTSTEP only.",
  selectors: [".color-well", ".color-well[aria-pressed=true]"],
  tokens: ["--clio-button-bg", "--clio-button-shadow"],
  accessibility: "A real <button class=\"color-well\" aria-label=\"...\">; toggle aria-pressed=\"true\" while the well is active for colour picking.",
  html: `<button type="button" class="color-well" aria-label="Highlight colour" style="--clio-color: #ffffff"></button>`,
  evidence: [
    { era: "nextstep", claim: "Raised button frame with a sunken colour swatch inside (--clio-color); active well turns white", status: "inferred", source: "NeXTSTEP User Interface Guidelines, Release 3, ch. 7 (color wells)", upstream: "not captured in .fidelity/ns30" },
  ],
};

export default component;
