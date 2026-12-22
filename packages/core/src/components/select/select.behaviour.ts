import { play } from "../../runtime/sounds.ts";
import { BLINK, EDGE, isArrow, rest, reveal, scrollMenu, sticky, unplace } from "../menu/menu.behaviour.ts";
import { TICK, layerFor, optedOut, place, px, reduced } from "../../runtime/shared.ts";

interface Popup {
  sel: HTMLSelectElement; menu: HTMLElement; mode: "press" | "sticky" | "blink"; hot: HTMLElement | null; moved: boolean; x: number; y: number;
  options: Map<HTMLElement, HTMLOptionElement>;   // the rows that can be chosen
  gone: MutationObserver;
}

/* ---- Pop-up menus (<select>) ------------------------------------------ */
// The open menu lies over the button with the current item on the button's
// row. Where the browser draws it (appearance: base-select) clio.js only
// lines it up; elsewhere it draws the era's .menu itself and tracks it like
// the menu bar's. Touch keeps the system's picker.
const POPUP = "select:not([multiple]):not([size]), select[size='1']";
let baseSelect = false;   // set by install(), once the page is known to be a browser
const drawn = (sel: Element) => baseSelect && getComputedStyle(sel).appearance === "base-select";
const blink = (li: Element, done: () => void) => {
  if (reduced()) return done();
  let n = 0;
  const step = () => { li.toggleAttribute(BLINK, n % 2 === 0); if (++n === 7) { li.removeAttribute(BLINK); return done(); } setTimeout(step, 3 * TICK); };
  step();
};
// Per era: the current item on the button's row (centred), or, Mac OS 9.0, the menu's top on
// the button's with the current item there, under its 1px line. Where that puts a row `h` tall:
const rowTop = (sel: Element, h: number) => {
  const r = sel.getBoundingClientRect(), atTop = getComputedStyle(sel).getPropertyValue("--clio-popup-menu-align").trim() === "top";
  return atTop ? Math.round(r.top) + 1 : Math.round(r.top + (r.height - h) / 2);
};
// The browser's picker opens below the button's top. Once it is there, and before it is
// painted, move it up by where the current item really is (group labels, rules, scrolling).
const alignPicker = (sel: HTMLSelectElement) => {
  if (sel.matches(":open")) return;   // a press or a key in the open list, which may have scrolled
  sel.style.setProperty("--clio-picker-shift", "0px");
  requestAnimationFrame(() => {
    const row = [...sel.selectedOptions, ...sel.options].find((o) => o.getClientRects().length)?.getBoundingClientRect();
    if (row) sel.style.setProperty("--clio-picker-shift", `${Math.round(Math.max(-sel.getBoundingClientRect().top, Math.min(0, rowTop(sel, row.height) - row.top)))}px`);
  });
};
let popup: Popup | null = null;

