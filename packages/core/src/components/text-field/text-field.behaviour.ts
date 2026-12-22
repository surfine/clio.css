import { TICK, layerFor, make, optedOut, place, px, reduced, scaleOf } from "../../runtime/shared.ts";

type Field = HTMLInputElement | HTMLTextAreaElement;

/* ---- Insertion point ---------------------------------------------------- */
// TextEdit's caret: a 1px line drawn in XOR (black on white, white on black)
// as tall as the line, on for GetCaretTime() ticks and off as long: 32 in
// System 6 and 7, about 48 in Mac OS 8 and 9, 42 in NeXTStep 3.0 (--clio-caret-ticks; measured). clio.js draws it in text fields inside .window; the
// browser's own caret comes back while text is selected or an input method is
// composing, and the caret stays lit under reduced motion. Its place is
// measured when the text, the selection, a scroll or the size change, never
// per frame. data-clio-caret="off" (or data-clio-js="off") keeps the browser's.
const FIELD = "input:is([type=text], [type=search], [type=password], [type=email], [type=url], [type=tel], [type=number], :not([type])), textarea";
const MIRROR = ["boxSizing", "width", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "letterSpacing", "wordSpacing", "lineHeight", "textTransform", "textIndent", "tabSize"] as const;
let caretEl: HTMLDivElement | null = null, caretField: Field | null = null, caretTimer = 0, composing = false, caretQueued = false;
const caretWanted = (f: Element | null): f is Field => f instanceof HTMLElement && f.matches(FIELD) && !!f.closest(".window") && !optedOut(f) && !f.closest('[data-clio-caret="off"]') && !(f as Field).readOnly && !(f as Field).disabled;
function caretStop() {
  clearInterval(caretTimer); caretTimer = 0;
  if (caretEl) caretEl.remove();
  if (caretField) caretField.classList.remove("clio-caret-field");
  caretEl = caretField = null;
}
function caretUpdate() {
  caretQueued = false;
  const f = document.activeElement;
  if (!caretWanted(f) || composing || f.selectionStart == null || f.selectionStart !== f.selectionEnd) return caretStop();
  // reads: the field, and a hidden copy of it holding the text before the caret
  const cs = getComputedStyle(f);
  // the copy says how wide the text before the caret is, which places it only in text that starts at the left
  if (cs.direction === "rtl" || /right|center|end|justify/.test(cs.textAlign)) return caretStop();
  const r = f.getBoundingClientRect(), k = scaleOf(f), area = f.tagName === "TEXTAREA";
  const m = document.createElement("div");
  m.className = "clio-caret-measure";
  for (const k of MIRROR) m.style[k] = cs[k];
  Object.assign(m.style, { position: "absolute", visibility: "hidden", left: "-9999px", top: "0", borderStyle: "solid", whiteSpace: area ? "pre-wrap" : "pre", overflowWrap: area ? "break-word" : "normal", height: "auto" });
  // text wraps beside the field's scroll bar
  if (area) Object.assign(m.style, { boxSizing: "border-box", width: `${r.width / k - (f.offsetWidth - f.clientWidth - px(cs.borderLeftWidth) - px(cs.borderRightWidth))}px` });
  const text = f.type === "password" ? "•".repeat(f.value.length) : f.value;
  m.textContent = text.slice(0, f.selectionStart);
  const mark = document.createElement("span"); mark.textContent = "​"; m.appendChild(mark);
  document.body.appendChild(m);
  const my = mark.offsetTop, glyph = mark.offsetHeight;
  // where the next character starts, from the field's outer edge, in the field's own pixels
  const pen = (mark.getBoundingClientRect().left - m.getBoundingClientRect().left) / scaleOf(m);
  m.remove();
  // the caret is a line tall, and TextEdit drew it in the pixel left of the character
  const h = px(cs.getPropertyValue("--clio-caret-height")) || Math.round(parseFloat(cs.lineHeight)) || glyph;
  const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
  const y = area ? my - Math.round((h - glyph) / 2) - f.scrollTop : bt + Math.floor((r.height / k - bt - bb - h) / 2);
  // TextEdit's place: the pixel before the next character, against the letter before it. A width that
  // ends inside a pixel takes the next whole one. A line's first caret stays where Find File's was
  // measured, a pixel further out in a framed field, and never outside the field.
  const start = px(cs.borderLeftWidth) + px(cs.paddingLeft) + (my < px(cs.paddingTop) + glyph ? px(cs.textIndent) : 0);
  const first = cs.getPropertyValue("--clio-caret-start").trim();   // NeXTSTEP's own place for it
  const at = pen - start < .5 ? Math.round(pen) - (first ? -px(first) : px(cs.borderLeftWidth) ? 2 : 1) : Math.ceil(pen - .05) - 1;
  const x = Math.max(0, at) - f.scrollLeft, left = r.left + x * k;
  let inside = x >= 0 && x <= r.width / k && y + h > 0 && y < r.height / k, top = r.top + y * k, bottom = top + h * k;
  // only the rows the field's scrollers show (each containing block up to the page or a fixed box)
  let position = cs.position;
  for (let p = f.parentElement; p && p !== document.body && position !== "fixed"; p = p.parentElement) {
    const ps = getComputedStyle(p);
    if (position === "absolute" && ps.position === "static") continue;
    position = ps.position;
    if (ps.overflowY === "visible") continue;
    const pr = p.getBoundingClientRect(), pk = scaleOf(p), edge = pr.top + p.clientTop * pk;
    top = Math.max(top, edge); bottom = Math.min(bottom, edge + p.clientHeight * pk);
    if (top >= bottom || left < pr.left || left >= pr.right) inside = false;
  }
  // writes
  if (!inside) { if (caretEl) caretEl.hidden = true; return; }
  if (caretField !== f) { caretStop(); caretField = f; f.classList.add("clio-caret-field"); }
  if (!caretEl) { caretEl = make("clio-caret", layerFor(f)); caretEl.setAttribute("aria-hidden", "true"); }
  caretEl.hidden = false;
  caretEl.style.height = `${Math.round((bottom - top) / place(caretEl, left, top))}px`;
  // each move shows the caret and starts the blink again (TEBlink after TEKey/TEClick)
  caretEl.classList.remove("clio-caret-off");
  clearInterval(caretTimer); caretTimer = 0;
  const ticks = px(cs.getPropertyValue("--clio-caret-ticks")) || 32;
  if (!reduced()) caretTimer = setInterval(() => caretEl && caretEl.classList.toggle("clio-caret-off"), ticks * TICK);
}
const queueCaret = () => { if (!caretQueued) { caretQueued = true; requestAnimationFrame(caretUpdate); } };

export function install(): void {
  // (Firefox fires no selectionchange for a field's own selection: a click or a key moves it too)
  for (const t of ["focusin", "selectionchange", "input", "keyup", "pointerup", "select"]) document.addEventListener(t, queueCaret);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => { if (caretField) queueCaret(); });
  document.addEventListener("focusout", () => requestAnimationFrame(() => { if (!caretWanted(document.activeElement)) caretStop(); }));
  document.addEventListener("compositionstart", () => { composing = true; caretStop(); });
  document.addEventListener("compositionend", () => { composing = false; queueCaret(); });
  addEventListener("scroll", () => { if (caretField) queueCaret(); }, { capture: true, passive: true });
  addEventListener("resize", () => { if (caretField) queueCaret(); });
}
