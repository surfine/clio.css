// Behaviour checks for clio.js in a real browser (Chromium through Playwright):
// held controls, default and cancel keys, and the scroll bars it draws.
//   npm run behaviour      (needs Playwright, installed here)
//   CLIO_ENGINE=webkit|firefox npm run behaviour   (default chromium)
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
import playwright from "playwright";
import type { Request } from "playwright";

// clio.js installs `clio` on the page; the checks also stash state on `window`. The
// declarations are type-only: they are stripped, and the code inside page.evaluate runs
// against the browser's globals.
interface ClioSounds {
  use(path: string | null, alerts?: string | null): Promise<{ sounds: number } | null>;
  loaded: { sets: unknown[]; alerts: unknown[] };
  muted: boolean;
  alert: string | null;
  beginDrag(code: string): void;
  endDrag(): void;
}
declare const clio: { sounds: ClioSounds; play(code: string): void; zoomRects(a: Element, b: Element): Promise<void> };
declare global {
  interface Window {
    clicks: number;
    steps: [number, number][];
    pressed: number;
    heldPointer: number;
    chose: string | null;
    runs: number;
    heard: string[];
    lit: boolean;
    blinkLog: number[];
    got: string;
    changed: string;
    panel: { destroy(): void };
  }
}

const css = pathToFileURL(join(root, "dist/clio.css")).href;
const nxcss = pathToFileURL(join(root, "dist/clio.nextstep.css")).href;
const js = pathToFileURL(join(root, process.env.CLIO_JS === "min" ? "dist/clio.min.js" : "dist/clio.js")).href;   // CLIO_JS=min checks the minified build
const dir = join(root, ".fidelity/behaviour");
mkdirSync(dir, { recursive: true });
type Engine = "chromium" | "webkit" | "firefox";
const ENGINE = (process.env.CLIO_ENGINE || "chromium") as Engine;
if (!["chromium", "webkit", "firefox"].includes(ENGINE)) { console.error(`CLIO_ENGINE must be chromium, webkit or firefox, not ${ENGINE}`); process.exit(2); }
console.log(`engine: ${ENGINE}`);
const browser = await playwright[ENGINE].launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
const errors: string[] = [];
page.on("pageerror", (e: Error) => errors.push(e.message));
let failed = 0, passed = 0;
const ok = (cond: unknown, msg: string): void => { if (cond) passed++; else { failed++; console.log("FAIL " + msg); } };

async function load(era: string, body: string): Promise<void> {
  const file = join(dir, `${era}-${ENGINE}.html`);
  writeFileSync(file, `<!doctype html><html data-era="${era}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="${css}"></head><body style="margin:20px">${body}<script src="${js}"></script></body></html>`);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const center = async (sel: string) => { const b = await page.locator(sel).boundingBox(); if (!b) throw new Error(`${sel} has no box`); return [b.x + b.width / 2, b.y + b.height / 2, b] as [number, number, typeof b]; };

// 1. A held button lets go while the pointer is off it.
for (const era of ["system6", "system7", "platinum", "drawingboard"]) {
  await load(era, `<div class="clio" style="padding:20px;background:#ddd"><button id="b" onclick="window.clicks=(window.clicks||0)+1">OK</button></div>`);
  const look = () => page.evaluate(() => { const c = getComputedStyle(document.querySelector("#b")!); return [c.backgroundColor, c.backgroundImage, c.borderImageSource, c.boxShadow, c.color].join("|"); });
  const idle = await look();
  const [x, y, b] = await center("#b");
  await page.mouse.move(x, y); await page.mouse.down();
  const held = await look();
  ok(held !== idle, `${era}: the button looks pressed while held`);
  await page.mouse.move(x, b.y + b.height + 30);
  ok(await page.evaluate(() => document.querySelector("#b")!.hasAttribute("data-clio-off")), `${era}: off the button, data-clio-off is set`);
  ok(await look() === idle, `${era}: off the button it looks released`);
  await page.mouse.move(x, y);
  ok(await look() === held, `${era}: back on the button it looks pressed again`);
  await page.mouse.move(x, b.y + b.height + 30); await page.mouse.up();
  ok(!(await page.evaluate(() => window.clicks)), `${era}: released off the button, no click`);
  ok(!(await page.evaluate(() => document.querySelector("#b")!.hasAttribute("data-clio-off"))), `${era}: data-clio-off cleared on release`);
}

// 1b. A dimmed menu item does not light under the pointer, whether the dimming is on the
// <li> or on the button inside it (1.1.0: a cell holding a dimmed button lit up in System 6,
// System 7 and Platinum).
for (const era of ["system6", "system7", "platinum", "drawingboard"]) {
  await load(era, `<ul class="menu" role="menu" style="width:150px"><li role="none"><button role="menuitem">Open</button></li><li role="none" id="d"><button role="menuitem" aria-disabled="true">Print</button></li><li role="menuitem" class="disabled" id="d2">Close</li></ul>`);
  for (const id of ["d", "d2"]) {
    const bg = () => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backgroundColor + "|" + getComputedStyle(el).boxShadow);
    const idle = await bg();
    await page.locator(`#${id}`).hover();
    ok(await bg() === idle, `${era}: a dimmed item (${id === "d" ? "dimmed button" : "dimmed li"}) does not light under the pointer`);
    await page.mouse.move(700, 500);
  }
}

// 2. Return clicks the default button after a flash; Esc clicks Cancel.
await load("platinum", `<div class="modal-dialog" role="dialog" style="padding:16px"><input id="f" value="x"><button id="c" data-clio-cancel onclick="window.got='cancel'">Cancel</button><button id="d" class="default" onclick="window.got='ok'">OK</button></div>`);
await page.focus("#f");
await page.keyboard.press("Enter");
ok(await page.evaluate(() => document.querySelector("#d")!.classList.contains("active")), "Return: the default button flashes pressed");
await page.waitForTimeout(200);
ok(await page.evaluate(() => window.got) === "ok" && !(await page.evaluate(() => document.querySelector("#d")!.classList.contains("active"))), "Return: then it is clicked and released");
await page.focus("#f");
await page.keyboard.press("Escape"); await page.waitForTimeout(200);
ok(await page.evaluate(() => window.got) === "cancel", "Esc clicks the cancel button");
await page.focus("#f");
await page.keyboard.press("ControlOrMeta+Period"); await page.waitForTimeout(200);
ok(await page.evaluate(() => window.got) === "cancel", "Cmd-. clicks the cancel button");

// 3. Scroll bars.
const box = (extra = "", w = 200, h = 150, ch = 2000): string => `<div class="clio-scroll" id="s" ${extra} style="width:${w}px;height:${h}px;overflow:scroll;background:#fff"><div style="width:800px;height:${ch}px"></div></div>`;
const lengths: Record<string, number> = { system6: 16, system7: 16, platinum: 17, drawingboard: 15 };
for (const era of Object.keys(lengths)) {
  await load(era, box());
  const info = await page.evaluate(() => { const s = document.querySelector("#s") as HTMLElement; const t = s.querySelector(".clio-sb-v > .clio-sb-thumb") as HTMLElement; return { w: s.offsetWidth, h: s.offsetHeight, len: t.offsetHeight, cls: s.className }; });
  ok(info.w === 200 && info.h === 150, `${era}: the scroller keeps its size (${info.w}x${info.h})`);
  ok(info.len === lengths[era], `${era}: the scroll box is ${lengths[era]}px whatever the content (${info.len})`);
  const [ax, ay] = await center("#s .clio-sb-v > .clio-sb-inc");
  // the steps' times, taken in the page (a slow engine round trip must not decide the pause)
  await page.evaluate(() => { const s = document.querySelector("#s")!; window.steps = []; s.addEventListener("scroll", () => window.steps.push([performance.now(), s.scrollTop])); s.addEventListener("pointerdown", () => { window.pressed = performance.now(); }, true); });
  await page.mouse.move(ax, ay); await page.mouse.down();
  const first = await page.evaluate(async () => { while (!window.steps.length) await new Promise(requestAnimationFrame); return window.steps[0][1]; });
  ok(first === 16, `${era}: pressing the down arrow scrolls one step at once (${first})`);
  await page.waitForTimeout(120);
  const pause = await page.evaluate(() => { const s = window.steps.find(([, top]) => top > 16); return s ? Math.round(s[0] - window.pressed) : Infinity; });
  const waits = era === "platinum" || era === "drawingboard";   // Mac OS 9's Finder paused; System 6 and 7's TrackControl did not
  ok(waits ? pause >= 150 : pause < 120, `${era}: then ${waits ? "waits before repeating" : "repeats without a pause"} (${pause} ms)`);
  await page.waitForTimeout(400);
  const later = await page.evaluate(() => document.querySelector("#s")!.scrollTop);
  ok(later > 48, `${era}: and repeats while held (${later})`);
  await page.mouse.move(ax - 60, ay); const off = await page.evaluate(() => document.querySelector("#s")!.scrollTop);
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector("#s")!.scrollTop) === off, `${era}: stops while the pointer is off the arrow`);
  await page.mouse.up();
  // the lane pages towards the pointer
  await page.evaluate(() => { document.querySelector("#s")!.scrollTop = 0; });
  await page.waitForTimeout(50);
  const [tx, , tb] = await center("#s .clio-sb-v > .clio-sb-track");
  await page.mouse.click(tx, tb.y + tb.height - 10);
  const paged = await page.evaluate(() => document.querySelector("#s")!.scrollTop);
  ok(paged > 100, `${era}: a click in the lane pages (${paged})`);
  // dragging the box
  await page.evaluate(() => { document.querySelector("#s")!.scrollTop = 0; });
  await page.waitForTimeout(50);
  const [hx, hy] = await center("#s .clio-sb-v > .clio-sb-thumb");
  await page.mouse.move(hx, hy); await page.mouse.down(); await page.mouse.move(hx, hy + 40, { steps: 4 });
  const mid = await page.evaluate(() => ({ top: document.querySelector("#s")!.scrollTop, ghost: !!document.querySelector("#s .clio-sb-ghost")! }));
  const live = era === "platinum" || era === "drawingboard";
  if (live) ok(mid.top > 0 && !mid.ghost, `${era}: the box drags live (${mid.top})`);
  else ok(mid.top === 0 && mid.ghost, `${era}: the box drags an outline and the content waits`);
  if (!live) await page.locator("#s").screenshot({ path: join(dir, `${era}-thumb-drag.png`) });
  await page.mouse.up();
  const after = await page.evaluate(() => ({ top: document.querySelector("#s")!.scrollTop, ghost: !!document.querySelector("#s .clio-sb-ghost")! }));
  ok(after.top > 0 && !after.ghost, `${era}: on release the content is where the box went (${after.top})`);
}

// A scroller with padding: the bars stay on the padding box's corner at every scroll
// position, the first padding's worth included (the touch bench's item 8 lost its up arrow).
await load("platinum", box().replace('style="', 'style="padding:10px 12px;'));
const held: string[] = [];
for (const [sl, st] of [[0, 0], [0, 3], [0, 9], [0, 40], [5, 40]]) held.push(await page.evaluate(async ([sl, st]) => {
  const s = document.querySelector("#s")!; s.scrollTop = st; s.scrollLeft = sl;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const p = s.getBoundingClientRect(), v = s.querySelector(".clio-sb-v")!.getBoundingClientRect(), h = s.querySelector(".clio-sb-h")!.getBoundingClientRect();
  return [v.left - p.left - s.clientLeft, v.top - p.top - s.clientTop, h.left - p.left - s.clientLeft, h.top - p.top - s.clientTop].map(Math.round).join(",");
}, [sl, st]));
ok(held.every((g) => g === held[0]) && held[0].split(",")[1] === "0", `platinum: a padded scroller's bars stay put as it scrolls (${held.join(" ")})`);

// Smart Scrolling: Mac OS 8/9 only; the box grows with the visible share.
await load("platinum", box('data-clio-scrolling="smart"', 200, 150, 300));
const smart = await page.evaluate(() => { const v = document.querySelector("#s .clio-sb-v")!; return { smart: v.classList.contains("clio-sb-smart"), len: (v.querySelector(".clio-sb-thumb") as HTMLElement).offsetHeight, dec: (v.querySelector(".clio-sb-dec") as HTMLElement).offsetTop }; });
ok(smart.smart && smart.len > 17 && smart.dec > 50, `platinum: Smart Scrolling puts both arrows at the end and sizes the box (${smart.len}px)`);
await load("system7", box('data-clio-scrolling="smart"', 200, 150, 300));
ok(!(await page.evaluate(() => document.querySelector("#s .clio-sb-v")!.classList.contains("clio-sb-smart"))), "system7: Smart Scrolling does not apply before Mac OS 8");

// Nothing to scroll: the box goes, the lane stays.
await load("platinum", box("", 200, 150, 50).replace("width:800px", "width:50px"));
ok(await page.evaluate(() => getComputedStyle(document.querySelector("#s .clio-sb-v > .clio-sb-thumb")!).display) === "none", "platinum: no scroll box when nothing scrolls");

// 4b. Heading for a submenu (the Menu Manager's MenuDrag rule): inside the wedge from the
// last point in the item to the submenu's near corners the submenu stays for 60 ticks from
// leaving the item, not extended by further moves; a move back away switches at once.
const wedgeBar = `<ul class="menu-bar" role="menubar" style="width:400px"><li role="none"><button role="menuitem" id="wt" aria-haspopup="true" aria-expanded="false">File</button>
  <ul class="menu" role="menu" id="wm">
    <li role="none" id="wp"><button role="menuitem" aria-haspopup="true">Recent</button>
      <ul class="menu" role="menu" id="ws">${[1, 2, 3, 4, 5, 6].map((i) => `<li role="none"><button role="menuitem">Item ${i}</button></li>`).join("")}</ul></li>
    <li role="none" id="wb"><button role="menuitem">Below</button></li>
    <li role="none"><button role="menuitem">Last</button></li>
  </ul></li></ul>`;
const vis = (sel: string) => page.evaluate((q) => { const e = document.querySelector(q)!; return !!e && getComputedStyle(e).display !== "none"; }, sel);
for (const era of ["system7", "platinum"]) {
  await load(era, wedgeBar);
  const [tx, ty] = await center("#wt");
  const open = async () => {
    await page.mouse.move(tx, ty); await page.mouse.down();
    const p = await page.locator("#wp").boundingBox();
    if (!p) throw new Error("#wp has no box");
    await page.mouse.move(p.x + p.width - 10, p.y + p.height / 2, { steps: 3 });
    await page.waitForTimeout(250);
    return p;
  };
  const lit = () => page.evaluate(() => document.querySelector("#wb")!.classList.contains("active"));
  let p = await open();
  ok(await vis("#ws"), `${era}: the submenu is open before the move`);
  const b = await page.locator("#wb").boundingBox();
  if (!b) throw new Error("#wb has no box");
  await page.mouse.move(p.x + p.width - 6, b.y + b.height / 2);   // down and right, inside the wedge
  const left = Date.now();
  await page.waitForTimeout(150);
  ok(await vis("#ws") && !(await lit()), `${era}: moving into the wedge keeps the submenu`);
  await page.waitForTimeout(450);
  await page.mouse.move(p.x + p.width - 5, b.y + b.height / 2);   // still inside: does not extend the 60 ticks
  await page.waitForTimeout(Math.max(0, 1150 - (Date.now() - left)));
  ok(!(await vis("#ws")) && await lit(), `${era}: after 60 ticks from leaving the item the item under the pointer lights`);
  await page.mouse.move(600, 500); await page.mouse.up(); await page.waitForTimeout(100);
  p = await open();
  await page.mouse.move(p.x + 20, b.y + b.height / 2);   // down and to the left: away from the submenu
  await page.waitForTimeout(60);
  ok(!(await vis("#ws")) && await lit(), `${era}: moving away from the submenu switches at once`);
  await page.mouse.move(600, 500); await page.mouse.up(); await page.waitForTimeout(100);
}