function openPopup(sel: HTMLSelectElement, x: number, y: number) {
  const menu = document.createElement("ul"), options: Popup["options"] = new Map();
  menu.className = "menu clio-popup-menu";
  menu.setAttribute("aria-hidden", "true");   // the select keeps the focus and speaks for itself
  let current: HTMLElement | undefined;
  for (const o of sel.querySelectorAll<HTMLElement>("option, optgroup, hr")) {
    if (o.closest("[hidden]")) continue;
    const li = document.createElement("li");
    // The menu hangs off the era's root, outside the select: carry each option's language
    // so :lang() gives a Chinese, Japanese or Korean item its font (96-cjk.css).
    const lang = o.closest<HTMLElement>("[lang]");
    if (lang) li.lang = lang.lang;
    if (o instanceof HTMLOptionElement) {
      li.textContent = o.label || o.text;
      if (!o.matches(":disabled")) options.set(li, o);
      if (o.selected) { li.classList.add("checked"); current = li; }
    } else if (o instanceof HTMLOptGroupElement) li.textContent = o.label;
    li.classList.toggle("separator", o instanceof HTMLHRElement);
    li.classList.toggle("disabled", !options.has(li));
    menu.appendChild(li);
  }
  const rows = [...menu.children] as HTMLElement[], at = current ?? rows[0];
  if (!at) return;   // nothing to choose from
  // As wide as the button less --clio-popup-menu-trim (Mac OS 9.0: the arrows stay in sight).
  const r = sel.getBoundingClientRect(), cs = getComputedStyle(sel), trim = px(cs.getPropertyValue("--clio-popup-menu-trim"));
  Object.assign(menu.style, { position: "fixed", left: "0", top: "0", minWidth: `${Math.round(r.width) - trim}px`, zIndex: "2147483000" });
  const phase = cs.getPropertyValue("--clio-db-phase").trim();   // the pens keep the button's place along them
  if (phase) menu.style.setProperty("--clio-db-phase", phase);
  layerFor(sel).appendChild(menu);
  sel.classList.add("clio-open");   // the button draws its arrows pressed while the menu is open
  play("popp", sel);
  const gone = new MutationObserver(() => { if (!sel.isConnected) closePopup(); });
  gone.observe(document, { childList: true, subtree: true });
  popup = { sel, menu, mode: "press", hot: null, moved: false, x, y, options, gone };
  // The current item over the button, but the whole menu on the screen, as the Menu Manager
  // keeps it. A menu longer than the screen scrolls, its current item still on the button
  // unless that leaves it less than half the height.
  const row = rowTop(sel, at.offsetHeight), top = row - menu.clientTop - at.offsetTop, tall = menu.offsetHeight, room = innerHeight - EDGE;
  if (tall <= room) { place(menu, r.left, Math.max(0, Math.min(top, innerHeight - tall))); return; }
  const lead = (li: HTMLElement) => at.offsetTop - li.offsetTop + at.offsetHeight;   // down to the current item, the up arrow first
  const first = top < 0 ? rows.findIndex((li) => lead(li) <= Math.max(row, at.offsetHeight)) : 0;
  let from = top < 0 ? Math.max(0, row - menu.clientTop - lead(rows[first]!)) : top, to = Math.min(room, top + tall);
  if (to - from < innerHeight / 2) { from = 0; to = room; }
  place(menu, r.left, from);
  scrollMenu(menu, to - from, first);
  reveal(at);
}
function closePopup() {
  if (!popup) return;
  unplace(popup.menu); popup.menu.remove(); popup.gone.disconnect();
  popup.sel.classList.remove("clio-open"); popup = null;
}
const rowAt = (x: number, y: number) => {
  const li = document.elementFromPoint(x, y)?.closest<HTMLElement>(".clio-popup-menu > li");
  return li && popup?.menu.contains(li) ? li : null;
};
function lightPopup(li: HTMLElement | null) {
  if (!popup || popup.hot === li) return;
  popup.hot?.classList.remove("active");
  popup.hot = li && popup.options.has(li) ? li : null;
  if (popup.hot) { popup.hot.classList.add("active"); play("mnui", popup.sel); }
}
function track(li: HTMLElement | null) {   // the pointer is on this row, or on none
  rest(isArrow(li) ? li : null, () => { if (popup) lightPopup(rowAt(popup.x, popup.y)); });
  lightPopup(li);
}
function choosePopup(li: HTMLElement) {
  const { sel, options } = popup!, was = options.get(li)!;
  popup!.mode = "blink";
  play("mnus", sel);
  blink(li, () => {
    closePopup();
    // options replaced by a rerender while the menu was open: the same one among the new
    const option = was.isConnected ? was : [...sel.options].find((o) => o.value === was.value && o.label === was.label);
    if (!option || option.selected) return;
    option.selected = true;
    sel.dispatchEvent(new Event("input", { bubbles: true }));
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
// The open menu's keys (Mac OS had none: adapted). Others go on to the select: type-ahead
// changes it, and its change lights the row.
function popupKey(key: string) {
  const { menu, options, hot, mode } = popup!, rows = [...options.keys()];
  const from = hot ?? menu.querySelector<HTMLElement>(":scope > .checked"), i = from ? rows.indexOf(from) : -1;
  const to = { ArrowDown: Math.min(i + 1, rows.length - 1), ArrowUp: Math.max(i - 1, 0), Home: 0, End: rows.length - 1 }[key];
  if (to === undefined && !["Enter", " ", "Escape"].includes(key)) return false;
  if (mode === "blink") return true;
  if (to !== undefined) { popup!.mode = "sticky"; const li = rows[to]; if (li) { reveal(li); lightPopup(li); } }
  else if (hot && key !== "Escape") choosePopup(hot);
  else closePopup();
  return true;
}

export function install(): void {
  baseSelect = CSS.supports("appearance", "base-select") && matchMedia("(pointer: fine)").matches;   // as the stylesheet: touch keeps the system picker
  // Drawing Board's menus need their pencil shade and corner pixels, which the
  // browser's picker cannot carry: with clio.js there, the stylesheet hands those
  // pop-ups back (data-clio-popups) and clio.js draws them as it does elsewhere.
  if (baseSelect) document.documentElement.setAttribute("data-clio-popups", "");

  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !(e.target instanceof Element)) return;
    if (popup) {
      const li = rowAt(e.clientX, e.clientY);
      e.preventDefault();
      if (popup.mode === "blink") return;
      if (!li || popup.mode !== "sticky") return closePopup();
      if (!isArrow(li)) popup.mode = "press";   // an arrow only scrolls
      popup.moved = true;
      track(li);
      return;
    }
    const sel = e.target.closest<HTMLSelectElement>(POPUP);
    if (!sel || sel.disabled || optedOut(sel)) return;
    if (drawn(sel)) { alignPicker(sel); return; }
    if (e.pointerType === "touch") return;
    e.preventDefault();
    sel.focus({ preventScroll: true, focusVisible: false });   // a pressed pop-up draws no keyboard ring (popup-open)
    openPopup(sel, e.clientX, e.clientY);
  }, true);

  document.addEventListener("keydown", (e) => {
    const f = document.activeElement;
    if (f instanceof Element && f.matches(POPUP) && drawn(f)) alignPicker(f as HTMLSelectElement);
    if (popup && !e.metaKey && !e.ctrlKey && !e.altKey && popupKey(e.key)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  document.addEventListener("change", (e) => {
    if (!popup || popup.mode === "blink" || e.target !== popup.sel) return;
    for (const [li, o] of popup.options) if (o.selected) { reveal(li); lightPopup(li); }
  }, true);

  document.addEventListener("pointermove", (e) => {
    if (!popup || popup.mode === "blink") return;
    if (Math.abs(e.clientX - popup.x) + Math.abs(e.clientY - popup.y) > 3) popup.moved = true;
    if (popup.moved) { popup.x = e.clientX; popup.y = e.clientY; }
    track(rowAt(e.clientX, e.clientY));
  }, true);

  document.addEventListener("pointerup", (e) => {
    if (!popup || popup.mode !== "press") return;
    const li = rowAt(e.clientX, e.clientY);
    const click = !popup.moved;   // a click, not a drag: the item under the pointer is just the current one
    if (li && popup.options.has(li) && !click) return choosePopup(li);
    if ((document.elementFromPoint(e.clientX, e.clientY)?.closest(POPUP) === popup.sel || (li && click)) && sticky(popup.sel)) { popup.mode = "sticky"; return; }
    play("popr", popup.sel);
    closePopup();
  }, true);

  addEventListener("blur", closePopup);

  addEventListener("resize", closePopup);

  // The button left its menu behind: the page scrolled, or the focus moved on.
  document.addEventListener("scroll", (e) => { if (popup && e.target instanceof Node && e.target.contains(popup.sel)) closePopup(); }, true);

  document.addEventListener("focusout", (e) => { if (e.target === popup?.sel) closePopup(); });

  document.addEventListener("pointercancel", () => { if (popup?.mode === "press") closePopup(); }, true);
}
