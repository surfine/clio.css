import { play } from "../../runtime/sounds.ts";
import { OFF, TICK, optedOut, px, reduced, type Pt } from "../../runtime/shared.ts";

interface Track {
  bar: HTMLElement; li: HTMLElement; mode: "press" | "sticky" | "blink" | "preview";
  hot: HTMLElement | null; fresh?: boolean; last: Pt; timer?: number; hold?: number; left?: number | null; anchor?: Pt;
}

/* ---- Menus -------------------------------------------------------------- */
// Press a title and drag: the menu follows the pointer and the item under it
// is chosen when the button comes up, blinking first. Mac OS 8 and 9 also
// keep a clicked menu open (--clio-menu-sticky: 1). Measured in Mac OS 9.0:
// 3 blinks of 3 ticks off and 3 on; a submenu opens 9 ticks after its item
// lights. Leaving the item towards the submenu keeps it as the Menu Manager
// did (System 6, 7 and Mac OS 9 ROMs: MenuDelay 8 ticks, MenuDrag 60 ticks).
const BAR = ".menu-bar, [role=menubar], [role=menu-bar]";
const MENU = ".menu:not(.bevel), [role=menu]";
const TITLE = ":scope > li > :is(button, a, span)";
export const BLINK = "data-clio-blink";
const SUBMENU_DELAY = 9 * TICK;
const DRAG_HOLD = 60 * TICK;   // MenuDrag: counted from leaving the item, never extended
export const sticky = (el: Element) => getComputedStyle(el).getPropertyValue("--clio-menu-sticky").trim() === "1";
const usable = (li: Element | null) => li && li.matches(`:is(${MENU}) > li`) && !li.matches(".disabled, [aria-disabled=true], .separator, [role=separator], .scroll-up, .scroll-down") && !li.querySelector(":scope > :is(a, button):is(:disabled, [aria-disabled=true])");
/** The Command key: Command on Apple's machines, where Ctrl moves the insertion point; Ctrl elsewhere. */
export const command = (e: KeyboardEvent) => /^(Mac|iP)/.test(navigator.platform) ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
const submenuOf = (li: Element | null) => li && li.querySelector<HTMLElement>(`:scope > :is(${MENU})`);
const control = (li: HTMLElement) => li.querySelector<HTMLElement>(":scope > :is(a, button)") || li;

/* ---- Keeping an open menu in the window ----------------------------------- */
// The Menu Manager kept menus on the screen: one that would pass the right edge moves left,
// a submenu opens on the other side or moves up, and one longer than the space scrolls a row
// at a time behind the era's arrow rows. Rows outside the view are hidden, not clipped:
// clipping would cut submenus and Drawing Board's shade.
export const EDGE = 3;           // the widest shadow, Drawing Board's
const SCROLL_STEP = 3 * TICK;    // a row; adapted, the Mac's rate is not measured
const LEAST = 4;                 // rows; a bar low on a page has no room to scroll in, the page scrolls instead
interface Scroll { rows: HTMLElement[]; tall: number[]; shown: string[]; room: number; arrow: number; first: number; end: number; top: number; up: HTMLElement; down: HTMLElement; wheel: (e: WheelEvent) => void }
const placed = new Map<HTMLElement, string>();   // menu -> the inline style it had
const scrolls = new Map<HTMLElement, Scroll>();
/** A scroll arrow row. */
export const isArrow = (li: Element | null) => !!li?.matches(".scroll-up, .scroll-down");
const total = (heights: number[]) => heights.reduce((a, b) => a + b, 0);