// 4. Menus.
const bar = (extra = ""): string => `<ul class="menu-bar" role="menubar" ${extra} style="width:400px">
  <li role="none"><button role="menuitem" id="t" aria-haspopup="true" aria-expanded="false">File</button>
    <ul class="menu" role="menu" id="m">
      <li role="none"><button role="menuitem" id="new" onclick="window.chose='new'">New <kbd>⌘N</kbd></button></li>
      <li role="none"><button role="menuitem" id="open" onclick="window.chose='open'">Open…</button></li>
      <li role="separator" class="separator"></li>
      <li role="none" class="disabled"><button role="menuitem" aria-disabled="true" onclick="window.chose='dim'">Print</button></li>
      <li role="none" id="parent"><button role="menuitem" aria-haspopup="true">Recent</button>
        <ul class="menu" role="menu"><li role="none"><button role="menuitem" id="one" onclick="window.chose='one'">One</button></li></ul></li>
    </ul></li>
  <li role="none"><button role="menuitem" id="t2" aria-haspopup="true" aria-expanded="false">Edit</button>
    <ul class="menu" role="menu"><li role="none"><button role="menuitem" id="undo" onclick="window.chose='undo'">Undo</button></li></ul></li>
</ul><p id="away" style="margin-top:200px">away</p>`;
const shown = (sel: string) => page.evaluate((s) => { const e = document.querySelector(s)!; return !!e && getComputedStyle(e).display !== "none"; }, sel);
for (const era of ["system7", "platinum"]) {
  await load(era, bar());
  const [tx, ty] = await center("#t");
  // press, drag to an item, release: it blinks, then runs, and the menu closes
  await page.mouse.move(tx, ty); await page.mouse.down();
  ok(await shown("#m"), `${era}: pressing a title opens its menu`);
  const [ox, oy] = await center("#open");
  await page.mouse.move(ox, oy, { steps: 4 });
  ok(await page.evaluate(() => (document.querySelector("#open")!.parentElement as HTMLElement).classList.contains("active")), `${era}: the item under the pointer lights`);
  // count the blinks as they happen (sampling frames afterwards misses them on a busy machine)
  await page.evaluate(() => { const li = document.querySelector("#open")!.parentElement!; window.blinkLog = []; new MutationObserver(() => window.blinkLog.push(li.hasAttribute("data-clio-blink") ? 0 : 1)).observe(li, { attributes: true, attributeFilter: ["data-clio-blink"] }); });
  await page.mouse.up();
  await page.waitForTimeout(500);
  const blinks = await page.evaluate(() => window.blinkLog.join(""));
  const offs = (blinks.match(/0+/g) || []).length;
  ok(offs === 3, `${era}: the chosen item blinks three times (${blinks})`);
  ok(await page.evaluate(() => window.chose) === "open", `${era}: then it runs`);
  ok(!(await shown("#m")), `${era}: and the menu closes`);
  // released away from any item: nothing runs
  await page.evaluate(() => { window.chose = null; });
  await page.mouse.move(tx, ty); await page.mouse.down(); await page.mouse.move(tx + 300, ty + 300, { steps: 3 }); await page.mouse.up();
  ok(!(await shown("#m")) && !(await page.evaluate(() => window.chose)), `${era}: released elsewhere, the menu closes and nothing runs`);
  // a disabled item does not run
  await page.mouse.move(tx, ty); await page.mouse.down();
  const [dx, dy] = await center("li.disabled button"); await page.mouse.move(dx, dy, { steps: 3 }); await page.mouse.up();
  await page.waitForTimeout(400);
  ok(!(await page.evaluate(() => window.chose)), `${era}: a dimmed item does not run`);
  // dragging across titles switches menus
  await page.mouse.move(tx, ty); await page.mouse.down();
  const [ex, ey] = await center("#t2"); await page.mouse.move(ex, ey, { steps: 3 });
  ok(!(await shown("#m")) && await page.evaluate(() => document.querySelector("#t2")!.getAttribute("aria-expanded")) === "true", `${era}: dragging to another title switches menus`);
  // the title the drag started on is still :active in the browser; it must not stay lit
  ok(await page.evaluate(() => { const t = document.querySelector("#t")!, u = document.querySelector("#t2")!; return getComputedStyle(t).color !== getComputedStyle(u).color; }), `${era}: the title left behind is not drawn pressed`);
  await page.mouse.move(tx + 300, ty + 300); await page.mouse.up();
  // a submenu opens about 9 ticks after its item lights
  await page.mouse.move(tx, ty); await page.mouse.down();
  const [px2, py2] = await center("#parent > button"); await page.mouse.move(px2, py2, { steps: 3 });
  ok(!(await shown("#parent > .menu")), `${era}: a submenu waits before opening`);
  await page.waitForTimeout(250);
  ok(await shown("#parent > .menu"), `${era}: then opens`);
  const [sx, sy] = await center("#one"); await page.mouse.move(sx, sy, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(450);
  ok(await page.evaluate(() => window.chose) === "one", `${era}: an item in a submenu can be chosen`);
  // a click (press and release on the title)
  await page.evaluate(() => { window.chose = null; });
  await page.mouse.click(tx, ty);
  const stays = await shown("#m");
  if (era === "platinum") {
    ok(stays, "platinum: a clicked menu stays open (Mac OS 8)");
    await page.evaluate(() => { window.runs = 0; document.querySelector("#new")!.addEventListener("click", () => window.runs++); });
    const [nx, ny] = await center("#new"); await page.mouse.move(nx, ny, { steps: 3 }); await page.mouse.click(nx, ny);
    await page.waitForTimeout(450);
    ok(await page.evaluate(() => window.chose) === "new" && !(await shown("#m")), "platinum: a click on an item of an open menu chooses it");
    ok(await page.evaluate(() => window.runs) === 1, `platinum: and runs it once (${await page.evaluate(() => window.runs)})`);
    await page.mouse.click(tx, ty); await page.mouse.click(400, 500);
    ok(!(await shown("#m")), "platinum: a click elsewhere closes it");
  } else ok(!stays, "system7: a clicked menu closes again (the button must be held)");
}
// the title and the item under the held button wear the menu's colours, not a push button's
for (const era of ["system6", "system7", "platinum", "drawingboard", "nextstep"]) {
  await (era === "nextstep" ? loadNx(bar()) : load(era, bar()));
  const look = (sel: string) => page.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)!); return `${c.color} on ${c.backgroundColor} ${c.backgroundImage.slice(0, 60)}`; }, sel);
  await page.focus("#t"); const keyed = await look("#t"); await page.keyboard.press("Escape"); await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.hover("#t"); await page.mouse.down(); await page.waitForTimeout(60);
  const held = await look("#t"); await page.mouse.move(5, 400); await page.mouse.up();
  ok(held === keyed, `menu: a held title is lit like an open one (${era}: ${held}; ${keyed})`);
}
// a page can have two menu bars: one menu open at a time
await load("platinum", `<ul class="menu-bar"><li><button id="one">File</button><ul class="menu"><li>New</li></ul></li></ul><ul class="menu-bar" style="margin-top:150px"><li><button id="two">Edit</button><ul class="menu"><li>Cut</li></ul></li></ul>`);
{
  const out = () => page.evaluate(() => [...document.querySelectorAll(".menu-bar > li.open > button")].map((b) => b.id).join());
  await page.focus("#one"); const key = await out();
  await page.click("#two"); const both = await out();
  await page.keyboard.press("Escape");
  ok(key === "one" && both === "two" && await out() === "", `menu: opening a menu in one bar closes the one the keyboard opened in another (${key}; ${both}; ${await out()})`);
}
// keyboard and Command keys
await load("platinum", bar("data-clio-shortcuts") + '<input type="checkbox" id="below" style="position:fixed;left:300px;top:200px">');
await page.click("#t");
const opened = await shown("#m");
await page.keyboard.press("Escape");
ok(opened && !(await shown("#m")), "menu: Esc closes a menu the pointer opened");
await page.hover("#t"); await page.mouse.down(); await page.waitForTimeout(60);
await page.keyboard.press("Escape"); await page.waitForTimeout(60);
const unlit = await page.evaluate(() => { const t = document.querySelector("#t")!, u = document.createElement("button"); t.parentElement!.append(u); u.className = t.className; const same = getComputedStyle(t).backgroundColor === getComputedStyle(u).backgroundColor && getComputedStyle(t).color === getComputedStyle(u).color; u.remove(); return same; });
await page.mouse.up();
ok(unlit && !(await shown("#m")) && await page.evaluate(() => !document.querySelector("[data-clio-off]")), "menu: Esc while the button is held leaves no title lit");
await page.click("#below");
ok(await page.isChecked("#below"), "menu: after Esc the next click reaches the page");
await page.focus("#t");
await page.keyboard.press("ArrowDown");
ok(await shown("#m") && await page.evaluate(() => (document.activeElement as HTMLElement).id) === "new", "keyboard: Down opens the menu on its first item");
await page.keyboard.press("ArrowDown");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "open", "keyboard: Down moves to the next item, skipping nothing usable");
await page.keyboard.press("ArrowDown");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).textContent.trim()) === "Recent", "keyboard: separators and dimmed items are skipped");
await page.keyboard.press("Escape");
ok(!(await shown("#m")) && await page.evaluate(() => (document.activeElement as HTMLElement).id) === "t", "keyboard: Esc closes and returns to the title");
await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.waitForTimeout(450);
ok(await page.evaluate(() => window.chose) === "new", "keyboard: Return chooses");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "t" && !(await shown("#m")), "keyboard: after choosing, focus is back on the title and the menu stays closed");
// app-menu bar model: one Tab stop, preview on focus, Left/Right between menus, Tab leaves
// (a text field after the bar: Safari's Tab skips buttons that have no tabindex)
await load("platinum", '<button id="before">before</button>' + bar() + '<input id="after" aria-label="after">');
await page.focus("#before"); await page.keyboard.press("Tab");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "t" && await shown("#m") && !(await page.evaluate(() => (document.activeElement as HTMLElement).closest(".menu"))), "menu bar: Tab lands on the first title and previews its menu, no item focused");
await page.keyboard.press("Tab");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "after" && !(await shown("#m")), "menu bar: one Tab stop; Tab leaves and closes the preview");
await page.keyboard.press("Shift+Tab");
await page.keyboard.press("ArrowRight");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "t2" && await page.evaluate(() => document.querySelector("#t2")!.getAttribute("aria-expanded")) === "true" && !(await shown("#m")), "menu bar: Right moves to the next title and previews it");
await page.keyboard.press("ArrowLeft"); await page.keyboard.press("End");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).textContent.trim()) === "Recent", "menu bar: End enters a menu on its last item");
await page.keyboard.press("ArrowRight");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "one", "menu bar: Right on a submenu item opens it and enters");
await page.keyboard.press("Escape");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).textContent.trim()) === "Recent" && !(await shown("#parent > .menu")) && await shown("#m"), "menu bar: Esc in a submenu closes only it");
await page.keyboard.press("Home"); await page.keyboard.press("ArrowRight");
ok(await page.evaluate(() => (document.activeElement as HTMLElement).id) === "t2" && !(await shown("#m")), "menu bar: Right on a plain item moves to the next menu as a preview");
await page.keyboard.press("Tab");
ok(!(await page.evaluate(() => document.querySelector("#t")!.closest("li")!.classList.contains("open") || document.querySelector("#t2")!.closest("li")!.classList.contains("open"))), "menu bar: Tab out closes every menu");
await load("platinum", bar("data-clio-shortcuts"));
// The title is lit for 8 ticks: watch for it rather than read it after the key (WebKit's
// key press takes longer than that).
await page.evaluate(() => { const t = document.querySelector("#t")!; new MutationObserver(() => { if (t.classList.contains("active")) window.lit = true; }).observe(t, { attributes: true }); });
await page.keyboard.press("ControlOrMeta+n");
ok(await page.evaluate(() => window.chose) === "new" && await page.evaluate(() => window.lit === true), "Command-N runs the item and lights its title");
await load("platinum", bar());
await page.keyboard.press("ControlOrMeta+n");
ok(!(await page.evaluate(() => window.chose)), "without data-clio-shortcuts, Command keys stay the browser's");

// 5. Pop-up menus.
const popupHtml = `<div class="clio" style="padding:40px"><select id="p" style="width:140px" onchange="window.changed=this.value"><option>Chicago</option><option>Geneva</option><option selected>Monaco</option><option disabled>Symbol</option><option>Times</option></select></div>`;
// where the browser draws the menu (base-select), clio.js lines the current item up
await load("platinum", popupHtml);
if (await page.evaluate(() => CSS.supports("appearance", "base-select"))) {
  const [sx, sy] = await center("#p");
  await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.up();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));   // clio.js moves it in the frame that first shows it
  const shift = await page.evaluate(() => (document.querySelector("#p") as HTMLElement).style.getPropertyValue("--clio-picker-shift"));
  ok(shift === "-32px", `base-select: the picker moves up two rows to put Monaco on the button, the menu's top on the button's as in Mac OS 9 (${shift})`);
  const placed = await page.evaluate(() => { const o = document.querySelectorAll("#p option")[2].getBoundingClientRect(), r = document.querySelector("#p")!.getBoundingClientRect(); return [Math.round(o.top + o.height / 2), Math.round(r.top + r.height / 2), Math.round(o.left - r.left)]; });
  ok(Math.abs(placed[0] - placed[1]) <= 1 && Math.abs(placed[2]) <= 1, `base-select: the open picker lies over the button, Monaco on its row (${placed})`);
  await page.keyboard.press("Escape");
} else console.log(`skip 2 base-select checks (${ENGINE} has no appearance: base-select)`);
// elsewhere clio.js draws the menu (forced here by hiding base-select from it)
const noBase = `<script>{ const f = CSS.supports.bind(CSS); CSS.supports = (a, b) => (a === "appearance" && b === "base-select") ? false : f(a, b); }</script>`;
for (const era of ["system7", "platinum"]) {
  await load(era, noBase + popupHtml);
  const [sx, sy, sb] = await center("#p");
  await page.mouse.move(sx, sy); await page.mouse.down();
  const m = await page.evaluate(() => { const c = document.querySelector(".clio-popup-menu li.checked")!; const r = c.getBoundingClientRect(); return { y: r.top + r.height / 2, n: document.querySelectorAll(".clio-popup-menu li").length }; });
  ok(m.n === 5 && Math.abs(m.y - (sb.y + sb.height / 2)) <= 1, `${era}: the drawn menu lies over the button, Monaco on its row (${m.y} vs ${sb.y + sb.height / 2})`);
  const [gx, gy] = await center(".clio-popup-menu li:nth-child(2)");
  await page.mouse.move(gx, gy, { steps: 4 }); await page.mouse.up();
  await page.waitForTimeout(450);
  ok(await page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).value) === "Geneva" && await page.evaluate(() => window.changed) === "Geneva" && !(await page.$(".clio-popup-menu")), `${era}: drag and release chooses, fires change and closes`);
  // a dimmed option cannot be chosen
  await page.mouse.move(sx, sy); await page.mouse.down();
  const [dx, dy] = await center(".clio-popup-menu li.disabled"); await page.mouse.move(dx, dy, { steps: 4 }); await page.mouse.up();
  await page.waitForTimeout(450);
  ok(await page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).value) === "Geneva" && !(await page.$(".clio-popup-menu")), `${era}: a dimmed option does nothing`);
  await page.mouse.click(sx, sy);
  const open = !!(await page.$(".clio-popup-menu"));
  if (era === "platinum") {
    ok(open, "platinum: a clicked pop-up stays open");
    const [tx2, ty2] = await center(".clio-popup-menu li:nth-child(5)"); await page.mouse.move(tx2, ty2, { steps: 3 }); await page.mouse.click(tx2, ty2);
    await page.waitForTimeout(450);
    ok(await page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).value) === "Times", "platinum: then a click chooses");
  } else ok(!open, "system7: a clicked pop-up closes (the button must be held)");
}

// 6. Windows: dragged outline, collapse, zoom rects; cursors; sounds.
const win = (pos = "absolute", extra = ""): string => `<div class="window" id="w" ${extra} style="position:${pos};left:100px;top:100px;width:240px;height:160px;background:#fff"><div class="title-bar"><button class="close" aria-label="Close"></button><h1 class="title" id="title">Untitled</h1><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" id="pane">Text</div></div>`;
const erasWidths: [string, number][] = [["system7", 1], ["platinum", 2]];
for (const [era, width] of erasWidths) {
  await load(era, `<div style="background:#fff;width:800px;height:500px"></div>` + win());
  const [x, y] = await center("#title");
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 40, { steps: 4 });
  const mid = await page.evaluate(() => { const o = document.querySelector(".clio-outline") as HTMLElement; const w = document.querySelector("#w")!.getBoundingClientRect(); return o && { pad: o.style.padding, at: o.getBoundingClientRect().left, left: w.left }; });
  ok(mid && mid.pad === `${width}px` && mid.left === 100 && mid.at === 160, `${era}: dragging a title bar moves a ${width}px grey outline; the window waits (${JSON.stringify(mid)})`);
  const line = await page.screenshot({ clip: { x: 170, y: 140, width: 40, height: 1 } });
  const dark = await page.evaluate(async (b64: string) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = 1; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, 1).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] < 128) n++; return n / c.width; }, line.toString("base64"));
  ok(dark > 0.4 && dark < 0.6, `${era}: the outline is QuickDraw's grey, every other pixel inverted (${dark})`);
  await page.mouse.up();
  const after = await page.evaluate(() => { const r = document.querySelector("#w")!.getBoundingClientRect(); return [r.left, r.top, !!document.querySelector(".clio-outline")!]; });
  ok(after[0] === 160 && after[1] === 140 && !after[2], `${era}: on release the window moves there (${after})`);
  if (era !== "platinum") continue;   // the collapse box is Mac OS 8's
  // collapse box
  await page.click("#w .shade");
  ok(await page.evaluate(() => document.querySelector("#w")!.classList.contains("collapsed") && getComputedStyle(document.querySelector("#pane")!).display === "none"), `${era}: the collapse box folds the window to its title bar`);
  await page.click("#w .shade");
  ok(await page.evaluate(() => !document.querySelector("#w")!.classList.contains("collapsed")), `${era}: and unfolds it`);
  await page.dblclick("#title");
  ok(await page.evaluate(() => !document.querySelector("#w")!.classList.contains("collapsed")), `${era}: a double click on the title bar does nothing by default`);
}
await load("platinum", win("absolute", 'data-clio-shade="dblclick"'));
await page.dblclick("#title");
ok(await page.evaluate(() => document.querySelector("#w")!.classList.contains("collapsed")), 'data-clio-shade="dblclick": a double click collapses');
await load("platinum", win("static"));
{ const [x, y] = await center("#title"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y + 40, { steps: 3 });
  ok(!(await page.$(".clio-outline")), "a window in the page's flow is not dragged"); await page.mouse.up(); }
// moving a window without dragging: the move button, its keys and its menu
await load("platinum", win() + win("static").replace('id="w"', 'id="w2"').replace('id="title"', 'id="title2"').replace('id="pane"', 'id="pane2"'));
const mv = await page.evaluate(() => { const h = document.querySelector("#w .clio-move")!; return { has: !!h, name: h && h.getAttribute("aria-label"), role: h && h.tagName, staticHas: !!document.querySelector("#w2 .clio-move")!, live: document.querySelector(".clio-live")?.getAttribute("aria-live") }; });
ok(mv.has && mv.role === "BUTTON" && /Untitled/.test(mv.name ?? "") && /Arrow keys/.test(mv.name ?? "") && !mv.staticHas && mv.live === "polite", `move button: a named button on movable windows only, and a polite live region from the start (${JSON.stringify(mv)})`);
await page.focus("#w .clio-move");
ok(await page.evaluate(() => getComputedStyle(document.querySelector("#w .title-bar")!).outlineStyle) !== "none", "move button: with keyboard focus the title bar shows the ring");
const pos = () => page.evaluate(() => { const r = document.querySelector("#w")!.getBoundingClientRect(); return [r.left, r.top]; });
await page.keyboard.press("ArrowRight");
ok((await pos())[0] === 116 && await page.evaluate(() => document.querySelector(".clio-live")!.textContent) === "Untitled moved right", "move button: Right moves the window 16px and says so");
await page.keyboard.press("Shift+ArrowDown");
ok((await pos())[1] === 101, "move button: Shift moves 1px");
for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
ok((await pos())[0] === 0, "moves stay inside the page");
// the last move's announcement clears a second after it (the key presses may arrive late)
const cleared = await page.waitForFunction(() => document.querySelector(".clio-live")!.textContent === "", null, { timeout: 2500 }).then(() => true, () => false);
ok(cleared, "the announcement clears after a second");
await page.keyboard.press("Enter");
ok(await page.evaluate(() => document.querySelectorAll(".clio-move-menu [role=menuitem]").length) === 4 && await page.evaluate(() => (document.activeElement as HTMLElement).textContent) === "Move left", "move button: Return opens a menu of moves on its first item");
await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
ok((await pos())[0] === 16 && !(await page.$(".clio-move-menu")) && await page.evaluate(() => (document.activeElement as HTMLElement).classList.contains("clio-move")), "move menu: Move right moves 16px, closes and returns focus to the button");
const [mx, my] = await center("#title");
await page.mouse.click(mx, my, { button: "right" });
ok(!!(await page.$(".clio-move-menu")), "a right click on the title bar opens the move menu (no dragging needed)");
await page.keyboard.press("Escape");
ok(!(await page.$(".clio-move-menu")), "Esc closes the move menu");

// zoom rects
await load("system7", `<div id="a" style="position:absolute;left:600px;top:60px;width:32px;height:32px"></div><div id="b" style="position:absolute;left:80px;top:80px;width:300px;height:200px"></div>`);
const zr = await page.evaluate(async () => {
  const seen: number[] = []; let done = false;
  const p = clio.zoomRects(document.querySelector("#a")!, document.querySelector("#b")!).then(() => { done = true; });
  const total = document.querySelectorAll(".clio-outline").length;
  await new Promise<void>((r) => { const t0 = performance.now(); const s = () => { seen.push([...document.querySelectorAll(".clio-outline")].filter((o) => (o as HTMLElement).style.opacity === "1").length); if (!done && performance.now() - t0 < 1000) requestAnimationFrame(s); else r(); }; s(); });
  await p; return { total, most: Math.max(...seen), left: document.querySelectorAll(".clio-outline").length };
});
ok(zr.total === 8 && zr.most <= 4 && zr.most >= 3 && zr.left === 0, `zoom rects: 8 outlines, at most 4 at once, gone after (${JSON.stringify(zr)})`);
// cursors
await load("platinum", `<div class="window"><div class="window-pane"><button id="cb">OK</button><textarea id="ct"></textarea></div></div>`);
const cur = await page.evaluate(() => [getComputedStyle(document.documentElement).cursor, getComputedStyle(document.querySelector("#cb")!).cursor, getComputedStyle(document.querySelector("#ct")!).cursor]);
ok(cur[0].includes("arrow.png") && cur[1].includes("arrow.png") && cur[2].includes("ibeam.png"), "cursors: the Mac's arrow on the page and buttons, its I-beam in text");
await load("drawingboard", `<div class="window"><div class="window-pane"><button id="cb">OK</button><textarea id="ct"></textarea></div></div>`);
const curdb = await page.evaluate(() => [getComputedStyle(document.documentElement).cursor, getComputedStyle(document.querySelector("#cb")!).cursor, getComputedStyle(document.querySelector("#ct")!).cursor]);
ok(curdb[0].includes("db-arrow.png") && curdb[0].includes("0 0") && curdb[1].includes("db-arrow.png") && curdb[2].includes("ibeam.png"), `cursors: Drawing Board's own arrow (crsr 128, hot spot 0,0) on the page and buttons, its I-beam in text (${curdb.join(" | ")})`);
// The watch: the 'acur' resource's seven frames (CURS -6078..-6072), four ticks each.
await load("platinum", `<div id="busy" aria-busy="true" style="width:40px;height:40px"></div>`);
const watch = await page.evaluate(async () => {
  const el = document.querySelector("#busy") as HTMLElement, seen = new Set<string>(), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 8; i++) { seen.add(el.style.getPropertyValue("--clio-cursor-wait")); await sleep(70); }
  el.setAttribute("aria-busy", "false"); await sleep(120);
  return { frames: [...seen].filter(Boolean).length, cleared: el.style.getPropertyValue("--clio-cursor-wait") === "" };
});
ok(watch.frames >= 3 && watch.cleared, `cursors: the watch spins (7 frames, 4 ticks each) while aria-busy and stops after (${JSON.stringify(watch)})`);
// System 6.0.8's watch: the System file's six 'CURS' 258-263, not the round watch.
await load("system6", `<div id="busy6" aria-busy="true" style="width:40px;height:40px"></div>`);
const watch6 = await page.evaluate(async () => {
  const el = document.querySelector("#busy6") as HTMLElement, seen = new Set<string>(), sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 9; i++) { seen.add(el.style.getPropertyValue("--clio-cursor-wait")); await sleep(70); }
  const urls = [...seen].map((v) => (v.match(/watch6-\d\.png/) || [""])[0]).filter(Boolean);
  el.setAttribute("aria-busy", "false"); await sleep(120);
  return { frames: new Set(urls).size, cleared: el.style.getPropertyValue("--clio-cursor-wait") === "", any: urls[0] || "" };
});
ok(watch6.frames >= 3 && watch6.cleared && watch6.any.includes("watch6-"), `cursors: System 6's watch spins its six frames from the System file (${JSON.stringify(watch6)})`);
// split bar: dragging shows the split line's 3-row grey band, released it goes
await load("platinum", `<div class="window" style="position:absolute;left:40px;top:40px;width:400px;height:200px"><div class="split-view"><div class="split-bar" style="width:60px"></div></div></div>`);
const splitDrag = await page.evaluate(async () => {
  const bar = document.querySelector(".split-bar")!, r = bar.getBoundingClientRect();
  bar.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: r.left + 10, clientY: r.bottom + 20 }));
  const made = document.querySelectorAll(".clio-split-outline").length;
  window.dispatchEvent(new PointerEvent("pointermove", { clientY: r.bottom + 90 }));
  const moved = (document.querySelector(".clio-split-outline") as HTMLElement | null)?.style.top || "";
  window.dispatchEvent(new PointerEvent("pointerup", {}));
  return { made, moved, left: document.querySelectorAll(".clio-split-outline").length };
});
ok(splitDrag.made === 1 && splitDrag.left === 0 && parseInt(splitDrag.moved, 10) > 100, `split bar: dragging shows the split line's 3-row band and released it goes (${JSON.stringify(splitDrag)})`);

