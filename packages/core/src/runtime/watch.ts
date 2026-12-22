/* ---- The watch: seven frames, four ticks each ----------------------------
   The System's 'acur' resource (-6078, Mac OS 9.0) lists eight CURS frames and a
   delay of 4 ticks; the fork carries seven of them (-6078..-6072, the same pixels
   as -20721..-20715). CSS cannot animate cursor:, so while an [aria-busy="true"]
   element exists clio.js rewrites its --clio-cursor-wait from the computed value
   (whose URLs are already absolute) every 4 ticks. */

import { TICK } from "./shared.ts";

export function install(): void {
  const NAME = "--clio-cursor-wait";
  const busy = () => [...document.querySelectorAll<HTMLElement>('[aria-busy="true"]')];
  const spinning = new Map<HTMLElement, string[]>();   // each busy element's frames, in its own era
  let timer = 0, at = 0;
  const frames = (el: HTMLElement) => {
    const cs = getComputedStyle(el), v = cs.getPropertyValue(NAME), first = /watch6?(?=(-[23]x)?\.png)/g;
    if (!first.test(v)) return [];
    const n = parseInt(cs.getPropertyValue("--clio-cursor-watch-count"), 10) || 7;
    return Array.from({ length: n }, (_, i) => v.replace(first, `$&-${i + 1}`));
  };
  const step = () => { at++; for (const [el, f] of spinning) if (f.length) el.style.setProperty(NAME, f[at % f.length]!); };
  new MutationObserver((records) => {
    const els = busy();
    if (els.length === spinning.size && els.every((el) => spinning.has(el)) && !records.some((r) => r.attributeName === "data-era")) return;
    clearInterval(timer);
    for (const el of spinning.keys()) el.style.removeProperty(NAME);
    spinning.clear();
    for (const el of els) spinning.set(el, frames(el));
    step();
    if (els.length) timer = setInterval(step, 4 * TICK);
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-busy", "data-era"] });
}