function draw(s: Scroll, first: number) {
  s.first = Math.max(0, Math.min(first, s.top));
  let left = s.room - (s.first ? s.arrow : 0);
  s.end = s.first;
  const keep = total(s.tall.slice(s.first)) <= left ? 0 : s.arrow;   // for the down arrow
  while (left - s.tall[s.end]! >= keep) left -= s.tall[s.end++]!;   // false past the last row
  s.rows.forEach((row, i) => { row.style.display = i >= s.first && i < s.end ? s.shown[i]! : "none"; });
  s.up.style.display = s.first ? "" : "none";
  s.down.style.display = s.end < s.rows.length ? "" : "none";
  // what is left over goes to the arrow row shown last, so the rows meet the menu's foot
  s.down.style.height = `${left}px`;
  s.up.style.height = s.end < s.rows.length ? "" : `${s.arrow + left}px`;
}
// The up arrow takes the first row's place, so from the top a step is two rows.
const step = (s: Scroll, d: 1 | -1) => draw(s, s.first + d === 1 ? 1 + d : s.first + d);
// A focused row that scrolled out of view passes the focus to the nearest one in view: a
// hidden element loses it, and a menu without the focus closes.
function keepFocus(s: Scroll) {
  const at = s.rows.findIndex((row) => row.contains(document.activeElement));
  if (at < 0 || (at >= s.first && at < s.end)) return;
  const view = s.rows.slice(s.first, s.end).filter(usable), li = at < s.first ? view[0] : view.at(-1);
  if (li) focusItem(li);
}

/** Scroll `menu` inside `height`, starting at row `first`. */
export function scrollMenu(menu: HTMLElement, height: number, first = 0) {
  const rows = [...menu.children] as HTMLElement[], tall = rows.map((r) => r.getBoundingClientRect().height);
  const box = menu.getBoundingClientRect();
  const arrowRow = (cls: string) => { const li = document.createElement("li"); li.className = cls; li.setAttribute("aria-hidden", "true"); return li; };
  const up = arrowRow("scroll-up"), down = arrowRow("scroll-down");
  menu.prepend(up); menu.append(down);
  const room = height - (box.height - total(tall)), arrow = down.getBoundingClientRect().height;
  let top = rows.length;
  for (let left = room - arrow; top && left >= tall[top - 1]!; ) left -= tall[--top]!;
  let turned = 0;
  const s: Scroll = {
    rows, tall, shown: rows.map((r) => r.style.display), room, arrow, first, end: 0, top, up, down,
    wheel: (e) => {
      if ((e.target as Element).closest(MENU) !== menu) return;   // turned over a submenu
      e.preventDefault();
      for (turned += e.deltaY; Math.abs(turned) >= arrow; turned -= Math.sign(turned) * arrow) step(s, turned > 0 ? 1 : -1);
      keepFocus(s);
    },
  };
  menu.style.width = `${box.width}px`; menu.style.height = `${height}px`;   // neither changes as rows go by
  menu.addEventListener("wheel", s.wheel, { passive: false });
  scrolls.set(menu, s);
  draw(s, first);
}

/** Bring a row of a scrolled menu into view. */
export function reveal(li: HTMLElement) {
  const s = scrolls.get(li.parentElement!);
  const i = s ? s.rows.indexOf(li) : -1;
  if (!s || i < 0) return;
  while (i < s.first) step(s, -1);
  while (i >= s.end) step(s, 1);
}

let resting: Element | null = null, rolling = 0;   // the arrow row under the pointer
/** Scroll while the pointer rests on an arrow row; `done` runs when there is no more. */
export function rest(li: Element | null, done?: () => void) {
  if (li === resting) return;
  clearInterval(rolling); resting = li;
  const s = li && scrolls.get(li.parentElement!);
  if (!s) return;
  rolling = setInterval(() => {
    step(s, li === s.up ? -1 : 1);
    keepFocus(s);
    if ((li as HTMLElement).style.display === "none") { rest(null); done?.(); }
  }, SCROLL_STEP);
}

