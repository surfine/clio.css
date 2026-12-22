import { layerFor, make, optedOut, place } from "../../runtime/shared.ts";

/* ---- Split bar drag ----------------------------------------------------- */
// While a split bar is dragged, the split line's place is shown as a 3-row grey
// band across the split view (Inside Macintosh: Windows; HIG 1992, "Splitting a
// Window"). The application's own splitter still owns the actual split.

let band: HTMLDivElement | null = null, pointer = 0, left = 0;
const start = (e: PointerEvent) => {
  if (e.button !== 0 || !(e.target instanceof Element)) return;
  const bar = e.target.closest(".split-bar");
  if (!bar || optedOut(bar)) return;
  const view = bar.closest(".split-view") || bar.parentElement;
  if (!view) return;
  const r = view.getBoundingClientRect();
  end();
  pointer = e.pointerId;
  band = make("clio-split-outline", layerFor(bar));
  band.setAttribute("aria-hidden", "true");
  band.style.width = `${Math.round(r.width)}px`;
  place(band, r.left, e.clientY - 1);
  left = r.left;
  e.preventDefault();
};
const move = (e: PointerEvent) => { if (band && e.pointerId === pointer) place(band, left, e.clientY - 1); };
const end = () => { band?.remove(); band = null; };
const up = (e: PointerEvent) => { if (e.pointerId === pointer) end(); };

export function install(): void {
  document.addEventListener("pointerdown", start, true);
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", up, true);
}