// sounds
await load("platinum", `<div id="host"></div>`);
const played = await page.evaluate(async () => {
  const log: string[] = []; (window as unknown as { Audio: unknown }).Audio = class { u: string; constructor(u: string) { this.u = u; } play() { log.push(this.u); return Promise.resolve(); } };
  clio.sounds.alert = "beep.wav";
  document.querySelector("#host")!.innerHTML = '<div class="alert-box">Hi</div>';
  await new Promise((r) => setTimeout(r, 50));
  const off = log.length;
  document.documentElement.setAttribute("data-clio-sounds", "");
  document.querySelector("#host")!.innerHTML = '<div class="alert-box">Again</div>';
  await new Promise((r) => setTimeout(r, 50));
  return [off, log.length];
});
ok(played[0] === 0 && played[1] === 1, `sounds: silent by default, an alert plays "alert" with data-clio-sounds (${played})`);

// insertion point: drawn by clio.js in a window's field, blinking at the measured rate
await load("system7", `<div class="window"><div class="window-pane"><input type="text" id="f1" value="Hello"><input type="text" id="f2" data-clio-caret="off" value="x"></div></div><input type="text" id="f3">`);
const caret = await page.evaluate(async () => {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const f1 = document.querySelector("#f1") as HTMLInputElement, get = () => document.querySelector(".clio-caret") as HTMLElement;
  f1.focus(); f1.setSelectionRange(5, 5); await frame();
  const on = !!get() && !get().hidden && f1.classList.contains("clio-caret-field");
  const flips: number[] = []; const mo = new MutationObserver(() => flips.push(performance.now()));
  mo.observe(get(), { attributes: true, attributeFilter: ["class"] });
  await sleep(1300); mo.disconnect();
  const gap = flips.length >= 2 ? flips[1] - flips[0] : 0;
  f1.setSelectionRange(1, 3); document.dispatchEvent(new Event("selectionchange")); await frame();
  const selection = !get() && !f1.classList.contains("clio-caret-field");
  f1.setSelectionRange(2, 2); document.dispatchEvent(new Event("selectionchange")); await frame();
  f1.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); await frame();
  const ime = !get();
  f1.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); await frame();
  const back = !!get();
  (document.querySelector("#f2") as HTMLInputElement).focus(); await frame();
  const optOut = !get();
  (document.querySelector("#f3") as HTMLInputElement).focus(); await frame();
  const outside = !get();
  return { on, flips: flips.length, gap: Math.round(gap), selection, ime, back, optOut, outside };
});
ok(caret.on && caret.flips >= 2 && caret.gap > 500 && caret.gap < 600, `insertion point: drawn in a window's field, blinking every 32 ticks (System 7) (${JSON.stringify(caret)})`);
ok(caret.selection && caret.ime && caret.back, "insertion point: the browser's caret while text is selected or an input method composes");
ok(caret.optOut && caret.outside, "insertion point: data-clio-caret=\"off\" and fields outside a window keep the browser's");
await page.emulateMedia({ reducedMotion: "reduce" });
const still = await page.evaluate(async () => {
  const f1 = document.querySelector("#f1") as HTMLInputElement; f1.focus(); f1.setSelectionRange(1, 1);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  // Placing it again writes the class too: what counts is that it never goes out.
  const c = document.querySelector(".clio-caret") as HTMLElement; let n = 0;
  const mo = new MutationObserver(() => { if (c.classList.contains("clio-caret-off")) n++; }); mo.observe(c, { attributes: true, attributeFilter: ["class"] });
  await new Promise((r) => setTimeout(r, 800)); mo.disconnect();
  return n === 0 && c.isConnected && !c.hidden && !c.classList.contains("clio-caret-off");
});
await page.emulateMedia({ reducedMotion: "no-preference" });
ok(still, "insertion point: lit and still under reduced motion");

// It stands just after the letter before it, in every era and at every width of text (an r's arm
// and a few wide letters reach under it, as they did in System 7.5.3).
// (clio.js moves it in the next frame, which can be a long one on a busy machine)
const drawn = () => page.evaluate(() => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 60)));
for (const era of ["system6", "system7", "drawingboard", "platinum", "nextstep"]) {
  await load(era, `<div class="window" style="width:300px"><div class="window-pane" style="padding:12px"><input type="text" id="t" style="width:200px"></div></div>`);
  if (era === "nextstep") await page.evaluate((href) => new Promise((done) => { const l = document.querySelector("link")!; l.onload = done; l.href = href; }), nxcss);
  const gaps: string[] = [];
  for (const word of ["Still H", "iiiii", "Hamburg", "will"]) {
    await page.fill("#t", ""); await page.focus("#t"); await page.keyboard.type(word); await drawn();
    const box = (await page.locator("#t").boundingBox())!, line = (await page.locator(".clio-caret").boundingBox())!;
    await page.evaluate(() => { document.querySelector<HTMLElement>(".clio-caret")!.style.visibility = "hidden"; });
    const shot = (await page.screenshot({ clip: { x: box.x + 4, y: box.y + 4, width: 120, height: box.height - 8 } })).toString("base64");
    const ink = await page.evaluate(async (data) => {
      const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode();
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
      const { data: p } = g.getImageData(0, 0, c.width, c.height), paper = p[(c.width - 1) * 4]!;
      let last = -1; for (let i = 0; i < p.length; i += 4) if (p[i]! < paper / 2) last = Math.max(last, (i / 4) % c.width);
      return last;
    }, shot) + box.x + 4;
    await page.evaluate(() => { document.querySelector<HTMLElement>(".clio-caret")!.style.visibility = ""; });
    gaps.push(String(line.x - ink));
  }
  const first = async (style: string) => {
    await page.evaluate((s) => { const t = document.querySelector<HTMLInputElement>("#t")!; t.style.cssText = `width:200px;${s}`; t.value = "Hill"; t.focus(); t.setSelectionRange(1, 1); }, style);
    await drawn();
    await page.evaluate(() => { document.querySelector<HTMLInputElement>("#t")!.setSelectionRange(0, 0); document.dispatchEvent(new Event("selectionchange")); }); await drawn();
    return page.evaluate(() => { const c = document.querySelector<HTMLElement>(".clio-caret"); return c && !c.hidden ? c.getBoundingClientRect().left - document.querySelector("#t")!.getBoundingClientRect().left : null; });
  };
  const starts = [await first(""), await first("border:0;padding:1px;box-shadow:none"), await first("border:0;padding:0;box-shadow:none")];
  ok(starts.join() === `${era === "nextstep" ? 5 : era === "drawingboard" ? 3 : 2},${era === "nextstep" ? "1,0" : "0,0"}`, `insertion point: at the start of a line, inside the field and off its frame (${era}: ${starts})`);
  ok(gaps.every((n) => Number(n) >= 1 && Number(n) <= 3), `insertion point: just after the letter before it (${era}: ${gaps})`);
}

// CJK (96-cjk.css): a page without CJK text loads none of the stand-ins; a Traditional Chinese
// option in a pop-up clio.js draws keeps its language, so its row gets the TC stand-in, and
// only that one is fetched.
{
  const faces = () => page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); return [...document.fonts].filter((f) => /Clio Pixel/.test(f.family) && f.status !== "unloaded").map((f) => f.family.replace(/"/g, "")).sort().join(","); });
  await load("platinum", `<div class="clio" style="padding:20px;background:#ddd"><button>OK</button><p lang="en">Hello</p></div>`);
  ok(await faces() === "", "cjk: a page without CJK text loads no stand-in");
  await load("platinum", `${noBase}<div class="clio" style="padding:20px;background:#ddd"><select id="z" style="width:116px"><option selected>Roman</option><option lang="zh-Hant">繁體中文</option></select></div>`);
  const [zx, zy] = await center("#z");
  await page.mouse.move(zx, zy); await page.mouse.down();
  const row = await page.evaluate(() => { const li = document.querySelectorAll(".clio-popup-menu li")[1] as HTMLElement | undefined; return li ? [li.lang, getComputedStyle(li).fontFamily].join("|") : ""; });
  ok(/^zh-Hant\|Taipei, "?Clio Pixel TC"?/.test(row), `cjk: the drawn pop-up's 繁體中文 row keeps zh-Hant and its stack (${row})`);
  ok(await faces() === "Clio Pixel TC", "cjk: the open menu fetches the TC stand-in and no other");
  await page.mouse.move(zx + 300, zy); await page.mouse.up();
}


// 7. Sound sets: a made-up set and alert list (tones, written here: no Apple sound is
// needed), served over HTTP. Every event clio.js tracks plays its sound once (clio:sound),
// each drag loop starts and stops, and only one runs at a time.
{
  const sdir = join(dir, "sounds"); mkdirSync(join(sdir, "set"), { recursive: true }); mkdirSync(join(sdir, "alerts"), { recursive: true });
  const wav = (n: number, rate = 22050) => { const h = Buffer.alloc(44); h.write("RIFF", 0); h.writeUInt32LE(36 + n, 4); h.write("WAVE", 8); h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate, 28); h.writeUInt16LE(1, 32); h.writeUInt16LE(8, 34); h.write("data", 36); h.writeUInt32LE(n, 40); return Buffer.concat([h, Buffer.from(Array.from({ length: n }, (_, i) => 128 + Math.round(60 * Math.sin(i / 3))))]); };
  writeFileSync(join(sdir, "set", "1.wav"), wav(200, 11127)); writeFileSync(join(sdir, "alerts", "beep.wav"), wav(300));
  const EFFECTS = { 2: "mnuo mnuc mnui mnus", 1: "wclp wcle wclx wclr wzmp wzme wzmx wzmr wcop wcoe wcox wcor uclp ucle uclx uclr uzmp uzme uzmx uzmr ucop ucoe ucox ucor wopn wcls wzmi wzmo wcol wexp wact uopn ucls uzmi uzmo ucol uexp uact dopn dlgc aopn altc pwop pwcl blno blnc", 4: "btnp btne btnx btnr dbtp dbte dbtx dbtr cbtp cbte cbtx cbtr chkp chke chkx chkr radp rade radx radr sbap sbae sbax sbar sbte sbtp slte sltp bevp beve bevx bevr laup ladp lare larx laur ladr popp pope popx popr dscp dsce dscx dscr tabp tabe tabx tabr dtuh", 8: "dthi dtdr ftrs fsel fnew fdrp fcpd fral flap dski dske fdon fdof" };
  const LOOPS = { 1: "wmov wgro umov ugro dmov amov imov slgh drag", 4: "slth sbth sbgh sbai sbad" };
  const ref = { sound: 1, file: "1.wav", gain: 0.5, loop: null };
  const man: { name: string; sounds: Record<string, unknown>; events: Record<string, unknown>; loops: Record<string, unknown> } = { name: "Test Tones", sounds: { 1: { file: "1.wav", rate: 11127.2727, loopStart: 0, loopEnd: 0 } }, events: {}, loops: {} };
  for (const [c, codes] of Object.entries(EFFECTS)) for (const k of codes.split(" ")) man.events[k] = { class: +c, play: ref };
  for (const [c, codes] of Object.entries(LOOPS)) for (const k of codes.split(" ")) man.loops[k] = { class: +c, roles: { attack: null, moving: ref, idle: ref, release: ref } };
  writeFileSync(join(sdir, "set", "manifest.json"), JSON.stringify(man));
  writeFileSync(join(sdir, "alerts", "manifest.json"), JSON.stringify({ kind: "alerts", eras: ["system7", "platinum"], list: ["Beep"], selected: "Beep", alerts: { Beep: { file: "beep.wav", rate: 22050 } } }));
  writeFileSync(join(sdir, "index.json"), JSON.stringify({ sets: [{ slug: "set", name: "Test Tones", manifest: "set/manifest.json" }], alerts: { platinum: { manifest: "alerts/manifest.json", eras: ["platinum"] } }, defaults: { platinum: "set" } }));
  const server = createServer((q, s) => {
    const f = join(root, decodeURIComponent(new URL(q.url ?? "/", "http://x").pathname));
    if (!f.startsWith(root) || !existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { "content-type": f.endsWith(".json") ? "application/json" : f.endsWith(".wav") ? "audio/wav" : f.endsWith(".css") ? "text/css" : f.endsWith(".js") ? "text/javascript" : "text/html" });
    s.end(readFileSync(f));
  });
  await new Promise<void>((r) => { server.listen(0, "127.0.0.1", () => r()); });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("the sound server has no port");
  const http = `http://127.0.0.1:${addr.port}`;
  const rel = (p: string) => p.slice(root.length).split("\\").join("/");
  async function hload(era: string, body: string) {
    const file = join(dir, `snd-${era}-${ENGINE}.html`);
    writeFileSync(file, `<!doctype html><html data-era="${era}"><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/clio.css"></head><body style="margin:20px">${body}<script src="/${process.env.CLIO_JS === "min" ? "dist/clio.min.js" : "dist/clio.js"}"></script></body></html>`);
    await page.goto(http + rel(file));
    const r = await page.evaluate(async ([s, a]) => {
      window.heard = []; document.addEventListener("clio:sound", (e) => { const d = (e as CustomEvent<{ kind?: string; code: string }>).detail; window.heard.push(d.kind === "one-shot" || d.kind === "alert" ? d.code : `${d.code}:${d.kind}`); });
      return [await clio.sounds.use(s), await clio.sounds.use(a)];
    }, [rel(join(sdir, "set", "manifest.json")), rel(join(sdir, "alerts", "manifest.json"))]);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    return r;
  }
  const heard = async () => { await page.waitForTimeout(60); return page.evaluate(() => window.heard.splice(0).join(" ")); };
  const press = async (sel: string, how: { out?: boolean; hold?: number } = {}) => {
    const [x, y, b] = await center(sel);
    await page.mouse.move(x, y); await page.mouse.down();
    if (how.out) { await page.mouse.move(x, b.y + b.height + 40); await page.mouse.move(x, y); }
    if (how.hold) await page.waitForTimeout(how.hold);
    await page.mouse.up();
  };
  const loaded = await hload("platinum", `<div class="clio" style="padding:20px;background:#ddd">
    <button id="b1">Plain</button><button id="b2" class="default">OK</button><button id="b3" data-clio-cancel>Cancel</button>
    <input type="checkbox" id="c1"><input type="radio" id="r1"><button class="bevel" id="v1">B</button>
    <button class="disclosure" id="d1" aria-expanded="false" aria-label="Show"></button>
    <div role="tablist"><button role="tab" id="t1" aria-selected="true">A</button></div>
    <span class="little-arrows" role="group"><button class="up" id="lu" aria-label="Up"></button><button class="down" id="ld" aria-label="Down"></button></span>
    <input type="range" id="sl" min="0" max="10" value="5" style="width:120px">
  </div>`);
  ok(loaded[0] && loaded[0].sounds === 1 && loaded[1] && loaded[1].sounds === 1, `sounds: a set and an alert list load and decode (${JSON.stringify(loaded)})`);
  ok(await heard() === "", "sounds: loading plays nothing");
  await press("#b1"); ok(await heard() === "btnp btnr", "sounds: a push button plays press and release once each");
  await press("#b1", { out: true }); ok(await heard() === "btnp btnx btne btnr", "sounds: leaving and re-entering a held button plays exit and enter");
  await press("#b2"); ok(await heard() === "dbtp dbtr", "sounds: the default button has its own kind");
  await press("#b3"); ok(await heard() === "cbtp cbtr", "sounds: the cancel button has its own kind");
  await press("#c1"); await press("#r1"); await press("#v1"); await press("#d1"); await press("#t1");
  ok(await heard() === "chkp chkr radp radr bevp bevr dscp dscr tabp tabr", "sounds: check box, radio button, bevel button, disclosure triangle and tab");
  await press("#lu"); await press("#ld"); ok(await heard() === "laup laur ladp ladr", "sounds: little arrows, up and down apart");
  {
    const [x, y] = await center("#sl");
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(x + i * 8, y);
    await page.mouse.up();
    const h = await heard();
    ok(/^sltp slth:loop-start .*slth:loop-stop$/.test(h) && (h.match(/slte/g) || []).length === 1, `sounds: a slider plays its press, runs its thumb loop and the end of the track once (${h})`);
  }
  await page.evaluate(() => { clio.play("ftrs"); clio.play("dtdr"); });
  ok(await heard() === "ftrs dtdr", "sounds: clio.play for the Finder's and the Drag Manager's kinds");
  await page.evaluate(() => { clio.sounds.beginDrag("drag"); clio.sounds.beginDrag("wgro"); clio.sounds.endDrag(); });
  ok(await heard() === "drag:loop-start drag:loop-stop wgro:loop-start wgro:loop-stop", "sounds: one drag loop at a time; a second ends the first");
  // dialogs, alerts, windows, balloons
  await page.evaluate(() => {
    const h = document.body;
    h.insertAdjacentHTML("beforeend", '<div class="modal-dialog" id="dg">Dialog</div>');
  });
  ok(await heard() === "dopn", "sounds: a dialog appearing plays dopn");
  await page.evaluate(() => document.querySelector("#dg")!.remove());
  ok(await heard() === "dlgc", "sounds: and closing plays dlgc");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div class="alert-box" id="al">Alert</div>'));
  { const h = await heard(); ok(h === "alert aopn", `sounds: an alert plays the era's alert sound and aopn (${h})`); }
  await page.evaluate(() => { (document.querySelector("#al") as HTMLElement).hidden = true; });
  { const h = await heard(); ok(h === "altc", `sounds: hiding the alert plays altc (${h})`); }
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div class="balloon" id="bl">Help</div>'));
  await page.evaluate(() => document.querySelector("#bl")!.remove());
  ok(await heard() === "blno blnc", "sounds: a balloon shown and hidden");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<dialog id="dd">Native</dialog>'));
  await page.evaluate(() => (document.querySelector("#dd") as HTMLDialogElement).show()); await page.evaluate(() => (document.querySelector("#dd") as HTMLDialogElement).close());
  ok(await heard() === "dopn dlgc", "sounds: <dialog> open and close");
  // windows: open, activate, close box, collapse, drag, close
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", `<div class="window inactive" id="w" style="position:absolute;left:300px;top:200px;width:220px"><div class="title-bar"><button class="close" aria-label="Close"></button><h1 class="title">Doc</h1><button class="shade" aria-label="Collapse"></button></div><div class="window-pane" style="height:60px"></div></div>`));
  ok(await heard() === "wopn", "sounds: a window appearing plays wopn");
  await page.evaluate(() => document.querySelector("#w")!.classList.remove("inactive"));
  ok(await heard() === "wact", "sounds: a window losing .inactive plays wact");
  await press("#w .close"); ok(await heard() === "wclp wclr", "sounds: the close box");
  await press("#w .shade"); ok(await heard() === "wcop wcor wcol", "sounds: the collapse box, then the window collapses");
  await press("#w .shade"); ok(await heard() === "wcop wcor wexp", "sounds: and expands");
  {
    const [x, y] = await center("#w .title");
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 5; i++) await page.mouse.move(x + i * 10, y + i * 5);
    await page.mouse.up();
    ok(await heard() === "wmov:loop-start wmov:loop-stop", "sounds: dragging a window starts and stops its drag loop");
  }
  await page.evaluate(() => { document.querySelector("#w")!.classList.add("utility"); });
  { const [x, y] = await center("#w .title"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 20, y + 10); await page.mouse.up(); }
  ok(await heard() === "umov:loop-start umov:loop-stop", "sounds: a utility window has its own drag loop");
  await page.evaluate(() => document.querySelector("#w")!.remove());
  ok(await heard() === "ucls", "sounds: closing a utility window plays ucls");
  // menus and pop-ups
  await hload("platinum", `<ul class="menu-bar" role="menubar" style="position:relative"><li><button>File</button><ul class="menu" role="menu"><li id="m1"><button>New</button></li><li id="m2"><button>Open</button></li></ul></li></ul>
    <div style="height:120px"></div><select id="sel" style="width:120px"><option>One</option><option>Two</option></select>
    <div class="clio-scroll" id="sc" style="width:200px;height:150px;overflow:scroll;background:#fff"><div style="width:800px;height:2000px"></div></div>`);
  {
    const [x, y] = await center(".menu-bar > li > button");
    await page.mouse.move(x, y); await page.mouse.down();
    const [ix, iy] = await center("#m1"); await page.mouse.move(ix, iy);
    const [jx, jy] = await center("#m2"); await page.mouse.move(jx, jy);
    await page.mouse.up(); await page.waitForTimeout(250);
    { const h = await heard(); ok(h === "mnuo mnui mnui mnus", `sounds: a menu opens, each item lights and the chosen one sounds; no close sound after a choice (${h})`); }
    await page.waitForFunction(() => !document.querySelector(".menu-bar > li.open")!);   // the chosen item's blink is over
    await page.evaluate(() => window.heard.splice(0));
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 300, y + 300); await page.mouse.up();
    { const h = await heard(); ok(h === "mnuo mnuc", `sounds: a menu let go of plays its close (${h})`); }
  }
  if (!(await page.evaluate(() => document.documentElement.hasAttribute("data-clio-popups") && getComputedStyle(document.querySelector("#sel")!).appearance === "base-select"))) {
    const [x, y] = await center("#sel");
    await page.mouse.move(x, y); await page.mouse.down();
    const [px2, py2] = await center(".clio-popup-menu li:nth-child(2)");
    await page.mouse.move(px2, py2); await page.mouse.up(); await page.waitForTimeout(250);
    const h = await heard();
    ok(/^popp( mnui)+ mnus$/.test(h), `sounds: a pop-up presses, lights its items and chooses (${h})`);
  } else passed++;
  {
    const arrow = async (sel: string, hold: number) => { const [x, y] = await center(sel); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(hold); await page.mouse.up(); };
    await arrow("#sc .clio-sb-v .clio-sb-inc", 30);
    ok(await heard() === "sbap sbar", "sounds: a scroll arrow clicked");
    await arrow("#sc .clio-sb-v .clio-sb-inc", 400);
    ok(await heard() === "sbap sbai:loop-start sbai:loop-stop sbar", "sounds: a scroll arrow held runs its loop");
    const b = await page.locator("#sc .clio-sb-v").boundingBox();
    if (!b) throw new Error("#sc .clio-sb-v has no box");
    await page.mouse.move(b.x + b.width / 2, b.y + b.height - 30); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up();
    const h = await heard();
    ok(/^sbtp( sbte)?$/.test(h), `sounds: the lane pages (${h})`);
    const [tx, ty] = await center("#sc .clio-sb-v .clio-sb-thumb");
    await page.mouse.move(tx, ty); await page.mouse.down(); await page.mouse.move(tx, ty + 20); await page.mouse.move(tx, ty + 30); await page.mouse.up();
    ok(await heard() === "sbth:loop-start sbth:loop-stop", "sounds: Platinum's live scroll box runs sbth");
  }
  // classes, mute, eras
  await page.evaluate(() => document.documentElement.setAttribute("data-clio-sounds", "menus"));
  await page.evaluate(() => { clio.play("btnp"); clio.play("mnuo"); });
  ok(await heard() === "mnuo", 'sounds: data-clio-sounds="menus" keeps only the menu class');
  await page.evaluate(() => { document.documentElement.setAttribute("data-clio-sounds", "none"); clio.play("mnuo"); document.documentElement.removeAttribute("data-clio-sounds"); clio.sounds.muted = true; clio.play("mnuo"); clio.sounds.muted = false; clio.play("mnuo"); });
  ok(await heard() === "mnuo", 'sounds: "none" and clio.sounds.muted silence the page');
  await hload("system7", `<div class="clio"><button id="b">OK</button></div>`);
  await press("#b");
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend", '<div class="alert-box">Alert</div>'));
  { const h = await heard(); ok(h === "alert", `sounds: System 7 has no interface sounds, only its alert sound (${h})`); }
  // The Appearance-style panel (packages/core/src/sounds-panel/clio-sounds-panel.ts): off until chosen, remembered.
  {
    const file = join(dir, `panel-${ENGINE}.html`);
    writeFileSync(file, `<!doctype html><html data-era="platinum"><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/clio.css"></head><body style="margin:20px"><div class="clio"><div id="panel"></div><button id="pb">OK</button></div><script src="/dist/clio.js"></script><script src="/dist/clio-sounds-panel.js"></script><script>window.panel = clioSoundsPanel(document.querySelector("#panel"), { base: "${rel(sdir)}/" }); window.heard = []; document.addEventListener("clio:sound", (e) => window.heard.push(e.detail.code));</script></body></html>`);
    const fetched: string[] = []; const onReq = (r: Request) => { if (/manifest\.json|\.wav/.test(r.url())) fetched.push(r.url()); };
    await page.goto(http + rel(file));
    await page.evaluate(() => localStorage.clear());
    page.on("request", onReq);
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll("#panel select option").length >= 2);
    const first = await page.evaluate(() => ({ track: (document.querySelector("#panel select") as HTMLSelectElement).value, boxes: [...document.querySelectorAll("#panel input[type=checkbox]")].map((c) => (c as HTMLInputElement).checked) }));
    await press("#pb");
    ok(/none/i.test(first.track) && first.boxes.length === 4 && first.boxes.every(Boolean) && fetched.length === 0 && (await page.evaluate(() => window.heard.length)) === 0, `panel: starts on None with all four classes, loads nothing and plays nothing (${JSON.stringify(first)}, fetched ${fetched.length})`);
    await page.selectOption("#panel select", { label: "Test Tones" });
    await page.waitForFunction(() => clio.sounds.loaded.sets.length === 1 && clio.sounds.loaded.alerts.length === 1, null, { timeout: 5000 }).catch(() => {});
    await press("#pb");
    ok((await page.evaluate(() => window.heard.splice(0).join(" "))) === "btnp btnr", "panel: choosing a sound track loads it and the button sounds");
    for (const c of await page.$$("#panel input[type=checkbox]")) await c.click();
    ok(await page.evaluate(() => document.documentElement.getAttribute("data-clio-sounds")) === "none", 'panel: all four classes unchecked sets data-clio-sounds="none"');
    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll("#panel select option").length >= 2);
    await page.waitForFunction(() => clio.sounds.loaded.sets.length === 1, null, { timeout: 5000 }).catch(() => {});
    const back = await page.evaluate(() => ({ track: (document.querySelector("#panel select") as HTMLSelectElement).value, attr: document.documentElement.getAttribute("data-clio-sounds"), sets: clio.sounds.loaded.sets.length }));
    ok(back.track === "set" && back.attr === "none" && back.sets === 1, `panel: the choice is remembered across a reload (${JSON.stringify(back)})`);
    await page.selectOption("#panel select", { index: 0 });
    await page.evaluate(() => { for (const c of document.querySelectorAll("#panel input[type=checkbox]")) (c as HTMLElement).click(); });
    await press("#pb");
    ok(await page.evaluate(() => clio.sounds.muted && window.heard.length === 0), "panel: None again mutes the page");
    await page.evaluate(() => window.panel.destroy());
    ok(await page.evaluate(() => !document.querySelector("#panel select")), "panel: destroy() removes it");
    page.off("request", onReq);
  }
  server.close();
}