function place(menu: HTMLElement, submenu: boolean) {
  if (placed.has(menu) || !menu.offsetParent) return;
  placed.set(menu, menu.style.cssText);
  const r = menu.getBoundingClientRect(), from = menu.offsetParent.getBoundingClientRect(), width = document.documentElement.clientWidth;
  const cs = getComputedStyle(menu), shift = (side: "marginLeft" | "marginRight" | "marginTop", by: number) => { menu.style[side] = `${px(cs[side]) - Math.ceil(by)}px`; };
  if (r.right > width) shift("marginLeft", submenu && from.left >= r.width ? r.right - from.left : Math.max(0, Math.min(r.left, r.right + EDGE - width)));
  else if (r.left < 0) shift("marginRight", submenu && from.right + r.width <= width ? from.right - r.left : -r.left);
  if (r.bottom <= innerHeight) return;
  if (submenu) shift("marginTop", Math.max(0, Math.min(r.top, r.bottom + EDGE - innerHeight)));
  const room = innerHeight - EDGE - menu.getBoundingClientRect().top;
  if (r.height > room && room >= LEAST * px(cs.getPropertyValue("--clio-menu-item-height")) && ![...menu.children].some(isArrow)) scrollMenu(menu, room);
}
/** Put back what place() and scrollMenu() did to the menus in `root`. */
export function unplace(root: Element) {
  for (const [menu, s] of scrolls) if (root.contains(menu)) {
    if (resting?.parentElement === menu) rest(null);
    s.rows.forEach((row, i) => { row.style.display = s.shown[i]!; });
    s.up.remove(); s.down.remove();
    menu.removeEventListener("wheel", s.wheel);
    scrolls.delete(menu);
  }
  for (const [menu, was] of placed) if (root.contains(menu)) { menu.style.cssText = was; placed.delete(menu); }
}

let track: Track | null = null;   // { bar, title, li, mode: "press" | "sticky", hot, timer, hold }

