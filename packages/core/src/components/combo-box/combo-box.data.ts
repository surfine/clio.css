// Combo box: markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "combo-box",
  name: "Combo box",
  summary: "An editable text field paired with an attached pop-up arrow button (Mac OS 8/9 Appearance Manager).",
  selectors: [".combo-box", ".combo-box > input", ".combo-box > button"],
  tokens: ["--clio-combo-arrow", "--clio-combo-arrow-size", "--clio-combo-arrow-held"],
  accessibility: "Use role=\"combobox\" or label the <input> and give the arrow <button> aria-label and aria-expanded.",
  html: `<div class="combo-box" style="width: 180px">
  <input type="text" value="Charcoal" aria-label="Font">
  <button type="button" aria-label="Choose font"></button>
</div>`,
  evidence: [
    { era: "platinum", claim: "Editable text field joined to a 20px push button carrying the pop-up menu's 7x10 arrow", status: "inferred", source: "Mac OS 8/9 Appearance Manager Human Interface Guidelines", upstream: "reuses the measured pop-up arrow (--clio-art-p-dropdown); no combo box captured" },
    { era: "drawingboard", claim: "The same, with Drawing Board's own 7x9 pop-up arrow", status: "inferred", source: "clio.css", upstream: "reuses --clio-art-db-popup-arrow; no combo box captured" },
    { era: "system7", claim: "The era's text field and a 20px push button with the pop-up menu's 11x6 triangle, white while held (System 7 had no combo box)", status: "adapted", source: "clio.css", upstream: "the triangle is System 7's measured pop-up mark; keeps the markup working in every Classic era" },
    { era: "system6", claim: "The same as System 7 (System 6 had no combo box)", status: "adapted", source: "clio.css", upstream: "keeps the markup working in every Classic era" },
    { era: "platinum", claim: "Disabled: the arrow is the pop-up menu's dimmed one", status: "inferred", source: "clio.css", upstream: "reuses the disabled pop-up menu's arrow (--clio-art-p-dropdown-off); no combo box captured" },
    { era: "drawingboard", claim: "Disabled: the arrow is the pop-up menu's dimmed one", status: "inferred", source: "clio.css", upstream: "reuses --clio-art-db-popup-arrow-off; no combo box captured" },
    { era: "system7", claim: "Disabled: the arrow is drawn through the 50% gray, as a dimmed pop-up menu is", status: "adapted", source: "clio.css", upstream: "reuses --clio-popup-disabled-mask; System 7 had no combo box" },
    { era: "system6", claim: "Disabled: the same as System 7", status: "adapted", source: "clio.css", upstream: "reuses --clio-popup-disabled-mask; System 6 had no combo box" },
    { era: "nextstep", claim: "Disabled: the arrow is in the era's dimmed ink, #555", status: "adapted", source: "clio.css", upstream: "no combo box captured" },
    { era: "both", claim: "Right to left, the arrow is on the button, at the left", status: "adapted", source: "clio.css", upstream: "no Arabic or Hebrew system was captured" },
  ],
};

export default component;