// NeXTSTEP (dist/clio.nextstep.css, its own file). The same markup as the Classic eras.
async function loadNx(body: string): Promise<void> {
  const file = join(dir, `nextstep-${ENGINE}.html`);
  writeFileSync(file, `<!doctype html><html data-era="nextstep"><head><meta charset="utf-8"><link rel="stylesheet" href="${nxcss}"></head><body style="margin:20px">${body}<script src="${js}"></script></body></html>`);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const nxMenu = `<ul class="menu-bar" role="menubar" aria-label="Workspace" id="bar">
  <li role="none"><button role="menuitem" aria-haspopup="true" id="t-info">Info</button><ul class="menu" role="menu" aria-label="Info"><li role="none"><button role="menuitem" id="i-panel">Info Panel...</button></li><li role="none"><button role="menuitem" aria-disabled="true" id="i-legal">Legal...</button></li></ul></li>
  <li role="none"><button role="menuitem" aria-haspopup="true" id="t-file">File</button><ul class="menu" role="menu" aria-label="File"><li role="none"><button role="menuitem" id="f-open">Open</button></li><li role="none"><button role="menuitem" id="f-close">Close</button></li></ul></li>
  <li role="none"><button role="menuitem" id="t-hide">Hide <kbd>h</kbd></button></li>
</ul>`;
const nxShown = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).display !== "none");
const nxFocused = () => page.evaluate(() => (document.activeElement as HTMLElement) && (document.activeElement as HTMLElement).id);

// nx1. The main menu is a column: Up and Down move between titles, Right opens a submenu on
// its first item, Left comes back to the title; the bar says it is vertical.
await loadNx(nxMenu);
ok(await page.evaluate(() => document.querySelector("#bar")!.getAttribute("aria-orientation")) === "vertical", "nextstep: the main menu is aria-orientation=vertical");
await page.focus("#t-info");
await page.keyboard.press("ArrowDown");
ok(await nxFocused() === "t-file", `nextstep: Down moves to the next title (${await nxFocused()})`);
await page.keyboard.press("ArrowUp");
ok(await nxFocused() === "t-info", "nextstep: Up moves back");
await page.keyboard.press("ArrowRight");
ok(await nxFocused() === "i-panel" && await nxShown("#t-info + .menu"), "nextstep: Right opens the submenu on its first item");
await page.keyboard.press("ArrowLeft");
ok(await nxFocused() === "t-info" && !(await page.locator("#t-info").evaluate((t) => t.parentElement!.classList.contains("open"))), "nextstep: Left closes it and returns to its title");
await page.focus("#t-hide"); await page.keyboard.press("ArrowDown");
ok(await nxFocused() === "t-info", "nextstep: Down wraps from the last title to the first");
// the Classic bars stay horizontal
await load("system6", nxMenu);
ok(!(await page.evaluate(() => document.querySelector("#bar")!.hasAttribute("aria-orientation"))), "system6: the menu bar keeps no orientation");
await page.focus("#t-info"); await page.keyboard.press("ArrowRight");
ok(await nxFocused() === "t-file", "system6: Right still moves to the next title");

// nx2. A clicked title keeps its submenu up (sticky); a dimmed item does not light; the
// submenu hangs level with the main menu's top.
await loadNx(nxMenu);
{
  const [x, y] = await center("#t-file");
  await page.mouse.click(x, y);
  ok(await nxShown("#t-file + .menu"), "nextstep: a clicked title keeps its submenu up");
  const top = await page.evaluate(() => [document.querySelector("#bar")!.getBoundingClientRect().top, document.querySelector("#t-file + .menu")!.getBoundingClientRect().top]);
  ok(top[0] === top[1], `nextstep: the submenu hangs level with the menu's top (${top})`);
  await page.mouse.click(700, 500);
  await page.locator("#t-info").click();
  const li = page.locator("#i-legal").locator("..");
  const idle = await li.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.locator("#i-legal").hover();
  ok(await li.evaluate((el) => getComputedStyle(el).backgroundColor) === idle, "nextstep: a dimmed item does not light under the pointer");
}

// nx2b. No check marks in NeXT menus (a checked item's mark used to land on another row).
await loadNx(`<ul class="menu" role="menu" aria-label="View"><li role="none"><button role="menuitemcheckbox" aria-checked="true" id="chk">Show</button></li></ul>`);
ok(await page.evaluate(() => getComputedStyle(document.querySelector("#chk")!, "::before").content) === "none", "nextstep: a checked menu item draws no check mark");

// nx3. Windows: miniaturize left, close right; a zoom box means the resize bar; the return
// mark only in the key window.
await loadNx(`<div class="window" id="w" style="width:300px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Doc</h2><button class="resize" aria-label="Zoom"></button><button class="shade" aria-label="Miniaturize"></button></div><div class="window-pane" style="height:60px"><button class="default" id="ok">OK</button></div></div>
<div class="window inactive" id="w2" style="width:300px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">Panel</h2></div><div class="window-pane" style="height:60px"><button class="default" id="ok2">OK</button></div></div>`);
{
  const r = await page.evaluate(() => { const b = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return { win: b("#w"), close: b("#w .close"), mini: b("#w .shade"), zoom: getComputedStyle(document.querySelector("#w .resize")!).display }; });
  ok(r.mini.left - r.win.left < 10 && r.win.right - r.close.right < 10, `nextstep: miniaturize at the left, close at the right (${Math.round(r.mini.left - r.win.left)}, ${Math.round(r.win.right - r.close.right)})`);
  ok(r.zoom === "none", "nextstep: the zoom box is not drawn");
  const bar = (sel: string) => page.evaluate((s) => { const c = getComputedStyle(document.querySelector(s)!, "::after"); return c.content !== "none" ? parseFloat(c.height) : 0; }, sel);
  ok(await bar("#w") === 8 && await bar("#w2") === 0, "nextstep: a window with a zoom box has the 8-row resize bar, one without has none");
  const mark = (sel: string) => page.evaluate((s) => getComputedStyle(document.querySelector(s)!, "::after").content, sel);
  ok(await mark("#ok") !== "none" && await mark("#ok2") === "none", "nextstep: the return mark shows in the key window only");
}

// nx4. clio.js's scrollers: the vertical one on the left with both arrows at its bottom, the
// horizontal one with both at its left; a held arrow draws its held art and scrolls.
await loadNx(`<div class="clio-scroll" id="s" style="width:200px;height:150px;overflow:scroll;background:#aaa"><div style="width:800px;height:2000px"></div></div>`);
{
  const g = await page.evaluate(() => {
    const b = (s: string) => document.querySelector(s)!.getBoundingClientRect(), host = b("#s");
    return { host, v: b("#s .clio-sb-v"), up: b("#s .clio-sb-v > .clio-sb-dec"), dn: b("#s .clio-sb-v > .clio-sb-inc"), lt: b("#s .clio-sb-h > .clio-sb-dec"), rt: b("#s .clio-sb-h > .clio-sb-inc"), hbar: b("#s .clio-sb-h") };
  });
  ok(Math.round(g.v.left) === Math.round(g.host.left), `nextstep: the vertical scroller is at the left (${Math.round(g.v.left - g.host.left)})`);
  ok(g.up.bottom <= g.dn.top + 1 && g.v.bottom - g.dn.bottom < 2 && g.up.top - g.v.top > 40, "nextstep: both vertical arrows at the bottom, up above down");
  ok(g.lt.left - g.hbar.left < 2 && g.rt.left - g.lt.right < 2 && g.hbar.right - g.rt.right > 40, "nextstep: both horizontal arrows at the left, left before right");
  const [x, y] = [g.dn.left + g.dn.width / 2, g.dn.top + g.dn.height / 2];
  const before = await page.evaluate(() => document.querySelector("#s")!.scrollTop);
  await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(60);
  const held = await page.locator("#s .clio-sb-v > .clio-sb-inc").evaluate((el) => [el.classList.contains("clio-held"), getComputedStyle(el).backgroundImage]) as [boolean, string];
  const idleArt = await page.evaluate(() => getComputedStyle(document.querySelector("#s .clio-sb-v > .clio-sb-dec")!).backgroundImage);
  ok(held[0] && held[1] !== idleArt && held[1].includes("svg"), "nextstep: a held arrow draws its held art");
  await page.mouse.up();
  ok(await page.evaluate(() => document.querySelector("#s")!.scrollTop) > before, "nextstep: the held arrow scrolled");
}

// nx5. The 2-bit switch turns the workspace flat #555555; the colour NeXT's stays #555577.
await loadNx(`<div class="desktop" id="c" style="min-height:10px"></div><div class="desktop" id="m" data-clio-depth="2bit" style="min-height:10px"></div>`);
ok(await page.evaluate(() => [getComputedStyle(document.querySelector("#c")!).backgroundColor, getComputedStyle(document.querySelector("#m")!).backgroundColor].join()) === "rgb(85, 85, 119),rgb(85, 85, 85)", "nextstep: data-clio-depth=2bit gives the 2-bit workspace");

// nx6. NeXT's own cursors: the arrow on the page, the I-beam in a field.
await loadNx(`<div class="window" style="width:200px"><div class="window-pane"><input type="text" id="f"></div></div>`);
{
  const art = ["nx-arrow", "nx-ibeam"].map((n) => readFileSync(join(root, `art/cursors/${n}.png`), "base64"));   // clio.nextstep.css carries its token art inline
  ok(await page.evaluate(([arrow, ibeam]) => getComputedStyle(document.documentElement).cursor.includes(arrow) && getComputedStyle(document.querySelector("#f")!).cursor.includes(ibeam), art), "nextstep: the arrow and the I-beam are NeXT's");
}

// nx7. Chinese, Japanese and Korean keep NeXTSTEP's rows: Helvetica leads, the ideographs
// fall to the language's stand-in.
{
  const rowsOf = (lang: string, words: string[]) => `<div lang="${lang}" class="nxl"><ul class="menu-bar" role="menubar" aria-label="${words[0]}"><li role="none"><button role="menuitem" aria-haspopup="true">${words[1]}</button></li></ul><div class="window" style="width:200px"><div class="title-bar"><h2 class="title">${words[2]}</h2></div><div class="window-pane"><button>${words[3]}</button></div></div></div>`;
  await loadNx(rowsOf("en", ["Workspace", "Info", "File Viewer", "OK"]) + rowsOf("zh-Hant", ["工作區", "資訊", "檔案瀏覽器", "好"]) + rowsOf("ja", ["ワーク", "情報", "ファイル", "了解"]) + rowsOf("ko", ["작업", "정보", "파일", "확인"]));
  await page.evaluate(() => document.fonts.ready);
  const rows = await page.evaluate(() => [...document.querySelectorAll(".nxl")].map((d) => [".menu-bar > li", ".title-bar", ".window-pane button"].map((s) => Math.round(d.querySelector(s)!.getBoundingClientRect().height)).join("/") + "/" + getComputedStyle(d.querySelector("button")!).fontFamily.split(",")[0].trim()));
  ok(new Set(rows).size === 1 && rows[0] === "20/22/24/Helvetica", `nextstep: CJK keeps the rows and Helvetica leads (${rows.join(" ")})`);
}

