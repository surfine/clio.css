// Miniwindow (NeXTSTEP): markup, selectors, tokens and evidence (statuses: AGENTS.md). Edit here, then `npm run build`.
import type { Component } from "../../types.ts";

const component: Component = {
  id: "miniwindow",
  eras: ["nextstep"],
  name: "Miniwindow (NeXTSTEP)",
  summary: "A 64x64 minimized window tile on the NeXTSTEP workspace, with a black title strip and icon. NeXTSTEP only.",
  selectors: [".miniwindow", ".miniwindow > .miniwindow-title"],
  tokens: ["--clio-dock-tile", "--clio-dock-tile-bg"],
  accessibility: "Give the tile an aria-label naming the minimized document or window; make it a <button> or give it role=button if clicking restores it.",
  html: `<div class="miniwindow" aria-label="Mail.app minimized">
  <div class="miniwindow-title">Mail.app</div>
  <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="10" width="28" height="20" fill="#fff" stroke="#000"/><path d="M6 10l14 11L34 10" fill="none" stroke="#000"/></svg>
</div>`,
  evidence: [
    { era: "nextstep", claim: "64x64 #aaaaaa tile with 2px white top-left bevel, #555555 then black bottom-right bevel, and a black title strip", status: "inferred", source: "NeXTSTEP User Interface Guidelines, Release 3, ch. 4 (miniwindows)", upstream: "tile bevel matches measured 64x64 dock tiles (.fidelity/ns30/boot1)" },
  ],
};

export default component;