function titleOf(li: Element) { return li.querySelector<HTMLElement>(":scope > :is(button, a, span)"); }
function openTitle(bar: Element, li: Element) {
  for (const other of bar.querySelectorAll(":scope > li.open")) if (other !== li) closeTitle(other);
  if (!li.classList.contains("open") && menuOf(li)) play("mnuo", li);
  li.classList.add("open");
  const t = titleOf(li); if (t && t.hasAttribute("aria-expanded")) t.setAttribute("aria-expanded", "true");
  t?.removeAttribute(OFF);
  const menu = menuOf(li); if (menu) place(menu, vertical(bar));
}
function openSub(li: Element) { li.classList.add("open"); place(submenuOf(li)!, true); }
function closeTitle(li: Element) {
  if (li.classList.contains("open") && menuOf(li) && !(track && track.mode === "blink")) play("mnuc", li);
  li.classList.remove("open");
  const t = titleOf(li); if (t && t.hasAttribute("aria-expanded")) t.setAttribute("aria-expanded", "false");
  // The title a drag started on stays :active until release; data-clio-off keeps clio.css's
  // pressed look (the no-script fallback) off it while another title is open.
  t?.setAttribute(OFF, "");
  for (const x of li.querySelectorAll("li.open, li.active")) x.classList.remove("open", "active");
  unplace(li);
}
function closeAll() {
  if (!track) return;
  clearTimeout(track.timer); clearTimeout(track.hold);
  for (const li of track.bar.querySelectorAll(":scope > li.open")) closeTitle(li);
  for (const li of track.bar.querySelectorAll(":scope > li")) titleOf(li)?.removeAttribute(OFF);
  if (document.activeElement && track.bar.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  track = null;
}
/** A menu bar taken out of the page takes its open menu with it. */
export const letGo = () => { if (track && !track.bar.isConnected) closeAll(); };
// Light an item; open its submenu after the delay, close siblings' submenus.
function light(li: HTMLElement | null) {
  if (!track || track.hot === li) return;
  const menu = li ? li.parentElement : null;
  if (menu) for (const sib of menu.children) if (sib !== li) { sib.classList.remove("active"); if (sib.classList.contains("open")) closeSub(sib); }
  if (track.hot && track.hot !== li && (!li || !track.hot.contains(li))) track.hot.classList.remove("active");
  track.hot = li;
  clearTimeout(track.timer);
  if (!li || !usable(li)) return;
  li.classList.add("active");
  play("mnui", li);
  if (submenuOf(li)) track.timer = setTimeout(() => openSub(li), SUBMENU_DELAY);
}
function closeSub(li: Element) { li.classList.remove("open", "active"); for (const x of li.querySelectorAll("li.open, li.active")) x.classList.remove("open", "active"); unplace(li); }
// Leaving an open parent item keeps its submenu while the pointer stays inside
// the wedge from the last point in the item (the anchor) to the submenu's two
// near corners, angles compared in whole degrees as AngleFromSlope gave them,
// and never moves back away from the submenu.
const degrees = (dx: number, dy: number) => Math.round(Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI);
function inWedge(parent: Element, anchor: Pt, to: Pt) {
  const sub = submenuOf(parent); if (!sub || !parent.classList.contains("open")) return false;
  const r = sub.getBoundingClientRect();
  const right = r.left >= anchor.x, edge = right ? r.left : r.right;
  if (right ? to.x < anchor.x : to.x > anchor.x) return false;
  const a = degrees(to.x - anchor.x, to.y - anchor.y);
  return a >= degrees(edge - anchor.x, r.top - anchor.y) && a <= degrees(edge - anchor.x, r.bottom - anchor.y);
}
function itemAt(x: number, y: number) {
  const el = document.elementFromPoint(x, y);
  return el ? el.closest<HTMLElement>(`:is(${MENU}) > li`) : null;
}
function choose(li: HTMLElement, after?: () => void) {
  const done = () => {
    li.removeAttribute(BLINK); const c = control(li); c.removeAttribute(BLINK);
    closeAll();
    if (after) after();
    play("menu");      // the 0.11 name
    c.click();
  };
  track!.mode = "blink";
  play("mnus", li);   // as the item is chosen, before it blinks
  const c = control(li);
  if (reduced()) return done();
  let n = 0;
  const step = () => {   // off, on, off, on, off, on: 3 ticks each
    const off = n % 2 === 0;
    li.toggleAttribute(BLINK, off); c.toggleAttribute(BLINK, off);
    if (++n === 7) return done();
    setTimeout(step, 3 * TICK);
  };
  step();
}

// Keyboard, as an application menu bar (WAI-ARIA APG): the bar is one Tab
// stop (roving tabindex), focusing a title previews its menu, Left and Right
// move between titles, Down/Return/Space/Home/End enter a menu, Up/Down/
// Home/End move inside it, Right and Left open and close submenus or move
// to the next title, Esc closes one level, Tab leaves and closes all. (Mac OS
// 8 and 9 had no keyboard menus; this is the web's.) Command-key
// equivalents (<kbd>⌘N</kbd>) work on menu bars marked data-clio-shortcuts.
const items = (menu: Element) => [...menu.children].filter(usable) as HTMLElement[];
const focusItem = (li: HTMLElement) => { const c = control(li); if (c === li && !li.hasAttribute("tabindex")) li.tabIndex = -1; reveal(li); c.focus(); if (track) light(li); };
const titlesOf = (bar: Element) => [...bar.children].filter((li) => titleOf(li)) as HTMLElement[];
// NeXTSTEP draws the menu bar as a column (--clio-menubar-orientation: vertical): its titles
// go up and down, a submenu opens to the right. The bar says so to assistive technology.
const vertical = (bar: Element) => {
  const v = getComputedStyle(bar).getPropertyValue("--clio-menubar-orientation").trim() === "vertical";
  if (v ? bar.getAttribute("aria-orientation") !== "vertical" : bar.getAttribute("aria-orientation") === "vertical" && bar.hasAttribute("data-clio-orientation")) {
    if (v) { bar.setAttribute("aria-orientation", "vertical"); bar.setAttribute("data-clio-orientation", ""); } else { bar.removeAttribute("aria-orientation"); bar.removeAttribute("data-clio-orientation"); }
  }
  return v;
};
const menuOf = (tli: Element) => tli.querySelector<HTMLElement>(`:scope > :is(${MENU})`);
let quiet = false;   // focus coming back to a title from its own menu: no preview
function rove(bar: Element, tli: Element) { for (const li of titlesOf(bar)) { const t = titleOf(li)!; t.tabIndex = li === tli ? 0 : -1; } }
function toTitle(bar: Element, tli: Element, opts: { quiet?: boolean } = {}) {
  if (track) closeAll();
  rove(bar, tli);
  quiet = !!opts.quiet;
  const t = titleOf(tli); if (t) t.focus({ preventScroll: true });
  quiet = false;
}
function enter(bar: HTMLElement, tli: HTMLElement, last: boolean) {
  if (!track || track.li !== tli) { closeAll(); track = { bar, li: tli, mode: "sticky", hot: null, last: { x: 0, y: 0 } }; }
  openTitle(bar, tli);
  const m = menuOf(tli), list = m ? items(m) : [];
  if (list.length) focusItem(list[last ? list.length - 1 : 0]!);
}

function shortcut(e: KeyboardEvent) {
  if (e.altKey || e.key.length !== 1 || !command(e)) return;
  const key = e.key.toLowerCase();
  for (const bar of document.querySelectorAll(`:is(${BAR})[data-clio-shortcuts]`)) {
    for (const kbd of bar.querySelectorAll(`:is(${MENU}) > li kbd`)) {
      const m = kbd.textContent!.trim().match(/^(⇧?)\s*⌘\s*(.)$/u);   // "⌘N", "⇧⌘S"
      const li = kbd.closest<HTMLElement>(`:is(${MENU}) > li`)!;
      if (!m || m[2]!.toLowerCase() !== key || !!m[1] !== e.shiftKey || !usable(li)) continue;
      e.preventDefault();
      const tli = li.closest(`:is(${BAR}) > li`)!, t = titleOf(tli);
      if (t) t.classList.add("active");
      setTimeout(() => { if (t) t.classList.remove("active"); }, 8 * TICK);
      control(li).click();
      return;
    }
  }
}

// One Tab stop for the whole bar: the title that has it, or the first.
const roveBar = (b: Element) => {
  const ts = titlesOf(b), cur = ts.find((li) => titleOf(li)!.tabIndex === 0 && titleOf(li)!.hasAttribute("tabindex")) || ts[0];
  if (cur) rove(b, cur);
};
const claimBar = (b: Element) => {
  if (optedOut(b)) return;
  b.setAttribute("data-clio-menus", "");
  vertical(b);
  roveBar(b);
  for (const c of b.querySelectorAll<HTMLElement>(`:is(${MENU}) > li > :is(a, button)`)) if (!c.hasAttribute("tabindex")) c.tabIndex = -1;   // items are reached with the arrows
};
export const claimBars = (root: Document | Element) => { for (const b of root.querySelectorAll(BAR)) claimBar(b); if (root instanceof Element && root.matches(BAR)) claimBar(root); };

// The click that follows a menu gesture must not reach the page. It may never come (a
// scroll, a release elsewhere), so the next press or a cancelled one ends the wait. A click
// a script makes, as choose() does, is not it.
function dropClick(which: (target: EventTarget | null) => boolean) {
  const wait = new AbortController(), opts = { capture: true, signal: wait.signal };
  document.addEventListener("click", (c) => { if (!c.isTrusted) return; wait.abort(); if (which(c.target)) { c.preventDefault(); c.stopPropagation(); } }, opts);
  for (const t of ["pointerdown", "pointercancel"]) document.addEventListener(t, () => wait.abort(), opts);
}
const itemUnder = () => { if (track) light(itemAt(track.last.x, track.last.y)); };

export function install(): void {
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !(e.target instanceof Element)) return;
    const target = e.target;
    if (track && track.mode === "sticky") {
      const li = target.closest(`:is(${MENU}) > li`);
      const tli = target.closest<HTMLElement>(`:is(${BAR}) > li`);
      if (isArrow(li) && track.bar.contains(li)) { e.preventDefault(); track.last = { x: e.clientX, y: e.clientY }; rest(li, itemUnder); return; }
      if (li && track.bar.contains(li)) { track.mode = "press"; e.preventDefault(); return; }
      if (tli && tli.parentElement === track.bar && !li) { e.preventDefault(); if (tli.classList.contains("open")) { closeAll(); return; } openTitle(track.bar, tli); track.li = tli; track.mode = "press"; track.fresh = false; return; }
      closeAll(); e.preventDefault(); e.stopPropagation();
      dropClick(() => true);
      return;
    }
    const tli = target.closest<HTMLElement>(`:is(${BAR}) > li`);
    if (!tli || optedOut(tli) || target.closest(MENU)) return;
    e.preventDefault();   // the title neither takes focus nor starts a selection
    const bar = tli.parentElement!;
    if (track && track.bar !== bar) closeAll();   // a menu the keyboard opened in another bar
    track = { bar, li: tli, mode: "press", hot: null, fresh: true, last: { x: e.clientX, y: e.clientY } };
    openTitle(bar, tli);
  }, true);

  document.addEventListener("pointermove", (e) => {
    if (!track || track.mode === "blink") return;
    const at = { x: e.clientX, y: e.clientY };
    const from = track.last; track.last = at;
    const el = document.elementFromPoint(at.x, at.y);
    if (!el) return;
    const tli = el.closest<HTMLElement>(`:is(${BAR}) > li`);
    if (tli && tli.parentElement === track.bar && !el.closest(MENU) && tli !== track.li && (track.mode === "press" || track.mode === "sticky")) {
      openTitle(track.bar, tli); track.li = tli; track.fresh = false; light(null); return;
    }
    const li = el.closest<HTMLElement>(`:is(${MENU}) > li`);
    if (li && !track.bar.contains(li)) return;
    rest(isArrow(li) ? li : null, itemUnder);
    // keep a parent's submenu while heading for it, for MenuDrag from leaving the item
    const parent = track.hot && submenuOf(track.hot) ? track.hot : null;
    if (parent && li !== parent && !(li && parent.contains(li)) && parent.classList.contains("open")) {
      const now = performance.now();
      if (track.left == null) {
        track.left = now;
        track.hold = setTimeout(() => { if (track) { track.left = null; light(itemAt(track.last.x, track.last.y)); } }, DRAG_HOLD);
      }
      if (now - track.left < DRAG_HOLD && inWedge(parent, track.anchor || from, at)) return;
    }
    clearTimeout(track.hold); track.left = null;
    if (li) track.anchor = at;   // the last point inside an item
    if (li) light(li);
    else if (track.hot && !submenuOf(track.hot)) light(null);
  }, true);

  document.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") rest(null);   // the finger has left the arrow
    if (!track || track.mode !== "press" || e.button !== 0) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const li = el && el.closest<HTMLElement>(`:is(${MENU}) > li`);
    if (li && track.bar.contains(li) && usable(li) && submenuOf(li) && e.pointerType !== "mouse") {   // a finger cannot rest on the item
      light(li); openSub(li); track.mode = "sticky"; return;
    }
    if (li && track.bar.contains(li) && usable(li) && !submenuOf(li)) {
      // the press and release were both on the item (a click-opened menu, or a tap): the
      // browser's own click follows and must not run the item a second time
      dropClick((t) => t instanceof Node && li.contains(t));
      e.preventDefault(); choose(li); return;
    }
    const tli = el && el.closest(`:is(${BAR}) > li`);
    if (tli === track.li && track.fresh && !el!.closest(MENU) && (sticky(track.bar) || e.pointerType !== "mouse")) { track.mode = "sticky"; return; }   // Mac OS 8: a click leaves the menu open; so does a tap in every era, as a finger cannot hold and look
    closeAll();
  }, true);

  document.addEventListener("pointercancel", () => { rest(null); if (track && track.mode === "press") closeAll(); }, true);

  // A click that ends a menu gesture must not reach the page.
  document.addEventListener("click", (e) => {
    if (e.isTrusted && e.target instanceof Element && e.target.closest(`:is(${BAR}) > li > :is(button, a, span)`) && !optedOut(e.target)) e.preventDefault();
  }, true);

  document.addEventListener("focusin", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    const tli = t && t.matches(`:is(${BAR}) > li > :is(button, a, span)`) ? t.parentElement : null;
    if (!tli || optedOut(tli) || quiet || (e.relatedTarget instanceof Node && tli.contains(e.relatedTarget))) return;
    if (track && track.mode !== "preview") return;   // a pointer gesture is under way
    const bar = tli.parentElement!;
    if (track) closeAll();
    rove(bar, tli);
    track = { bar, li: tli, mode: "preview", hot: null, last: { x: 0, y: 0 } };
    openTitle(bar, tli);
  });
  document.addEventListener("focusout", (e) => {
    if (!track || track.mode === "blink") return;
    const to = e.relatedTarget;
    if (to instanceof Node && track.bar.contains(to)) return;
    if (track.mode === "preview" || track.mode === "sticky") closeAll();
  });

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;   // 229: an input method's key (dialog.behaviour.ts)
    const f = document.activeElement instanceof Element ? document.activeElement : null;
    if (e.metaKey || e.ctrlKey) return shortcut(e);
    // a menu the pointer opened leaves the focus in the page, and Esc still closes it
    if (e.key === "Escape" && track && track.mode !== "blink" && !(f && track.bar.contains(f))) {
      e.preventDefault(); e.stopPropagation();
      const held = track.mode === "press" ? titlesOf(track.bar).map((li) => titleOf(li)!) : [];
      closeAll();
      // the title the button is still down on stays :active: keep it unlit until the release
      if (held.length) {
        const up = new AbortController(), release = () => { up.abort(); for (const t of held) t.removeAttribute(OFF); };
        for (const t of held) t.setAttribute(OFF, "");
        for (const type of ["pointerup", "pointercancel", "pointerdown"]) document.addEventListener(type, release, { capture: true, signal: up.signal });
      }
      return;
    }
    if (!f) return;
    const tli = f.closest<HTMLElement>(`:is(${BAR}) > li`);
    if (!tli || optedOut(tli)) return;
    const bar = tli.parentElement!, titles = titlesOf(bar);
    const inMenu = f.closest<HTMLElement>(`:is(${MENU}) > li`);
    const go = (fn: () => void) => { e.preventDefault(); e.stopPropagation(); fn(); };
    const next = (d: number) => titles[(titles.indexOf(tli) + d + titles.length) % titles.length];
    const down = vertical(bar);
    if (!inMenu && down) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") return go(() => toTitle(bar, next(e.key === "ArrowDown" ? 1 : -1)!));
      if (e.key === "Home" || e.key === "End") return go(() => toTitle(bar, titles[e.key === "Home" ? 0 : titles.length - 1]!));
      if (["ArrowRight", "Enter", " "].includes(e.key) && menuOf(tli)) return go(() => enter(bar, tli, false));
      if (e.key === "Escape" && track) return go(() => toTitle(bar, tli, { quiet: true }));
      return;
    }
    if (!inMenu) {
      if (["ArrowDown", "Enter", " ", "Home"].includes(e.key)) return go(() => enter(bar, tli, false));
      if (e.key === "End" || e.key === "ArrowUp") return go(() => enter(bar, tli, true));
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") return go(() => toTitle(bar, next(e.key === "ArrowRight" ? 1 : -1)!));
      if (e.key === "Escape" && track) return go(() => toTitle(bar, tli, { quiet: true }));
      return;
    }
    if (!track) track = { bar, li: tli, mode: "sticky", hot: null, last: { x: 0, y: 0 } };
    track.mode = track.mode === "preview" ? "sticky" : track.mode;
    const menu = inMenu.parentElement!, list = items(menu), i = list.indexOf(inMenu);
    const parentItem = menu.parentElement!.closest<HTMLElement>(`:is(${MENU}) > li`);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") return go(() => focusItem(list[(i + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length]!));
    if (e.key === "Home" || e.key === "End") return go(() => focusItem(list[e.key === "Home" ? 0 : list.length - 1]!));
    if (e.key === "ArrowRight" && submenuOf(inMenu)) return go(() => { openSub(inMenu); const s = items(submenuOf(inMenu)!); if (s[0]) focusItem(s[0]); });
    if (e.key === "ArrowRight") return down ? go(() => {}) : go(() => toTitle(bar, next(1)!));
    if ((e.key === "ArrowLeft" || e.key === "Escape") && parentItem) return go(() => { closeSub(parentItem); focusItem(parentItem); });
    if (e.key === "ArrowLeft") return go(() => toTitle(bar, down ? tli : next(-1)!, { quiet: down }));
    if (e.key === "Escape") return go(() => toTitle(bar, tli, { quiet: true }));
    if ((e.key === "Enter" || e.key === " ") && usable(inMenu) && !submenuOf(inMenu)) return go(() => choose(inMenu, () => toTitle(bar, tli, { quiet: true })));
  }, true);
}