// w1. In a modal dialog clio.js draws inside the top layer: the insertion point, the split
// bar's band and the dragged outline show, and the dialog goes where it is dragged.
{
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))));
  const at = (sel: string) => page.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width) }; });
  const drag = async (sel: string, dx: number, dy: number, during?: () => Promise<unknown>) => {
    const b = await at(sel); await page.mouse.move(b.x + 60, b.y + 8); await page.mouse.down(); await page.mouse.move(b.x + 60 + dx, b.y + 8 + dy);
    const seen = during && await during(); await page.mouse.up(); await settle(); return seen;
  };
  const size = async (width: number, height: number) => { await page.setViewportSize({ width, height }); await settle(); };
  const win = (style: string, inner = "text", tag = "div") => `<${tag} class="window movable-modal" id="w" style="${style}"><div class="title-bar"><h2 class="title">Doc</h2></div><div class="window-pane">${inner}</div></${tag}>`;

  await load("platinum", win("width:300px", `<div class="split-view" style="height:60px"><div class="split-bar"></div></div><input id="f" value="abc">`, "dialog"));
  await page.evaluate(() => { document.querySelector<HTMLDialogElement>("#w")!.showModal(); document.querySelector<HTMLInputElement>("#f")!.focus(); }); await settle();
  ok(await page.evaluate(() => { const c = document.querySelector(".clio-caret"), f = document.querySelector("#f")!.getBoundingClientRect(), r = c?.getBoundingClientRect(); return !!c?.closest("dialog") && r!.left > f.left && r!.right < f.right && r!.top >= f.top && r!.bottom <= f.bottom; }), "modal dialog: the insertion point is drawn in the dialog's field");
  const opened = await at("#w");
  const outline = await drag("#w", 100, 90, () => page.evaluate(() => document.querySelector(".clio-outline")!.matches("dialog :popover-open")));
  const moved = await at("#w");
  ok(outline && moved.x === opened.x + 100 && moved.y === opened.y + 90, `modal dialog: dragged by 100,90 under its outline it lands there (${JSON.stringify([opened, moved])})`);
  await drag("#w", -250, -150);
  const back = await at("#w");
  ok(back.x === opened.x - 150 && back.y === opened.y - 60, `modal dialog: it can go left of and above where it opened (${JSON.stringify(back)})`);
  const [sx, sy] = await center(".split-bar");
  await page.evaluate(() => document.addEventListener("pointerdown", (e) => { window.heldPointer = e.pointerId; }, true));   // the mouse is 1 in Chromium, 0 in Firefox
  await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx, sy + 20);
  ok(await page.evaluate(() => !!document.querySelector("dialog .clio-split-outline")), "modal dialog: the split bar's band is drawn in the dialog");
  await page.evaluate(() => document.dispatchEvent(new PointerEvent("pointercancel", { pointerId: window.heldPointer, bubbles: true })));
  ok(!(await page.$(".clio-split-outline")), "split bar: a cancelled drag takes its band away"); await page.mouse.up();
  await page.locator(".clio-move").focus(); await page.keyboard.press("ArrowRight"); await settle();
  ok((await at("#w")).x === back.x + 16, "modal dialog: the arrow keys move it");
  await page.evaluate(() => document.querySelector<HTMLDialogElement>("#w")!.close()); await settle();
  await page.evaluate(() => document.querySelector<HTMLDialogElement>("#w")!.showModal()); await settle();
  ok((await at("#w")).x === opened.x && !await page.evaluate(() => document.activeElement!.matches(".clio-move")), "modal dialog: it opens in the middle again, focus on its own first control");

  // w2. A resize moves only a window that no longer fits.
  await load("system7", `<div style="height:3000px"></div>${win("position:absolute;top:2000px;left:50px;width:200px")}`);
  await size(810, 590);
  ok((await at("#w")).y === 2000, "resize: a window far down a long page stays there");
  await page.evaluate(() => scrollTo(0, 1900)); await drag("#w", 20, 20);
  ok((await at("#w")).y === 120, "a window far down a long page is dragged from where it is");
  await load("system7", win("position:absolute;top:50px;right:40px;width:300px"));
  await size(700, 590); const narrow = await at("#w"); await size(800, 600);
  ok(narrow.x === 360 && (await at("#w")).x === 460, "resize: a window placed from the right keeps to its edge");
  await page.evaluate(() => { document.querySelector<HTMLElement>("#w")!.style.display = "none"; }); await size(700, 600);
  await page.evaluate(() => { document.querySelector<HTMLElement>("#w")!.style.display = ""; });
  ok((await at("#w")).x === 360, "resize: a hidden window keeps its place");
  await size(800, 600);
  await load("system7", win("position:absolute;top:50px;left:450px;width:300px"));
  await size(600, 600);
  ok((await at("#w")).x === 300, "resize: a window the smaller page cuts off is brought back");
  await size(800, 600);
  await load("system7", win("position:absolute;top:50px;left:50%;transform:translateX(-50%);width:300px"));
  await drag("#w", 240, 0);
  ok((await at("#w")).x === 490, "a window centred with a transform follows the pointer to the page's edge");
}

// w3. Scroll bars outlive a change of content, stand right in right-to-left text, and let go
// of a host that leaves the page.
{
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const lines = "<p style=\"width:400px\">line</p>".repeat(30);
  const inside = () => page.evaluate(() => { const h = document.querySelector("#s")!.getBoundingClientRect(); return [...document.querySelectorAll("#s .clio-sb, #s .clio-sb-thumb")].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return r.left >= h.left && r.right <= h.right && r.top >= h.top && r.bottom <= h.bottom; }); });
  for (const [dir, x] of [["ltr", 300], ["rtl", -300]] as const) {
    await load("platinum", `<div dir="${dir}"><div class="clio-scroll" id="s" style="width:200px;height:150px;overflow:auto;padding:10px;border:1px solid">${lines}</div></div>`);
    await page.evaluate((l) => { document.querySelector("#s")!.innerHTML = l; }, lines); await frame();
    ok((await inside()).join() === "true,true,true,true", `${dir}: both scroll bars stand in the scroller, after its content was replaced too (${await inside()})`);
    await page.evaluate((x) => { document.querySelector("#s")!.scrollLeft = x; }, x); await frame();
    const [hx, hy] = await center("#s .clio-sb-h > .clio-sb-thumb"), mid = (await center("#s .clio-sb-h"))[0];
    ok((await inside()).every(Boolean) && (dir === "ltr" ? hx > mid : hx < mid), `${dir}: scrolled, the bars stay and the box is at its end`);
    await page.mouse.move(hx, hy); await page.mouse.down(); await page.mouse.move(dir === "ltr" ? 0 : 800, hy); await page.mouse.up(); await frame();
    ok(await page.evaluate(() => document.querySelector("#s")!.scrollLeft) === 0, `${dir}: the box dragged back scrolls to the start`);
  }
  const [ax, ay] = await center("#s .clio-sb-v > .clio-sb-inc");
  await page.mouse.move(ax, ay); await page.mouse.down(); await page.waitForTimeout(300);
  const steps = await page.evaluate(async () => {
    const s = document.querySelector("#s") as HTMLElement & { n: number }, home = s.parentElement!, by = s.scrollBy.bind(s) as (o?: ScrollToOptions) => void;
    s.n = 0; s.scrollBy = ((o?: ScrollToOptions) => { s.n++; by(o); }) as typeof s.scrollBy;
    s.remove(); await new Promise((r) => setTimeout(r, 300));
    const out = { n: s.n, let: !s.classList.contains("clio-sb-host") && !s.querySelector(".clio-sb-anchor") };
    home.append(s); await new Promise((r) => setTimeout(r, 100));
    return { ...out, back: s.classList.contains("clio-sb-host") };
  });
  await page.mouse.up();
  ok(steps.n === 0 && steps.let && steps.back, `a scroller taken out of the page lets go of its held arrow and its bars, and gets them back (${JSON.stringify(steps)})`);
}

// w4. The insertion point keeps to where typing happens, and typing measures no buttons.
{
  await load("platinum", `<div class="window" style="width:300px"><div class="window-pane" id="s" style="height:80px"><input id="a" value="123"><input id="b" value="123" style="text-align:right"><input id="c" dir="rtl" value="שלום"><p style="height:300px"></p></div></div><button>One</button>`);
  const drawn = async (id: string) => { await page.evaluate((id) => { const f = document.querySelector<HTMLInputElement>(id)!; f.focus(); f.setSelectionRange(9, 9); document.querySelector("#s")!.scrollTop = 0; }, id); await page.waitForTimeout(60); return page.evaluate(() => { const c = document.querySelector(".clio-caret") as HTMLElement; return !!c && !c.hidden; }); };
  ok([await drawn("#b"), await drawn("#c"), await drawn("#a")].join() === "false,false,true", "insertion point: right-aligned and right-to-left fields keep the browser's");
  const measured = await page.evaluate(() => { const w = window as unknown as { n: number }, was = Range.prototype.getBoundingClientRect; w.n = 0; Range.prototype.getBoundingClientRect = function () { w.n++; return was.call(this); }; return w.n; });
  await page.keyboard.type("4567", { delay: 40 }); await page.waitForTimeout(60);
  ok(measured === 0 && await page.evaluate(() => (window as unknown as { n: number }).n) === 0, "typing in a window's field centres no labels again");
  const cut = await page.evaluate(async () => {
    const s = document.querySelector("#s")!, c = document.querySelector(".clio-caret") as HTMLElement, out: boolean[] = [];
    for (const y of [12, 60]) { s.scrollTop = y; await new Promise((r) => setTimeout(r, 80)); out.push(!!c.hidden || c.getBoundingClientRect().top >= s.getBoundingClientRect().top); }
    return [...out, !!c.hidden];
  });
  ok(cut.every(Boolean), `insertion point: scrolled out of a pane it does not show over the window (${cut})`);
}

// w5. A menu bar whose titles change keeps one Tab stop.
await load("platinum", `<ul class="menu-bar" role="menubar" id="m"><li role="none"><button role="menuitem">File</button></li><li role="none"><button role="menuitem">Edit</button></li></ul>`);
{
  const stops = () => page.evaluate(() => new Promise<string>((r) => setTimeout(() => r([...document.querySelectorAll<HTMLElement>("#m button")].map((b) => b.tabIndex).join()), 0)));
  await page.evaluate(() => document.querySelector("#m > li")!.remove());
  const removed = await stops();
  await page.evaluate(() => document.querySelector("#m")!.insertAdjacentHTML("beforeend", `<li role="none"><button role="menuitem">View</button></li>`));
  ok(removed === "0" && await stops() === "0,-1", `menu bar: titles removed and added leave one Tab stop (${removed})`);
}

// w6. The spinning watch follows the era: a busy element's own, and a switch while it spins.
await load("platinum", `<div aria-busy="true" id="p">a</div><div data-era="system6"><div aria-busy="true" id="q">b</div></div>`);
{
  const eras = () => page.evaluate(() => ["#p", "#q"].map((s) => (document.querySelector<HTMLElement>(s)!.style.getPropertyValue("--clio-cursor-wait").match(/watch6?(?=-\d\.png)/) || [""])[0]).join());
  await page.waitForTimeout(150); const first = await eras();
  await page.evaluate(() => document.documentElement.setAttribute("data-era", "system6")); await page.waitForTimeout(150);
  ok(first === "watch,watch6" && await eras() === "watch6,watch6", `cursors: each busy element spins its own era's watch, after an era switch too (${first})`);
}

// 8. Menus, pop-ups, dialogs and tabs a page can break: keys that belong to something else,
// menus longer than the window or past its edge, options that change while the menu is open.
{
  const focusId = () => page.evaluate(() => (document.activeElement as HTMLElement).id);
  const value = () => page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).value);
  const popupOpen = () => page.evaluate(() => !!document.querySelector(".clio-popup-menu"));
  const click = async (sel: string) => { const [x, y] = await center(sel); await page.mouse.click(x, y); };
  const isMac = await page.evaluate(() => /^Mac/.test(navigator.platform));

  // dialog keys
  const dialog = `<dialog id="dlg"><div hidden><button class="default" onclick="window.got='hidden'">Next</button></div><input id="f"><select id="p"><option>One</option><option>Two</option></select><button data-clio-cancel onclick="window.got='cancel';this.closest('dialog').close()">Cancel</button><button class="default" onclick="window.got='ok';window.runs=(window.runs||0)+1">OK</button></dialog>`;
  await load("platinum", dialog);
  await page.evaluate(() => (document.querySelector("#dlg") as HTMLDialogElement).showModal());
  if (await page.evaluate(() => CSS.supports("appearance", "base-select"))) {
    await page.focus("#p"); await page.keyboard.press("Space"); await page.waitForTimeout(50);
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    ok(await page.evaluate(() => (document.querySelector("#dlg") as HTMLDialogElement).open && !document.querySelector("select:open")), "dialog: Esc in an open pop-up closes only the pop-up");
  }
  await page.focus("#f");
  await page.evaluate(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))); await page.waitForTimeout(200);
  ok(!(await page.evaluate(() => window.got)), "dialog: the Return that ends an input method's composition presses nothing");
  await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await page.waitForTimeout(250);
  ok(await page.evaluate(() => window.got === "ok" && window.runs === 1), `dialog: two quick Returns press the visible default button once (${await page.evaluate(() => `${window.got} ${window.runs}`)})`);
  // a pop-up clio.js draws in a modal dialog lies over it and takes the click
  await load("platinum", noBase + dialog);
  await page.evaluate(() => (document.querySelector("#dlg") as HTMLDialogElement).showModal());
  await click("#p"); await click(".clio-popup-menu > li:nth-child(2)"); await page.waitForTimeout(450);
  ok(await value() === "Two", "dialog: a drawn pop-up in a modal dialog can be chosen from");

  // a dimmed control is not tracked
  await load("platinum", `<button id="b" aria-disabled="true">OK</button>`);
  { const [x, y] = await center("#b"); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 200, y); }
  ok(!(await page.evaluate(() => document.querySelector("#b")!.hasAttribute("data-clio-off"))), "an aria-disabled button is not tracked");
  await page.mouse.up();

  // Ctrl on a Mac is not Command; titles that come and go leave the bar one Tab stop
  await load("platinum", bar("data-clio-shortcuts") + '<textarea id="ta"></textarea>');
  await page.focus("#ta"); await page.keyboard.press(isMac ? "Control+n" : "Meta+n");
  ok(!(await page.evaluate(() => window.chose)), "Ctrl-N on a Mac (Meta-N elsewhere) does not run the Command-N item");
  const stops = await page.evaluate(async () => {
    const b = document.querySelector(".menu-bar")!, out: string[] = [], tick = () => new Promise((r) => setTimeout(r));
    const note = async () => { await tick(); out.push([...b.querySelectorAll<HTMLElement>(":scope > li > button")].map((t) => t.tabIndex).join()); };
    b.insertAdjacentHTML("beforeend", '<li role="none"><button role="menuitem">New</button></li>'); await note();
    b.firstElementChild!.remove(); await note();
    return out.join(" ");
  });
  ok(stops === "0,-1,-1 0,-1", `menu bar: one Tab stop after titles are added and removed (${stops})`);

  // a tap keeps a menu open in every era; a second tap closes it, and a tap outside leaves the next one alone
  const file = join(dir, `system6-${ENGINE}.html`);
  await load("system6", bar() + `<button id="b" onclick="window.clicks=(window.clicks||0)+1">OK</button>`);
  const phone = await browser.newPage({ viewport: { width: 375, height: 600 }, hasTouch: true });
  await phone.goto(pathToFileURL(file).href);
  const open = () => phone.evaluate(() => getComputedStyle(document.querySelector("#m")!).display !== "none");
  await phone.tap("#t"); const tapped = await open();
  await phone.tap("#t"); const again = await open();
  await phone.tap("#t"); await phone.tap("#away"); const outside = await open();
  await phone.tap("#b");
  ok(tapped && !again && !outside && await phone.evaluate(() => window.clicks) === 1, `system6: a tap opens a menu, the next closes it, and a button after that hears its tap (${[tapped, again, outside]})`);
  await phone.close();

  // long menus and menus at the edge
  const many = Array.from({ length: 60 }, (_, i) => `<li role="none"><button role="menuitem" id="i${i}" onclick="window.chose=this.id">Item ${i}</button></li>`).join("");
  const edge = `<ul class="menu-bar" role="menubar" style="position:fixed;inset:0 0 auto"><li role="none"><button role="menuitem" id="t" aria-haspopup="true">File</button><ul class="menu" role="menu" id="m">${many}</ul></li><li role="none" style="margin-left:auto"><button role="menuitem" id="t2" aria-haspopup="true">Help</button><ul class="menu" role="menu" id="m2"><li role="none" id="parent"><button role="menuitem" aria-haspopup="true">Recent</button><ul class="menu" role="menu" id="sub"><li role="none"><button role="menuitem">One</button></li></ul></li></ul></li></ul>`;
  const inWindow = (sel: string) => page.evaluate((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }, sel);
  for (const era of ["system6", "drawingboard", "platinum"]) {
    await load(era, edge);
    await page.focus("#t"); await page.keyboard.press("End");
    ok(await focusId() === "i59" && await inWindow("#i59") && await inWindow("#m"), `${era}: End in a menu longer than the window brings its last item into view`);
    await page.keyboard.press("Home");
    ok(await focusId() === "i0" && await inWindow("#i0"), `${era}: and Home its first`);
    await page.keyboard.press("Escape");
    ok(await page.evaluate(() => { const m = document.querySelector("#m") as HTMLElement; return m.children.length === 60 && !m.style.cssText && ![...m.children].some((li) => (li as HTMLElement).style.display); }), `${era}: closed, the page's menu is as it was`);
    const [tx, ty] = await center("#t"); await page.mouse.move(tx, ty); await page.mouse.down();
    const [ax, ay] = await center("#m > .scroll-down"); await page.mouse.move(ax, ay);
    await page.waitForFunction(() => document.querySelector("#i59")!.parentElement!.classList.contains("active"), null, { timeout: 8000 }).catch(() => {});
    await page.mouse.up(); await page.waitForTimeout(450);
    ok(await page.evaluate(() => window.chose) === "i59", `${era}: resting on the scroll arrow reaches the last item, lit and chosen on release (${await page.evaluate(() => window.chose)})`);
    await page.focus("#t2"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowRight");
    ok(await inWindow("#m2") && await inWindow("#sub"), `${era}: a menu and its submenu at the right edge stay in the window`);
  }

  // the pop-up menu clio.js draws
  const groups = `<select id="p" style="width:140px" onchange="window.changed=this.value"><option>None</option><optgroup label="Fruit"><option>Apple</option><option selected>Pear</option></optgroup><hr><option hidden>Secret</option><option>Last</option></select>`;
  const over = (row: string) => page.evaluate((s) => { const a = document.querySelector(s)!.getBoundingClientRect(), b = document.querySelector("#p")!.getBoundingClientRect(); return Math.round(a.top + a.height / 2 - b.top - b.height / 2); }, row);
  for (const era of ["platinum", "drawingboard"]) {
    await load(era, `${noBase}<div style="padding:150px 40px 900px">${groups}</div>`);
    await click("#p");
    const rows = await page.evaluate(() => [...document.querySelectorAll(".clio-popup-menu > li")].map((li) => (li.classList.contains("separator") ? "-" : li.textContent) + (li.classList.contains("disabled") ? "*" : "")).join(" "));
    ok(rows === "None Fruit* Apple Pear -* Last" && Math.abs(await over(".clio-popup-menu > .checked")) <= 1, `${era}: the drawn pop-up shows group labels and rules, not hidden options, the current item on the button (${rows}, ${await over(".clio-popup-menu > .checked")})`);
    await page.keyboard.press("ArrowUp"); await page.keyboard.press("Enter"); await page.waitForTimeout(450);
    ok(await value() === "Apple" && await page.evaluate(() => window.changed) === "Apple" && !(await popupOpen()), `${era}: arrow keys and Return choose in it (${await value()})`);
    await click("#p"); await page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).remove(0));
    await click(".clio-popup-menu > li:last-child"); await page.waitForTimeout(450);
    ok(await value() === "Last", `${era}: an option removed while it is open does not shift the choice (${await value()})`);
    await click("#p"); await page.evaluate(() => scrollTo(0, 50)); await page.waitForTimeout(100);
    ok(!(await popupOpen()), `${era}: scrolling the page closes it`);
    await click("#p"); await page.evaluate(() => document.querySelector("#p")!.remove()); await page.waitForTimeout(50);
    ok(!(await popupOpen()), `${era}: it goes with its button`);
  }
  const longSelect = `<div style="padding:250px 40px"><select id="p" style="width:140px">${Array.from({ length: 200 }, (_, i) => `<option${i === 150 ? " selected" : ""}>${i}</option>`).join("")}</select></div>`;
  for (const era of ["system7", "drawingboard"]) {
    await load(era, noBase + longSelect);
    const [x, y] = await center("#p"); await page.mouse.move(x, y); await page.mouse.down();
    ok(await inWindow(".clio-popup-menu") && Math.abs(await over(".clio-popup-menu > .checked")) <= 1, `${era}: a pop-up longer than the window stays in it, the current item on the button (${await over(".clio-popup-menu > .checked")})`);
    await page.keyboard.press("End");
    ok(await inWindow(".clio-popup-menu > .active"), `${era}: End brings its last item into view`);
    await page.keyboard.press("Enter"); await page.waitForTimeout(450); await page.mouse.up();
    ok(await value() === "199", `${era}: and Return chooses it (${await value()})`);
  }
  // the browser's picker: groups and long lists open over the button too
  if (await page.evaluate(() => CSS.supports("appearance", "base-select"))) for (const body of [`<div style="padding:150px 40px">${groups}</div>`, longSelect]) {
    await load("platinum", body);
    await click("#p"); await page.waitForTimeout(100);
    ok(Math.abs(await over("#p option:checked")) <= 1, `base-select: the current item opens on the button (${body === longSelect ? "200 options" : "groups"}, ${await over("#p option:checked")})`);
  }

  // tabs switch their panes only where the page asks
  const tabs = (extra: string) => `<div role="tablist" ${extra}><button role="tab" id="a" aria-selected="true" aria-controls="pa">A</button><button role="tab" id="b" aria-selected="false" aria-controls="pb" disabled>B</button><button role="tab" id="c" aria-selected="false" aria-controls="pc">C</button></div><div role="tabpanel" id="pa">a</div><div role="tabpanel" id="pb" hidden>b</div><div role="tabpanel" id="pc" hidden>c</div>`;
  const front = () => page.evaluate(() => [...document.querySelectorAll("[role=tab][aria-selected=true], [role=tabpanel]:not([hidden])")].map((e) => e.id).join(" "));
  await load("platinum", tabs(""));
  await click("#c");
  ok(await front() === "a pa", `tabs: without data-clio-tabs a click changes nothing (${await front()})`);
  await load("platinum", tabs("data-clio-tabs"));
  await click("#c");
  ok(await front() === "c pc", `tabs: with it a click brings the pane to the front (${await front()})`);
  await page.keyboard.press("ArrowRight");
  ok(await front() === "a pa" && await focusId() === "a", `tabs: Right wraps to the first tab (${await front()})`);
  await page.keyboard.press("ArrowRight");
  ok(await front() === "c pc", `tabs: and skips a dimmed one (${await front()})`);
  ok(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[role=tab]")].map((t) => t.tabIndex).join()) === "-1,-1,0", "tabs: the row is one Tab stop");
}

