// Form (NeXTSTEP): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "form",
  eras: ["nextstep"],
  name: "Form (NeXTSTEP)",
  summary: "NeXTSTEP's NSForm matrix: right-aligned bold labels paired with sunken text fields. NeXTSTEP only.",
  selectors: [".form", ".form > label"],
  tokens: ["--clio-pane-bg", "--clio-field-height"],
  accessibility: "Pair every <label for=\"...\"> with its <input id=\"...\"> inside .form.",
  html: `<div class="form" style="width: 260px">
  <label for="ns-host">Host:</label>
  <input id="ns-host" type="text" value="nextcube.local">
  <label for="ns-user">User:</label>
  <input id="ns-user" type="text" value="me">
</div>`,
  evidence: [
    { era: "nextstep", claim: "Two-column grid with right-aligned bold Helvetica labels beside sunken text fields", status: "inferred", source: "NeXTSTEP User Interface Guidelines, Release 3, ch. 7 (forms)", upstream: "not captured in .fidelity/ns30" },
  ],
};

export default component;