// er1-er4. Parts drawn per era, in all five: a bevel button with a menu is a button, not a menu
// panel; list views in a scroller; a selected row and an outline; an icon in a title.
for (const era of ["system6", "system7", "platinum", "drawingboard", "nextstep"]) {
  const open = (body: string) => (era === "nextstep" ? loadNx(body) : load(era, body));

  await open(`<div style="display:flex"><button class="bevel menu" id="b" aria-label="Shortcuts" aria-haspopup="menu" style="width:36px;height:27px"></button></div>`);
  const bevel = await page.evaluate(() => {
    const b = document.querySelector("#b")!, r = b.getBoundingClientRect(), mark = getComputedStyle(b, "::after"), cs = getComputedStyle(b);
    return { size: `${r.width}x${r.height}`, title: getComputedStyle(b, "::before").content.includes("Shortcuts"), mark: `${mark.width} ${mark.height}`, face: cs.backgroundColor !== "rgba(0, 0, 0, 0)" || cs.backgroundImage !== "none" || cs.borderImageSource !== "none" };
  });
  ok(bevel.size === "36x27" && !bevel.title && bevel.mark === "5px 3px" && bevel.face, `${era}: a bevel button with a menu keeps its size, has a face and a 5x3 arrow, and shows no menu title (${JSON.stringify(bevel)})`);

  const row = (n: number, attrs = "", name = `<span class="name">Item ${n}</span>`) => `<tr ${attrs}><td class="sorted"><button class="disclosure" aria-label="Show"></button> ${name}</td><td>Today</td></tr>`;
  await open(`<div class="clio-scroll" id="s" style="width:260px;height:100px;overflow:auto"><table class="list-view" style="width:100%"><thead><tr><th aria-sort="ascending">Name</th><th>Date</th></tr></thead><tbody>${row(1)}${row(2, 'aria-selected="true"')}${row(3, 'style="--clio-level:1"')}${row(4, 'aria-selected="true"', "Item 4")}${Array.from({ length: 16 }, (_, i) => row(i + 5)).join("")}</tbody></table></div>`);
  const list = await page.evaluate(() => {
    const cells = [...document.querySelectorAll<HTMLElement>("#s td.sorted")], bg = (e: Element) => getComputedStyle(e).backgroundColor, x = (e: Element) => e.getBoundingClientRect().left;
    const names = cells.slice(0, 3).map((c) => c.querySelector(".name")!), triangles = cells.slice(0, 3).map((c) => c.querySelector(".disclosure")!);
    return { name: bg(names[1]!), ink: getComputedStyle(names[1]!).color, plain: bg(names[0]!), cell: bg(cells[1]!) === bg(cells[0]!), whole: bg(cells[3]!), step: x(names[2]!) - x(names[0]!), triangle: x(triangles[2]!) - x(triangles[0]!) };
  });
  ok(list.name !== list.plain && list.name !== list.ink && list.cell && list.whole === list.name, `${era}: a selected row lights its name alone, or its whole sorted cell without a .name (${JSON.stringify(list)})`);
  ok(list.step === 24 && list.triangle === 0, `${era}: --clio-level: 1 moves a name in by 24px and leaves the triangle in its column (${list.step}, ${list.triangle})`);
  const header = await page.evaluate(() => {
    const s = document.querySelector("#s")!, th = s.querySelector("th")!; s.scrollTop = 150;
    const r = th.getBoundingClientRect();
    return { moved: s.scrollTop, top: r.top - s.getBoundingClientRect().top - s.clientTop, over: document.elementFromPoint(r.left + 10, r.top + 8) === th, solid: !/^rgba|transparent/.test(getComputedStyle(th).backgroundColor) };
  });
  ok(header.moved > 100 && header.top === 0 && header.over && header.solid, `${era}: a scrolled list view keeps its headers at the top, over the rows and not see-through (${JSON.stringify(header)})`);

  const win = (id: string, icon: string) => `<div class="window" id="${id}" style="width:240px"><div class="title-bar"><h2 class="title">${icon}Games</h2></div><div class="window-pane"></div></div>`;
  await open(win("plain", "") + win("icon", `<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">`));
  const titles = await page.evaluate(() => {
    const at = (id: string) => { const bar = document.querySelector(`#${id} .title-bar`)!, t = bar.querySelector(".title")!, text = document.createRange(); text.selectNodeContents(t.lastChild!); return { bar: bar.getBoundingClientRect(), text: text.getBoundingClientRect(), img: t.querySelector("img")?.getBoundingClientRect() }; };
    const a = at("plain"), b = at("icon");
    return { bar: b.bar.height - a.bar.height, text: (b.text.top - b.bar.top) - (a.text.top - a.bar.top), size: `${b.img!.width}x${b.img!.height}`, inside: b.img!.top >= b.bar.top && b.img!.bottom <= b.bar.bottom + 1, gap: b.text.left - b.img!.right };
  });
  ok(titles.bar === 0 && titles.text === 0 && titles.size === "16x16" && titles.inside && Math.abs(titles.gap - 4) < .05, `${era}: an icon in a title is 16px, in the bar, 4px before the name, and moves neither the bar nor the name's line (${JSON.stringify(titles)})`);
}

// st. Control states: focus, dimmed, invalid, long titles, upright sliders and touch.
{
  const at = (era: string, body: string) => (era === "nextstep" ? loadNx(body) : load(era, body));
  const shot = async (sel: string) => {
    const b = (await page.locator(sel).boundingBox())!;
    return (await page.screenshot({ clip: { x: b.x - 6, y: b.y - 6, width: b.width + 12, height: b.height + 12 } })).toString("base64");
  };
  const eras = ["system6", "system7", "platinum", "drawingboard", "nextstep"];
  for (const era of eras) {
    // Every control without an insertion point shows the keyboard focus.
    const kinds = ["checkbox", "radio", "range", ...(ENGINE === "webkit" ? [] : ["color"]), "file"];   // Safari's keyboard passes a colour field by
    await at(era, `<div style="display:grid;gap:20px;justify-items:start"><button id="start">Start</button>${kinds.map((t) => `<input type="${t}" id="${t}" aria-label="${t}">`).join("")}<select id="select" aria-label="s"><option>One</option></select><button id="end">End</button></div>`);
    const idle: Record<string, string> = {};
    for (const k of [...kinds, "select"]) idle[k] = await shot(`#${k}`);
    await page.focus("#start");
    for (const k of [...kinds, "select"]) {
      await page.keyboard.press(ENGINE === "webkit" ? "Alt+Tab" : "Tab");   // Safari's Tab stops at fields; Option-Tab at every control
      ok(await page.evaluate(() => document.activeElement!.id) === k && await shot(`#${k}`) !== idle[k], `${era}: Tab shows the focus on ${k}`);
    }

    // Dimmed controls look dimmed, however they are dimmed, and can still be read.
    await at(era, `<div class="clio" style="display:grid;gap:12px;justify-items:start"><button id="b0">Eject</button><button id="b1" disabled>Eject</button><button id="b2" aria-disabled="true">Eject</button>
      <div role="tablist">${["t0", "t1", "t2"].map((id, i) => `<button role="tab" id="${id}" aria-selected="false"${["", " disabled", ' aria-disabled="true"'][i]}>Fonts</button>`).join("")}</div>
      <input type="range" id="r0" aria-label="r"><input type="range" id="r1" aria-label="r" disabled></div>`);
    const look = (sel: string) => page.evaluate((x) => { const c = getComputedStyle(document.querySelector(x)!); return [c.color, c.webkitTextFillColor, c.backgroundImage, c.backgroundClip, c.borderTopColor].join("|"); }, sel);
    ok(await look("#b2") === await look("#b1") && await look("#b2") !== await look("#b0"), `${era}: an aria-disabled button looks disabled`);
    ok(await look("#t2") === await look("#t1") && await look("#t2") !== await look("#t0"), `${era}: disabled and aria-disabled tabs look disabled`);
    ok(await shot("#r0") !== await shot("#r1"), `${era}: a disabled slider looks disabled`);
    const flat = await page.locator("#t1").evaluate((t) => { const w = t.cloneNode() as HTMLElement; t.after(w); w.id = "blank"; w.style.width = `${t.getBoundingClientRect().width}px`; w.style.height = `${t.getBoundingClientRect().height}px`; return true; });
    ok(flat && (await page.locator("#t1").screenshot()).toString("base64") !== (await page.locator("#blank").screenshot()).toString("base64"), `${era}: a disabled tab's label is drawn`);

    // A field in error is framed; one marked aria-invalid="false" is not.
    await at(era, ["true", "false"].map((v, i) => `<input type="text" value="a" id="i${i}" aria-invalid="${v}" style="position:absolute;left:20px;top:${20 + i * 50}px">`).join("") + `<input type="text" value="a" id="i2" style="position:absolute;left:20px;top:120px">`);
    const field = async (sel: string) => shot(sel);
    ok(await field("#i0") !== await field("#i2") && await field("#i1") === await field("#i2"), `${era}: aria-invalid="true" frames the field, "false" does not`);

    // An upright slider: the least value at the foot, up and Arrow Up raise it.
    await at(era, `<input type="range" class="vertical" id="v" aria-label="v" min="0" max="100" value="50">`);
    const [vx, , vb] = await center("#v");
    ok(vb.height > vb.width * 3, `${era}: class vertical stands the slider up (${vb.width}x${vb.height})`);
    const value = () => page.evaluate(() => Number(document.querySelector<HTMLInputElement>("#v")!.value));
    await page.mouse.click(vx, vb.y + 3); const top = await value();
    await page.mouse.click(vx, vb.y + vb.height - 3); const foot = await value();
    await page.focus("#v"); await page.keyboard.press("ArrowUp");   // Safari's click does not focus a slider
    ok(top === 100 && foot === 0 && await value() === 1, `${era}: an upright slider reads 100 at the top and 0 at the foot (${top}, ${foot})`);
  }

  // A highlighted check item without role=menuitem is white, as its neighbours are.
  await load("platinum", `<ul class="menu" role="menu" aria-label="View"><li role="none"><button role="menuitemcheckbox" aria-checked="true" id="k">Show</button></li><li role="none"><button role="menuitem" id="m">Plain</button></li></ul>`);
  for (const id of ["k", "m"]) {
    await page.hover(`#${id}`);
    ok(await page.evaluate((x) => getComputedStyle(document.getElementById(x)!).color, id) === "rgb(255, 255, 255)", `platinum: the highlighted item #${id} is white`);
  }

  // A long title stops before the pop-up's arrow: a longer one draws the same last 20px as a short one.
  for (const era of ["system7", "platinum", "nextstep"]) {
    await at(era, ["Go", "Northern regional headquarters"].map((t, i) => `<div style="position:absolute;left:20px;top:${20 + i * 50}px"><select id="p${i}" aria-label="p" style="display:block;width:110px"><option>${t}</option></select></div>`).join(""));
    const end = async (sel: string) => { const b = (await page.locator(sel).boundingBox())!; return (await page.screenshot({ clip: { x: b.x + b.width - 18, y: b.y, width: 18, height: b.height } })).toString("base64"); };
    ok(await end("#p0") === await end("#p1"), `${era}: a long title does not run over the pop-up's arrow`);
  }

  // Touch: the small controls take a finger, and the pop-up's arrow sits in the middle.
  const phone = ENGINE === "firefox" ? null : await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  if (phone) {
    const tap = await phone.newPage();
    await load("platinum", `<div style="padding:30px;display:grid;gap:40px;justify-items:start"><button class="disclosure" id="d" aria-label="d"></button><span class="little-arrows"><button class="up" id="u" aria-label="u"></button><button class="down" id="n" aria-label="n"></button></span><label><input type="checkbox" id="c"> Check</label><div class="rounded-window" style="width:160px;height:80px"><div class="rounded-title"><button class="close" id="x" aria-label="Close"></button><h3>Calc</h3></div></div></div>`);
    await tap.goto(page.url());
    const small = await tap.evaluate(() => ["d", "u", "n", "c", "x"].map((id) => {
      const el = document.getElementById(id)!, r = el.getBoundingClientRect(), x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2);
      const run = (dx: number, dy: number) => { let k = 0; while (document.elementFromPoint(x + dx * (k + 1), y + dy * (k + 1)) === el) k++; return k; };
      return { id, w: run(-1, 0) + run(1, 0) + 1, h: run(0, -1) + run(0, 1) + 1 };
    }).filter((r) => r.id === "x" ? r.w < 24 || r.h < 24 : r.w < 15 || r.h < (r.id === "c" ? 23 : 11)));   // a box has its label too; the bare ones keep to their line
    ok(!small.length, `touch: the small controls take a finger (${JSON.stringify(small)})`);
    await phone.close();
  }
}

// Layout, in all five eras: closed things stay closed, a modal dialog is centred on a
// scrolled page, a long icon name wraps, and state survives forced colours and paper.
for (const era of ["system6", "system7", "drawingboard", "platinum", "nextstep"]) {
  const show = (body: string) => era === "nextstep" ? loadNx(body) : load(era, body);
  const shut = `<dialog class="modal-dialog">a</dialog><dialog class="window">a</dialog><ul class="menu" popover id="pop"><li>a</li></ul><button hidden>a</button><ul class="menu" hidden><li>a</li></ul>`;
  await show(`<div id="shut">${shut}</div><div style="height:3000px"></div>`);
  ok(await page.evaluate(() => [...document.querySelectorAll("#shut > *")].every((el) => !el.getClientRects().length)), `${era}: closed dialogs, closed popovers and hidden elements are not drawn`);
  const off = await page.evaluate(() => {
    scrollTo(0, 500);
    const d = document.querySelector<HTMLDialogElement>(".modal-dialog")!;
    d.showModal();
    const r = d.getBoundingClientRect();
    return Math.max(Math.abs(r.left + r.width / 2 - document.documentElement.clientWidth / 2), Math.abs(r.top + r.height / 2 - innerHeight / 2));
  });
  ok(off <= 1, `${era}: showModal() centres the dialog on a scrolled page (${off}px off)`);

  await show(`<button class="icon" id="icon"><span>Quarterly_report_final_version.txt</span></button>
<div dir="rtl"><span class="combo-box" id="combo"><input type="text" value="a"><button aria-label="Show choices"></button></span></div>`);
  const text = await page.evaluate(() => {
    const box = (el: Element) => el.getBoundingClientRect();
    const icon = document.querySelector("#icon")!, combo = document.querySelector("#combo")!, arrow = getComputedStyle(combo, "::after");
    return {
      name: box(icon.firstElementChild!).width - box(icon).width,
      arrow: parseFloat(arrow.left) - (box(combo.querySelector("button")!).left - box(combo).left),
    };
  });
  ok(text.name <= 0, `${era}: a long icon name stays in the icon's column (${text.name}px over)`);
  ok(Math.abs(text.arrow) <= 1, `${era}: right to left, the combo box's arrow is on its button (${text.arrow}px off)`);

  const inks = () => page.evaluate(() => {
    const of = (id: string) => { const c = getComputedStyle(document.getElementById(id)!); return { fg: c.color, bg: c.backgroundColor }; };
    return { on: of("on"), plain: of("plain"), tab: of("tab"), tab2: of("tab2"), paper: getComputedStyle(document.getElementById("on")!).printColorAdjust };
  });
  await show(`<ul class="listbox" role="listbox"><li role="option" aria-selected="true" id="on">One</li><li role="option" id="plain">Two</li></ul>
<div role="tablist"><button role="tab" aria-selected="true" id="tab">A</button><button role="tab" id="tab2">B</button></div>`);
  if (ENGINE === "chromium") {
    await page.emulateMedia({ forcedColors: "active" });
    const c = await inks();
    ok(c.on.bg !== c.plain.bg && c.on.fg !== c.on.bg && c.tab.bg !== c.tab2.bg && c.tab.fg !== c.tab.bg, `${era}: forced colours mark the chosen row and tab (${JSON.stringify([c.on, c.tab])})`);
    await page.emulateMedia({ forcedColors: null });
  }
  await page.emulateMedia({ media: "print" });
  ok((await inks()).paper === "exact", `${era}: the chosen row is printed as chosen`);
  await page.emulateMedia({ media: null });
}

// A menu at the bar's right end, and one in a right-to-left bar, open on the screen.
for (const era of ["system6", "platinum"]) for (const dir of ["ltr", "rtl"]) {
  await load(era, `<div dir="${dir}"><ul class="menu-bar" role="menubar">${["", "menu-extras"].map((c) => `<li class="${c} open"><button role="menuitem">Help</button><ul class="menu" role="menu"><li>About Balloon Help</li><li class="open"><span>More</span><ul class="menu" role="menu"><li>Inner</li></ul></li></ul></li>`).join("")}</ul></div>`);
  const out = await page.evaluate(() => [...document.querySelectorAll(".menu")].filter((m) => { const r = m.getBoundingClientRect(); return !r.width || r.left < 0 || r.right > innerWidth; }).length);
  ok(out === 0, `${era}: every menu of a ${dir} bar opens on the screen (${out} off it)`);
}

// Windows, the insertion point and scroll bars under a page's own transitions, scale,
// overflow and direction.
{
  const settle = (ms = 50) => page.waitForTimeout(ms);
  const at = (sel: string) => page.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round) as [number, number, number, number]; });
  const drag = async (dx: number, dy: number, during?: () => Promise<unknown>) => {
    const [x, y] = await at("#w .title"); await page.mouse.move(x + 5, y + 5); await page.mouse.down(); await page.mouse.move(x + 5 + dx, y + 5 + dy);
    const seen = during && await during(); await page.mouse.up(); await settle(300); return seen;
  };
  const win = (style: string, inner = "text") => `<div class="window" id="w" style="position:absolute;width:240px;${style}"><div class="title-bar"><h2 class="title">Doc</h2></div><div class="window-pane">${inner}</div></div>`;
  const moves = async (what: string) => {
    const a = await at("#w"); await drag(60, 40); const b = await at("#w");
    await page.focus("#w .clio-move"); await page.keyboard.press("ArrowRight"); await settle(300); const c = await at("#w");
    ok([b[0] - a[0], b[1] - a[1], c[0] - b[0]].join() === "60,40,16", `${what}: a window goes as far as it is dragged, 16px by key (${a} ${b} ${c})`);
  };
  await load("platinum", win("left:50px;top:50px;transition:all .2s")); await moves("a transition on left and top");
  for (const by of ["transform:scale(2);transform-origin:0 0", "zoom:2", "transform:scale(.5);transform-origin:0 0"]) {
    await load("platinum", `<div style="${by};position:relative;width:600px;height:400px">${win("left:50px;top:50px")}</div>`); await moves(by);
  }

  const field = `<input id="f" value="abc" style="width:120px"><div class="split-view" id="v" style="height:40px"><div class="split-bar"></div></div>`;
  for (const by of ["transform:scale(2);transform-origin:0 0", "zoom:1.5"]) {
    await load("platinum", `<div data-era="platinum" style="${by};position:relative;width:390px;height:250px">${win("left:20px;top:20px", field)}</div>`);
    await page.focus("#f"); await page.locator("#f").evaluate((f) => (f as HTMLInputElement).setSelectionRange(3, 3)); await page.keyboard.press("ArrowRight"); await settle();   // End moves no insertion point in a Mac field
    const [f, c] = [await at("#f"), await at(".clio-caret")];
    ok(c[0] > f[0] && c[0] < f[0] + f[2] / 2 && c[1] >= f[1] && c[1] + c[3] <= f[1] + f[3] && c[3] > f[3] / 2, `${by} on the era: the insertion point is in its field (${f} ${c})`);
    const w = await at("#w"), o = await drag(30, 20, () => at(".clio-outline")) as number[];
    ok(Math.abs(o[0]! - w[0] - 30) <= 1 && Math.abs(o[1]! - w[1] - 20) <= 1 && Math.abs(o[2]! - w[2]) <= 4, `${by} on the era: the dragged outline is the window's size and follows the pointer (${w} ${o})`);
    const [sx, sy] = await center(".split-bar"); await page.mouse.move(sx, sy); await page.mouse.down();
    const [v, s] = [await at("#v"), await at(".clio-split-outline")]; await page.mouse.up();
    ok(Math.abs(v[0] - s[0]) <= 1 && Math.abs(v[2] - s[2]) <= 2, `${by} on the era: the split bar's band spans its view (${v} ${s})`);
  }

  // A long page that hides one direction still scrolls the other.
  await load("platinum", `<style>body { overflow-x: hidden }</style><div style="height:4000px"></div>${win("left:50px;top:2000px")}`);
  await page.evaluate(() => scrollTo(0, 1900)); await drag(60, 40);
  ok((await at("#w")).slice(0, 2).join() === "110,140", `overflow-x: hidden: a window far down the page is dragged from where it is (${await at("#w")})`);

  // Right to left, the page scrolls to the left of its start.
  await load("platinum", `<script>document.documentElement.dir = "rtl"</script>${win("left:-300px;top:50px")}`);
  await page.evaluate(() => scrollTo(-9999, 0)); await settle(); await drag(30, 40);
  const left = await page.evaluate(() => document.querySelector<HTMLElement>("#w")!.offsetLeft);
  ok(left === -270, `right to left: a window dragged in the scrolled part goes as far as the pointer (${left})`);

  const phone = ENGINE === "firefox" ? null : await browser.newContext({ viewport: { width: 390, height: 500 }, hasTouch: true, isMobile: true });
  if (phone) {
    await load("platinum", `<script>document.documentElement.dir = "rtl"</script><dialog class="window movable-modal" id="d" style="width:200px"><div class="title-bar"><h2 class="title">Doc</h2></div><div class="window-pane">x</div></dialog>`);
    const p = await phone.newPage(); await p.goto(page.url());
    const x = () => p.evaluate(() => document.querySelector("#d")!.getBoundingClientRect().left);
    await p.evaluate(() => document.querySelector<HTMLDialogElement>("#d")!.showModal()); await p.waitForTimeout(100);
    const from = await x(), t = (await p.locator("#d .title").boundingBox())!;
    await p.mouse.move(t.x + 5, t.y + 5); await p.mouse.down(); await p.mouse.move(t.x - 15, t.y + 5); await p.mouse.up();
    ok(await x() === from - 20, `right to left on a phone: a modal dialog dragged 20px left goes 20px (${from} ${await x()})`);
    await phone.close();
  }

  // A textarea's text wraps beside its scroll bar, and so does the copy the insertion point is
  // measured in. (Headless Chromium hides its own bars: a narrower clientWidth stands for one.)
  await load("platinum", win("left:20px;top:20px", `<textarea id="f" style="width:140px;height:70px;overflow-y:scroll"></textarea>`));
  const wraps = await page.evaluate(async () => {
    const f = document.querySelector<HTMLTextAreaElement>("#f")!, cs = getComputedStyle(f), bar = 17;
    Object.defineProperty(f, "clientWidth", { value: f.offsetWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - bar });
    const seen: number[] = [], mo = new MutationObserver((l) => { for (const r of l) for (const n of r.addedNodes) if (n instanceof HTMLElement && n.className === "clio-caret-measure") seen.push(f.offsetWidth - parseFloat(n.style.width)); });
    mo.observe(document.body, { childList: true }); f.focus();
    await new Promise((r) => setTimeout(r, 60)); mo.disconnect(); return seen;
  });
  ok(wraps.length > 0 && wraps.every((n) => n === 17), `insertion point: a textarea's scroll bar is left out of the width its text wraps in (${wraps})`);

  // Bars let go in the frame their content changed do not come back.
  await load("platinum", `<div class="clio-scroll" id="s" style="width:200px;height:100px;overflow:auto">${"<p>line</p>".repeat(20)}</div>`);
  const bars = await page.evaluate(async () => {
    const s = document.querySelector("#s")!, js = clio as unknown as Record<"scrollbars" | "unscroll", (el: Element) => void>, n = () => s.querySelectorAll(".clio-sb-anchor").length;
    s.append("more"); await 0; js.unscroll(s); await new Promise((r) => setTimeout(r, 60));
    const off = n(); js.scrollbars(s); return [off, n()];
  });
  ok(bars.join() === "0,1", `clio.unscroll() right after a change leaves no bar behind (${bars})`);
}

// 9. Menus, pop-ups and tabs that are scrolled, tapped, rerendered or taken away while open.
{
  const click = async (sel: string) => { const [x, y] = await center(sel); await page.mouse.click(x, y); };
  const shown = (sel: string) => page.evaluate((s) => !!document.querySelector(s)?.getClientRects().length, sel);
  const value = () => page.evaluate(() => (document.querySelector("#p") as HTMLSelectElement).value);
  const rows = (n: number, id: string, first = "") => first + Array.from({ length: n }, (_, i) => `<li role="none"><button role="menuitem" id="${id}${i}" onclick="window.steps=[...(window.steps||[]),[${i},0]]">Item ${i}</button></li>`).join("");
  const runs = () => page.evaluate(() => JSON.stringify(window.steps ?? []));
  const menu = (items: string) => `<ul class="menu-bar" role="menubar" id="bar"><li role="none"><button role="menuitem" id="t" aria-haspopup="true">File</button><ul class="menu" role="menu" id="m">${items}</ul></li></ul>`;
  const parent = (n: number) => `<li role="none"><button role="menuitem" id="parent" aria-haspopup="true">Recent</button><ul class="menu" role="menu" id="sub">${rows(n, "s")}</ul></li>`;

  // the browser's picker, scrolled: the press chooses the option under the pointer
  if (await page.evaluate(() => CSS.supports("appearance", "base-select"))) for (const era of ["system7", "platinum"]) {
    await load(era, `<div style="padding:250px 40px"><select id="p">${Array.from({ length: 100 }, (_, i) => `<option${i === 3 ? " selected" : ""}>${i}</option>`).join("")}</select></div>`);
    await click("#p"); await page.waitForTimeout(100);
    const [x] = await center("#p"); await page.mouse.move(x, 400); await page.mouse.wheel(0, 400); await page.waitForTimeout(300);
    const under = await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.closest("option")?.value, [x, 400]);
    await page.mouse.down(); await page.waitForTimeout(100); await page.mouse.up(); await page.waitForTimeout(100);
    ok(Number(under) > 20 && await value() === under, `${era}: a scrolled base-select list chooses the option pressed (${under}, got ${await value()})`);
  }

  // the pop-up clio.js draws: in a transformed dialog, with options replaced, with none
  const centred = "position:fixed;margin:0;left:50%;top:50%;transform:translate(-50%,-50%);width:300px;height:200px;overflow:visible";
  const select = `<select id="p">${["a", "b", "c", "d"].map((v) => `<option>${v}</option>`).join("")}</select>`;
  for (const box of [`<dialog open style="${centred}">${select}</dialog>`, `<div popover id="pop" style="${centred}">${select}</div>`]) {
    await load("drawingboard", noBase + box);
    await page.evaluate(() => document.querySelector<HTMLElement>("#pop")?.showPopover());
    await click("#p");
    const [, , b] = await center("#p"), [, , m] = await center(".clio-popup-menu");
    ok(Math.abs(m.x - b.x) <= 1 && Math.abs(m.y - b.y) <= 1, `drawingboard: a pop-up in a transformed ${box.includes("popover") ? "popover" : "dialog"} opens on its button (${m.x - b.x}, ${m.y - b.y})`);
    await click(".clio-popup-menu > li:nth-child(3)"); await page.waitForTimeout(450);
    ok(await value() === "c", `drawingboard: and can be chosen from (${await value()})`);
  }
  await load("drawingboard", noBase + select);
  await click("#p"); await page.evaluate(() => { const p = document.querySelector("#p")!; p.replaceChildren(...[...p.children].map((o) => o.cloneNode(true))); });
  await click(".clio-popup-menu > li:nth-child(3)"); await page.waitForTimeout(450);
  ok(await value() === "c", `drawingboard: options replaced while the pop-up is open keep the choice (${await value()})`);
  await load("drawingboard", noBase + `<select id="p"></select>`);
  await click("#p");
  ok(!(await shown(".clio-popup-menu")), "drawingboard: a select without options opens nothing");

  // an item runs once with reduced motion too
  await page.emulateMedia({ reducedMotion: "reduce" });
  await load("platinum", menu(rows(3, "i")));
  await click("#t"); await click("#i1"); await page.waitForTimeout(100);
  ok(await runs() === "[[1,0]]", `platinum: with reduced motion a clicked item runs once (${await runs()})`);
  await page.emulateMedia({ reducedMotion: null });

  // the wheel: the menu keeps the focus and stays open, and a submenu turns alone
  for (const era of ["system7", "platinum"]) {
    await load(era, menu(rows(60, "i")));
    await page.focus("#t"); await page.keyboard.press("ArrowDown");
    const [x, y] = await center("#i5"); await page.mouse.move(x, y); await page.mouse.wheel(0, 130); await page.waitForTimeout(150);
    const focus = await page.evaluate(() => { const f = document.activeElement!; return f.closest("#m") && f.getClientRects().length ? f.id : ""; });
    ok(await shown("#m") && !(await shown("#i0")) && focus, `${era}: a menu opened from the keyboard stays open when the wheel turns, a row in view focused (${focus})`);
    await page.keyboard.press("End");
    ok(await page.evaluate(() => document.activeElement!.id) === "i59", `${era}: and End still reaches its last item`);
  }
  await load("platinum", menu(parent(60) + rows(60, "i")));
  await click("#t"); await page.hover("#parent"); await page.waitForTimeout(300); await page.hover("#s5");
  await page.mouse.wheel(0, 150); await page.waitForTimeout(150);
  ok(await shown("#sub") && await shown("#parent") && !(await shown("#s0")), "platinum: the wheel over a long submenu scrolls it and not its parent menu");

  // a tap on an item with a submenu opens it, and a tap in there chooses
  for (const era of ["system6", "platinum", "nextstep"]) {
    await (era === "nextstep" ? loadNx : (b: string) => load(era, b))(menu(parent(3) + rows(3, "i")));
    const phone = await browser.newPage({ viewport: { width: 375, height: 600 }, hasTouch: true });
    await phone.goto(page.url());
    await phone.tap("#t"); await phone.tap("#parent"); await phone.waitForTimeout(300);
    const open = await phone.evaluate(() => !!document.querySelector("#s1")!.getClientRects().length);
    if (open) { await phone.tap("#s1"); await phone.waitForTimeout(450); }
    ok(open && await phone.evaluate(() => JSON.stringify(window.steps)) === "[[1,0]]", `${era}: a tap opens a submenu and a tap in it chooses (${open})`);
    await phone.close();
  }

  // titles that come and go leave no observers behind; a bar taken away lets go of the page
  await load("platinum", `<div id="route">${menu(rows(3, "i"))}</div><button id="b" style="margin-top:200px" onclick="window.clicks=(window.clicks||0)+1">OK</button>`);
  const more = await page.evaluate(async () => {
    const bar = document.querySelector("#bar")!, observe = MutationObserver.prototype.observe;
    let made = 0;
    MutationObserver.prototype.observe = function (...args) { made++; observe.apply(this, args); };
    for (let i = 0; i < 10; i++) { bar.insertAdjacentHTML("beforeend", '<li role="none"><button role="menuitem">New</button></li>'); await new Promise((r) => setTimeout(r)); bar.lastElementChild!.remove(); await new Promise((r) => setTimeout(r)); }
    return made;
  });
  ok(more === 0, `menu bar: titles added and removed make no new observers (${more})`);
  await click("#t"); await page.evaluate(() => document.querySelector("#route")!.replaceChildren()); await click("#b");
  ok(await page.evaluate(() => window.clicks) === 1, "platinum: a menu bar removed with its menu open leaves the next click alone");

  // the tab in front is closed: the next one that can be used takes its place
  await load("platinum", `<div role="tablist" data-clio-tabs>${["a", "b", "c"].map((t) => `<button role="tab" id="${t}" aria-selected="${t === "a"}" aria-controls="p${t}"${t === "b" ? " disabled" : ""}>${t}</button>`).join("")}</div>${["a", "b", "c"].map((t) => `<div role="tabpanel" id="p${t}">${t}</div>`).join("")}`);
  const front = await page.evaluate(async () => { document.querySelector("#a")!.remove(); document.querySelector("#pa")!.remove(); await new Promise((r) => setTimeout(r)); return [...document.querySelectorAll("[role=tab][aria-selected=true][tabindex='0'], [role=tabpanel]:not([hidden])")].map((e) => e.id).join(" "); });
  ok(front === "c pc", `tabs: closing the tab in front shows the next usable one (${front})`);
}

// States and hiding, in all five eras: a control that is no push button or pop-up does not
// take their dimmed, held or invalid look, and only clio's own parts are hidden for the page.
for (const era of ["system6", "system7", "drawingboard", "platinum", "nextstep"]) {
  const show = (body: string) => era === "nextstep" ? loadNx(body) : load(era, body);
  const list = (attrs: string) => `<select multiple size="3" ${attrs}><option>A</option></select>`;
  await show(`<style>.drawer[hidden] { display: block; }</style><div class="drawer" hidden>a</div><button class="drawer" hidden>a</button>
<div id="parts"><div class="window" hidden>a</div><div class="field-row" hidden>a</div><button hidden>a</button><label hidden><input type="checkbox"> a</label></div>
<input type="file" id="file" disabled><button id="ok" disabled>OK</button>${list('id="list"')}${list('id="off" disabled')}${list('id="bad" aria-invalid="true"')}
${["checkbox", "radio", "range"].map((t) => `<input type="${t}"><input type="${t}" class="bad" aria-invalid="true">`).join("")}<button class="disclosure" id="d" aria-label="d"></button>`);
  const r = await page.evaluate(() => {
    const of = (el: Element | null, pseudo?: string) => { const c = getComputedStyle(el!, pseudo); return { display: c.display, bg: c.backgroundImage, color: c.backgroundColor, art: c.borderImageSource, slice: c.borderImageSlice, shadow: c.boxShadow }; };
    const all = (sel: string) => [...document.querySelectorAll(sel)];
    const file = of(document.querySelector("#file"), "::file-selector-button"), ok = of(document.querySelector("#ok"));
    return {
      drawers: all(".drawer").every((el) => of(el).display === "block"), parts: all("#parts > *").every((el) => of(el).display === "none"),
      file: file.color === ok.color && (file.art === "none" || file.slice === ok.slice), off: of(document.querySelector("#off")).bg === of(document.querySelector("#list")).bg,
      ring: of(document.querySelector("#bad")).shadow.split("rgb").length - 1, marks: all(".bad").filter((el) => of(el).shadow !== of(el.previousElementSibling).shadow).length,
    };
  });
  ok(r.drawers, `${era}: a page's own rule for its [hidden] elements wins`);
  ok(r.parts, `${era}: hidden parts are not drawn`);
  ok(r.file, `${era}: a disabled file input's button has the dimmed push button's face`);
  ok(r.off, `${era}: a disabled list box keeps the list's background`);
  ok(r.ring === 1, `${era}: an invalid list box has the frame alone, no pop-up's edge (${r.ring} shadows)`);
  ok(r.marks === 0, `${era}: check boxes, radio buttons and sliders draw nothing for aria-invalid (${r.marks} do)`);
  const triangle = () => page.evaluate(() => { const c = getComputedStyle(document.querySelector("#d")!); return [c.backgroundImage, c.backgroundColor, c.boxShadow].join("|"); });
  const idle = await triangle(), [x, y] = await center("#d");
  await page.mouse.move(x, y); await page.mouse.down();
  ok(await triangle() === idle, `${era}: a held disclosure button keeps its triangle`);
  await page.mouse.up();

  for (const cls of ["modal-dialog", "alert-box"]) {
    await show(`<style>.u.u.u { position: absolute; }</style><dialog class="${cls} u" open>a</dialog><dialog class="${cls}" id="tall">${"<p>Text</p>".repeat(60)}<button id="end">OK</button></dialog>`);
    const t = await page.evaluate(() => {
      const d = document.querySelector<HTMLDialogElement>("#tall")!, end = document.querySelector("#end")!;
      d.showModal(); end.scrollIntoView();
      const r = end.getBoundingClientRect(), frame = getComputedStyle(d, "::before");
      return { seen: r.top >= 0 && r.bottom <= innerHeight, frame: frame.position === "fixed" ? parseFloat(frame.width) - d.getBoundingClientRect().width : 8, placed: getComputedStyle(document.querySelector(".u")!).position };
    });
    ok(t.seen, `${era}: a tall modal .${cls} scrolls to its button`);
    ok(era !== "drawingboard" || t.frame === 8, `${era}: the .${cls}'s frame is drawn round it (${t.frame}px wider, not 8)`);
    ok(t.placed === "absolute", `${era}: a page's three-class rule places a .${cls} (${t.placed})`);
  }
}

// Layout again, in all five eras: a finger lands on the control it touches, in both
// directions, and what is chosen or dimmed can be read in forced colours and on paper.
for (const era of ["system6", "system7", "drawingboard", "platinum", "nextstep"]) {
  const show = (body: string) => era === "nextstep" ? loadNx(body) : load(era, body);
  const phone = ENGINE === "firefox" ? null : await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  for (const way of phone ? ["ltr", "rtl"] : []) {
    await show(`<div dir="${way}"><div class="window" style="width:300px"><div class="title-bar"><button class="close" aria-label="Close"></button><h2 class="title">T</h2><button class="resize" id="zoom" aria-label="Zoom"></button><button class="shade" id="shade" aria-label="Collapse"></button></div></div><br>
<table class="list-view"><tbody>${["t1", "t2", "t3"].map((id) => `<tr><td><button class="disclosure" id="${id}" aria-label="Show"></button> <span class="name">Row</span></td></tr>`).join("")}</tbody></table><br>
<div style="display:flex;gap:4px"><input type="text" id="field" value="32K" style="width:60px"><span class="little-arrows"><button class="up" aria-label="Up"></button><button class="down" aria-label="Down"></button></span></div><br>
${["checkbox", "radio"].map((t) => `<div>${[1, 2].map((n) => `<input type="${t}" id="${t}${n}"><label for="${t}${n}" id="${t}-label${n}">R${n}</label>`).join(" ")}</div>`).join("<br>")}</div>`);
    const tap = await phone!.newPage();
    await tap.goto(page.url());
    const lost = await tap.evaluate(() => ["zoom", "shade", "t1", "t2", "field", "checkbox-label1", "radio-label1"].filter((id) => {
      const r = document.getElementById(id)!.getBoundingClientRect();
      for (let y = r.top + 0.5; y < r.bottom; y++) for (let x = r.left + 0.5; x < r.right; x++) {
        const hit = document.elementFromPoint(x, y)?.closest("button, input, label");
        if (hit && hit.id !== id && hit.id !== id.replace("-label", "")) return true;
      }
      return false;
    }));
    ok(!lost.length, `${era}: touch, ${way}: no control takes a tap on the one beside it (lost: ${lost})`);
    await tap.close();
  }
  await phone?.close();

  await show(`<table class="list-view"><tbody><tr aria-selected="true"><td class="sorted"><span class="name" id="name">One</span></td></tr><tr aria-selected="true"><td class="sorted" id="cell">Two</td></tr><tr><td class="sorted"><span class="name" id="plain">Three</span></td></tr></tbody></table>
<button aria-disabled="true" id="dim">A</button><button disabled id="off">A</button><button id="push">A</button><button aria-disabled="true" aria-pressed="true" id="held">A</button>
<ul class="listbox" id="list"><li>One</li></ul><select id="popup"><option>Geneva</option></select>`);
  const looks = () => page.evaluate(() => Object.fromEntries(["name", "cell", "plain", "dim", "off", "push", "held", "list"].map((id) => { const c = getComputedStyle(document.getElementById(id)!); return [id, { fg: c.color, bg: c.backgroundColor, adjust: c.forcedColorAdjust, paper: c.printColorAdjust }]; })));
  if (ENGINE === "chromium") {
    await page.emulateMedia({ forcedColors: "active" });
    const c = await looks();
    ok([c.name, c.cell].every((x) => x.adjust === "none" && x.bg !== c.plain.bg && x.fg !== x.bg), `${era}: forced colours mark a selected list-view row, its text readable (${JSON.stringify([c.name, c.cell, c.plain])})`);
    ok(c.dim.fg === c.off.fg && c.dim.fg !== c.push.fg && c.held.bg === c.dim.bg, `${era}: forced colours dim an aria-disabled button, pressed or not (${JSON.stringify([c.dim, c.off, c.push, c.held])})`);
    await page.emulateMedia({ forcedColors: null });
  }
  await page.emulateMedia({ media: "print" });
  const p = await looks();
  ok(p.name.paper === "exact" && p.cell.paper === "exact" && p.plain.paper !== "exact", `${era}: a selected list-view row is printed as chosen`);
  if (era === "nextstep") ok(p.list.paper === "exact", "nextstep: a list box is printed with its edge");
  ok(["none", ""].includes(await page.evaluate(() => CSS.supports("selector(::picker-icon)") ? getComputedStyle(document.getElementById("popup")!, "::picker-icon").content : "")), `${era}: nothing is printed over a pop-up's title`);
  await page.emulateMedia({ media: null });
}

// Moves by one pixel, transitions a page sets itself, and neighbours that keep their taps.
{
  const box = () => page.evaluate(() => { const r = document.querySelector("#w")!.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round) as [number, number, number, number]; });
  const win = (style: string) => `<div class="window" id="w" style="position:absolute;${style}"><div class="title-bar"><h2 class="title">Doc</h2></div><div class="window-pane">text</div></div>`;
  const key = async (k: string) => { const a = await box(); await page.focus("#w .clio-move"); await page.keyboard.press(k); await page.waitForTimeout(30); const b = await box(); return b.map((n, i) => n - a[i]!).join(); };
  for (const zoom of [2, 3]) {
    await load("platinum", `<div style="zoom:${zoom};position:relative;width:300px;height:200px">${win("left:50px;top:50px;width:120px")}</div>`);
    const d = [await key("Shift+ArrowLeft"), await key("Shift+ArrowRight"), await key("Shift+ArrowUp"), await key("Shift+ArrowDown")];
    ok(d.join(" ") === `-${zoom},0,0,0 ${zoom},0,0,0 0,-${zoom},0,0 0,${zoom},0,0`, `zoom ${zoom}: Shift and an arrow moves a window one of its pixels, each way (${d.join(" ")})`);
  }
  await load("platinum", win("left:30px;right:30px;top:50px"));
  ok(await key("Shift+ArrowRight") === "1,0,0,0", "a window stretched between two edges keeps its width when moved 1px");
  await load("platinum", `<script>document.documentElement.dir = "rtl"</script>${win("right:40px;top:50px;width:240px")}`);
  ok(await key("Shift+ArrowLeft") === "-1,0,0,0", "right to left: a window held at the right moves 1px");
  await load("platinum", `<style>.window { transition: all .2s !important }</style>${win("left:50px;top:50px;width:240px")}`);
  ok(await key("ArrowRight") === "16,0,0,0", "an !important transition does not change how far a window moves");
  await load("platinum", win("left:50px;top:50px;width:240px;transition-property:opacity;transition-duration:.5s")); await key("ArrowRight");
  ok(await page.evaluate(() => { const c = getComputedStyle(document.querySelector("#w")!); return `${c.transitionProperty} ${c.transitionDuration}`; }) === "opacity 0.5s", "moving a window keeps its own transition");

  await load("platinum", `<style>:root { --d: .4s }</style>${win("left:50px;top:50px;width:240px;transition:opacity var(--d)")}`); await key("ArrowRight");
  ok(await page.evaluate(() => getComputedStyle(document.querySelector("#w")!).transitionProperty) === "opacity", "moving a window keeps a transition written with var()");
  await load("platinum", win("right:20px;bottom:20px;width:200.5px;height:100.5px"));
  for (let i = 0; i < 4; i++) { await key("ArrowRight"); await key("ArrowDown"); }
  const past = await page.evaluate(() => { const r = document.querySelector("#w")!.getBoundingClientRect(), d = document.documentElement; return [r.right - d.clientWidth, r.bottom - innerHeight]; });
  ok(past.every((n) => n <= 0), `a window half a pixel wide of whole stays on the page (${past})`);
  await load("platinum", `<div style="zoom:.5;position:relative;width:601px;height:401px">${win("left:40px;right:1px;top:40px;height:100px")}</div>`);
  const wide = await box(); for (let i = 0; i < 4; i++) await key("Shift+ArrowRight");
  ok((await box())[2] === wide[2], `zoom .5: a stretched window at the end of its room keeps its width (${wide} ${await box()})`);
  // Nor is the shade of another window: two moved in turn stay on the page.
  await load("drawingboard", `<div class="window" id="v" style="position:absolute;left:50px;top:40px;width:200px"><div class="title-bar"><h2 class="title">A</h2></div><div class="window-pane">a</div></div>${win("left:300px;top:200px;width:180px")}`);
  const drag = async (sel: string, dx: number, dy: number) => { const r = (await page.locator(`${sel} .title`).boundingBox())!; await page.mouse.move(r.x + 5, r.y + 5); await page.mouse.down(); await page.mouse.move(Math.max(0, Math.min(r.x + 5 + dx, size.width - 1)), Math.max(0, Math.min(r.y + 5 + dy, size.height - 1))); await page.mouse.up(); await page.waitForTimeout(30); };
  const size = page.viewportSize()!;   // the pointer stays on the page: Playwright's Firefox sends no moves outside it
  for (const sel of ["#v", "#w", "#v", "#w"]) { await drag(sel, -60, -60); await drag(sel, 1500, 900); }
  const both = await page.evaluate(() => ["#v", "#w"].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [Math.round(r.right - document.documentElement.clientWidth), Math.round(r.bottom - innerHeight)]; }).flat());
  ok(both.every((n) => n === 0), `two windows dragged to the corner in turn stop at the page's edge (${both})`);
  await load("system6", `<div style="position:relative;overflow:auto;width:400px;height:200px"><div style="width:600px;height:150px"></div>${win("left:20px;top:20px;width:150px")}</div>`);
  const inner = () => page.evaluate(() => { const w = document.querySelector<HTMLElement>("#w")!; return w.offsetLeft + w.offsetWidth; });
  for (let i = 0; i < 40; i++) await key("ArrowRight");
  ok(await inner() === 600, `a window moved by key reaches the end of what its container scrolls (${await inner()})`);
  await load("system7", `<div style="position:relative;overflow:auto;width:420px;height:300px;border:3px solid;zoom:1.5">${win("left:250px;top:20px;width:160.5px")}</div>`);
  const ends: number[] = []; for (let i = 0; i < 9; i++) { await key("ArrowRight"); if (i % 3 === 2) ends.push(await page.evaluate(() => document.querySelector<HTMLElement>("#w")!.offsetLeft)); }
  ok(new Set(ends).size === 1, `a window of a broken width stops at a zoomed container's edge (${ends})`);
  await load("platinum", `<div id="o" style="overflow:auto;width:400px;height:300px"><div style="position:relative;width:600px;height:500px"><div class="window" style="position:absolute;left:400px;top:380px;width:190px"><div class="title-bar"><h2 class="title">A</h2></div><div class="balloon" style="position:absolute;left:120px;top:0;width:200px">Help</div></div>${win("left:300px;top:300px;width:150px")}</div></div>`);
  const outer = await page.evaluate(() => { const o = document.querySelector("#o")!; o.scrollLeft = 9999; return o.scrollLeft; });
  await page.evaluate(() => document.querySelector<HTMLElement>("#w .clio-move")!.focus({ preventScroll: true })); await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(60);
  ok(outer > 200 && await page.evaluate(() => document.querySelector("#o")!.scrollLeft) === outer, "moving a window scrolls nothing round it");
  ok(await page.evaluate(() => document.adoptedStyleSheets.length) === 0, "moving a window leaves no style sheet behind");
  // The shade a frame throws is not room to move in.
  for (const era of ["platinum", "drawingboard"]) for (const dir of ["ltr", "rtl"]) {
    const side = dir === "rtl" ? "left" : "right";
    await load(era, `<script>document.documentElement.dir = "${dir}"</script>${win(`${side}:20px;bottom:20px;width:200px;height:120px`)}`);
    for (let i = 0; i < 5; i++) { await key(dir === "rtl" ? "ArrowLeft" : "ArrowRight"); await key("ArrowDown"); }
    const out = await page.evaluate(() => { const r = document.querySelector("#w")!.getBoundingClientRect(); return [-r.left, r.right - document.documentElement.clientWidth, r.bottom - innerHeight].map(Math.round); });
    ok(out.every((n) => n <= 0), `${era}, ${dir}: a window moved by key stops at the page's edge (${out})`);
  }

  await load("drawingboard", `<dialog class="modal-dialog" id="t" style="margin:0;top:50%;left:50%;translate:-50% -50%"><p>Some words</p><button>OK</button></dialog>`);
  const edge = await page.evaluate(() => { const t = document.querySelector<HTMLDialogElement>("#t")!; t.showModal(); const c = getComputedStyle(t); return `${c.borderTopWidth} ${c.borderTopColor} ${t.scrollWidth - t.clientWidth} ${t.scrollHeight - t.clientHeight}`; });
  ok(/^1px rgb\(\d+, \d+, \d+\) 0 0$/.test(edge), `Drawing Board: a modal dialog with a transform has a line for an edge, and nothing to scroll (${edge})`);
  for (const era of ["platinum", "drawingboard", "nextstep"]) {
    const body = `<select size="3" id="on"><option selected>A</option></select><select size="3" id="off" disabled><option selected>A</option></select><div class="combo-box"><input type="text" disabled><button type="button" aria-label="Choose" disabled id="cb"></button></div>`;
    await (era === "nextstep" ? loadNx(body) : load(era, body));
    const [on, off] = await page.evaluate(() => ["#on", "#off"].map((s) => getComputedStyle(document.querySelector(`${s} option`)!).color));
    ok(on !== off, `${era}: the chosen row of a disabled list box is dimmed (${off})`);
    if (era === "nextstep") ok(await page.evaluate(() => getComputedStyle(document.querySelector(".combo-box")!, "::after").filter) !== "none", "nextstep: a disabled combo box has a dimmed arrow");
  }

  const phone = ENGINE === "firefox" ? null : await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });
  if (phone) {
    const tap = await phone.newPage();
    for (const era of ["system6", "system7", "drawingboard", "platinum"]) {
      await load(era, `<input type="checkbox" id="c" aria-label="x"> <input type="text" id="f"><p><label for="a">Bold</label> <input type="checkbox" id="a"> <label for="b" id="l">Italic</label> <input type="checkbox" id="b"></p><div><button class="disclosure" id="h1" aria-label="1"></button> One</div><div><button class="disclosure" id="h2" aria-label="2"></button> Two</div><table><tr><td><input type="checkbox" id="k1" aria-label="k"></td><td><button type="button" class="disclosure" id="k2" aria-label="k"></button> Folder</td></tr></table><table>${[1, 2].map((n) => `<tr><td>Copies <span class="little-arrows"><button type="button" class="up" id="u${n}" aria-label="u"></button><button type="button" class="down" id="d${n}" aria-label="d"></button></span></td></tr>`).join("")}</table><p style="width:200px"><input type="checkbox" id="s"><label for="s" id="sl">I agree to the <a href="#">terms of service</a> and the <b>privacy</b> policy</label></p><table class="list-view">${[1, 2].map((n) => `<tr><td><input type="checkbox" id="r${n}" aria-label="r"> <button class="disclosure" id="t${n}" aria-label="t"></button> Row</td></tr>`).join("")}</table>`);
      await tap.goto(page.url()); await tap.evaluate(() => document.fonts.ready);
      const hit = await tap.evaluate(() => ([["f", 6, .5], ["l", 6, .5], ["h1", 5, .8], ["r1", 6, .95], ["r1", 2, .5], ["r1", 11, .5], ["t1", 5, .9], ["k1", 6, .5], ["k1", 11, .5], ["d1", 5, .9], ["u2", 5, .1]] as const).map(([id, x, y]) => { const r = document.getElementById(id)!.getBoundingClientRect(); return document.elementFromPoint(r.left + x, r.top + r.height * y)!.id; }).join());
      ok(await tap.evaluate(() => getComputedStyle(document.querySelector("#sl")!).display) === "inline", `${era}: on touch screens a label after its box keeps its text in one run`);
      const lines = await tap.evaluate(() => { const l = document.querySelector<HTMLElement>("#sl")!; l.style.fontSize = "28px"; const cs = getComputedStyle(l); return parseFloat(cs.lineHeight) / parseFloat(cs.fontSize); });
      ok(lines >= 1.25, `${era}: on touch screens the lines of a large label keep apart (${lines})`);
      ok(hit === "f,l,h1,r1,r1,r1,t1,k1,k1,d1,u2", `${era}: on touch screens a check box or triangle leaves its neighbours their taps (${hit})`);
    }
    await phone.close();
  }

  for (const era of ["system6", "system7", "drawingboard", "platinum"]) {
    await load(era, `<table class="list-view"><tr aria-selected="true"><td class="sorted"><span class="name" id="n"><a href="#" id="k">Report</a></span></td></tr></table>`);
    ok(await page.evaluate(() => getComputedStyle(document.querySelector("#k")!).color === getComputedStyle(document.querySelector("#n")!).color), `${era}: a link in a selected row takes the selection's ink`);
  }
}

{ // Over a network, the first drag to an era finds its pictures already there.
  const seen = new Set<string>(); let refused = 0, open = 0, most = 0;
  const server = createServer((q, r) => {
    const file = join(root, "docs", decodeURIComponent(new URL(q.url!, "http://x").pathname).replace(/\/$/, "/index.html"));
    const type = ({ ".html": "text/html", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" } as Record<string, string>)[extname(file)];
    if (!existsSync(file)) return void r.writeHead(404).end();
    // like a busy host, it refuses every tenth picture once
    if (/\/art\//.test(file) && !seen.has(file)) { seen.add(file); if (seen.size % 10 === 0) { refused++; return void r.writeHead(503).end(); } }
    r.writeHead(200, { "cache-control": "public, max-age=0, must-revalidate", ...(type && { "content-type": type }) }); r.end(readFileSync(file));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const site = await browser.newPage({ viewport: { width: 1100, height: 760 } }), asked: string[] = [];
  site.on("request", (q) => { if (/\/art\/.*\.(png|svg)$/.test(q.url())) { asked.push(q.url()); most = Math.max(most, ++open); } });
  for (const over of ["requestfinished", "requestfailed"] as const) site.on(over as "requestfinished", (q) => { if (/\/art\/.*\.(png|svg)$/.test(q.url())) open--; });
  await site.goto(`http://127.0.0.1:${(server.address() as { port: number }).port}/`, { waitUntil: "load" });
  let n = 0;   // until no more pictures arrive for a second and a half, 30 s at most
  for (let i = 0, quiet = 0; i < 60 && quiet < 3; i++) { quiet = n > 40 && asked.length === n && !open ? quiet + 1 : 0; n = asked.length; await site.waitForTimeout(500); }
  n = asked.length;
  for (const v of ["200", "100", "0", "300"]) { await site.locator("#era-slider").evaluate((s, v) => { (s as HTMLInputElement).value = v; s.dispatchEvent(new Event("input", { bubbles: true })); }, v); await site.waitForTimeout(150); }
  const late = asked.slice(n).map((u) => u.split("/").pop());
  ok(n > 40 && !late.length, `era slider: the eras' pictures are loaded before the first drag (${n}; late: ${late})`);
  ok(refused > 5 && most <= 28, `era slider: the pictures are asked for in batches, and a refused one again (${refused} refused; at most ${most} at once)`);
  await site.close(); await new Promise((done) => server.close(done));
}

{ // The website's era slider: a drag mixes two eras, a stop near one is that era as it always is.
  const site = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  site.on("pageerror", (e) => errors.push(e.message));
  await site.goto(pathToFileURL(join(root, "docs/zh-hans/index.html")).href);
  const now = () => site.evaluate(() => { const h = document.documentElement, s = document.querySelector<HTMLInputElement>("#era-slider")!; return [h.dataset.era, h.dataset.eraMorph ?? "", document.querySelector<HTMLSelectElement>("#era")!.selectedOptions[0].text.replace("Mac OS 9 ", "").replace(" ", "").toLowerCase(), s.value].join(); });
  const paint = () => site.evaluate(() => { const c = getComputedStyle(document.documentElement); return [...c].filter((n) => n.startsWith("--clio-") && n !== "--clio-era-mix").sort().map((n) => c.getPropertyValue(n)).join("|"); });
  await site.selectOption("#era", "platinum");
  const plain = await paint();
  ok(await now() === "platinum,,platinum,300", `era slider: follows the pop-up (${await now()})`);
  const box = (await site.locator("#era-slider").boundingBox())!, at = (n: number) => box.x + 8 + (box.width - 16) * n;
  await site.mouse.move(at(1), box.y + 7); await site.mouse.down(); await site.mouse.move(at(.8), box.y + 7, { steps: 4 });
  ok(/^drawingboard,drawingboard-platinum,drawingboard,/.test(await now()) && await paint() !== plain, `era slider: a drag stops between two eras (${await now()})`);
  await site.mouse.move(at(.98), box.y + 7, { steps: 4 }); await site.mouse.up();
  ok(await now() === "platinum,,platinum,300" && await paint() === plain, `era slider: let go near an era, the page is that era again (${await now()})`);
  await site.locator("#era-slider").press("ArrowLeft");
  ok(await now() === "platinum,drawingboard-platinum,platinum,275", `era slider: an arrow key goes a quarter of the way (${await now()})`);
  await site.selectOption("#era", "platinum");
  ok(await now() === "platinum,,platinum,300" && await paint() === plain, `era slider: between two eras the pop-up can still choose the nearest (${await now()})`);
  await site.mouse.move(at(1), box.y + 7); await site.mouse.down(); await site.mouse.move(at(.45), box.y + 7, { steps: 4 }); await site.mouse.up();
  const stops: string[] = []; for (let i = 0; i < 5; i++) { await site.keyboard.press("ArrowRight"); stops.push((await now()).split(",")[3]); }
  await site.keyboard.press("PageDown"); stops.push((await now()).split(",")[3]);
  ok(stops.join() === "150,175,200,225,250,200", `era slider: keys go by quarters and eras from wherever a drag stopped (${stops})`);
  await site.locator(".era-marks a").nth(1).click();
  ok(await now() === "system7,,system7,100", `era slider: a name under it goes to that era (${await now()})`);
  await site.close();
}

ok(errors.length === 0, "no page errors: " + errors.join("; "));
await browser.close();
console.log(failed ? `FAIL ${failed} of ${passed + failed} behaviour checks (${ENGINE})` : `ok ${passed} behaviour checks (${ENGINE})`);
process.exit(failed ? 1 : 0);
