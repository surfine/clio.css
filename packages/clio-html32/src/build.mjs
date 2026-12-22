// clio.html32 — Compile static sites and clio.css pages into pure HTML 3.2 + GIFs
// for vintage Classic Mac browsers (Netscape 3/4, IE 3-5, System 6/7, Mac OS 8/9).
import { chromium } from "playwright";
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, readdirSync, statSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, relative, posix, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { encodeGif } from "./gif.mjs";
import { decodePng } from "./png.mjs";
import { reduce, oneBit } from "./quantize.mjs";
import { encodeText } from "./encode.mjs";
import { checkLinks } from "./checklinks.mjs";
import { downgradeHTML5, inlineStyleToHTML32 } from "./downgrade.mjs";
import { esc, imgMap, windowFrame, menuHTML, pageBody } from "./chrome.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const flag = k => process.argv.includes("--" + k);
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };

const SRC = arg("src");
const OUT = arg("out", join(process.cwd(), "dist-html32"));
const BASE = arg("base", "/");
const ORIGIN = arg("origin", "http://classicmac.top/");
const ERA = arg("era", "system7");
// Desktop colours and patterns are clio.css's --clio-desktop for each era. Window frames and menu bars
// are measured from clio.css at build time (measureFrame, measureMenus).
const ALL_ERAS = {
  system6:      { deskBg: "#808080", deskTile: "s6-desk.gif", css: "clio.css",          layout: "bar" },
  system7:      { deskBg: "#888888", deskTile: "s7-desk.gif", css: "clio.css",          layout: "bar" },
  platinum:     { deskBg: "#4a71ab", deskTile: "",            css: "clio.css",          layout: "bar" },
  drawingboard: { deskBg: "#4a71ab", deskTile: "",            css: "clio.css",          layout: "bar" },
  nextstep:     { deskBg: "#555577", deskTile: "",            css: "clio.nextstep.css", layout: "column" },
};
if (!ALL_ERAS[ERA]) { console.error(`--era must be one of: ${Object.keys(ALL_ERAS).join(", ")}`); process.exit(2); }
const ERA_CONFIG = ALL_ERAS[ERA];
// clio.css: --clio <file> for the build era, else this repository's dist/, else the installed clio.css package.
const cssPath = name => {
  const local = join(here, "../../../dist", name);
  if (existsSync(local)) return local;
  try { return createRequire(import.meta.url).resolve(`clio.css/dist/${name}`); } catch { return local; }
};
const CLIO = arg("clio", cssPath(ERA_CONFIG.css));
const cssFor = era => era === ERA ? CLIO : cssPath(ALL_ERAS[era].css);
const DEPTH = arg("depth", ERA === "system6" ? "1bit" : "auto");
const STATIC_ONLY = flag("static-only");
const PRESET = arg("preset", "auto");
const CHECK_LINKS = flag("check-links");

if (!SRC) { console.error("--src <site dir> is required"); process.exit(2); }
// Site settings: --config <file>, else html32.json in the source site. All optional:
//   title         the site's name (NeXTSTEP main menu title; default: the home page's title)
//   menus         [{ label, items: [{ label, href } | { sep: true }] }]; href is a source page or a URL
//   skip          source pages to leave out
//   pictureQuery  added to a page's address when its data-html32="picture" elements are drawn,
//                 with {era} replaced by --era (a clio.css site that takes ?era= draws them in that era)
const configFile = arg("config", existsSync(join(SRC, "html32.json")) ? join(SRC, "html32.json") : "");
const CONFIG = configFile ? JSON.parse(readFileSync(configFile, "utf8")) : {};
if (!existsSync(CLIO)) { console.error(`clio.css not found at ${CLIO}`); process.exit(2); }

const W = 680, TW = W - 2 - 16;
const BUDGET = { bytes: 100 * 1024, images: 30 };
const SLICE = 320;

mkdirSync(OUT, { recursive: true });
for (const n of readdirSync(OUT)) rmSync(join(OUT, n), { recursive: true, force: true });
for (const d of ["g", "i", "art", "t", "f"]) mkdirSync(join(OUT, d), { recursive: true });
for (const a of ["sp.gif", "s7-desk.gif"]) copyFileSync(join(here, "assets", a), join(OUT, "art", a));
// Always emit s6-desk.gif so runtime ?era=system6 can use it too.
{
  const b = Buffer.from([0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 0]);
  writeFileSync(join(OUT, "art", "s6-desk.gif"), encodeGif(b, 2, 2));
}
writeFileSync(join(OUT, "blank.html"), `<html><body bgcolor="${ERA_CONFIG.deskBg}"></body></html>\n`);

// ---- Source pages ----------------------------------------------------------------------------
// Skips dot files, node_modules and the output directory when --out is inside --src.
const outAbs = resolve(OUT);
const walk = d => readdirSync(d).flatMap(n => {
  const p = join(d, n);
  if (n.startsWith(".") || n === "node_modules" || resolve(p) === outAbs) return [];
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(SRC);
const pagesSrc = files.filter(f => /\.html?$/i.test(f)).map(f => relative(SRC, f).split("\\").join("/")).filter(f => !(CONFIG.skip || []).includes(f)).sort();
const pageSet = new Set(pagesSrc);
const decode = buf => {
  if (!buf.some(b => b > 127)) return { text: buf.toString("latin1"), enc: "us-ascii" };
  // UTF-8 (bytes of another charset are almost never valid UTF-8): the page goes out in the old charset
  // that holds more of its text, or as ASCII when it has no Chinese
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^\ufeff/, "");
    if (!/[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(text)) return { text, enc: "us-ascii" };
    // GB2312 proper is two bytes from A1 up; what the GBK table adds (Traditional characters among them)
    // an old Mac's Simplified Chinese fonts do not have
    const cjk = [...new Set(text.match(/[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/g))];
    const missed = enc => cjk.filter(c => { const b = encodeText(c, enc); return b.length !== 2 || (enc === "gb2312" && (b[0] < 0xa1 || b[1] < 0xa1)); }).length;
    return { text, enc: missed("big5") < missed("gb2312") ? "big5" : "gb2312" };
  } catch { /* not UTF-8 */ }
  const score = t => { const n = t.match(/[^\x00-\x7f]/g) || []; return n.filter(c => /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(c)).length / (n.length || 1); };
  const gb = new TextDecoder("gb18030").decode(buf), b5 = new TextDecoder("big5").decode(buf);
  return score(b5) > score(gb) + 0.1 ? { text: b5, enc: "big5" } : { text: gb, enc: "gb2312" };
};
// A page with no text outside ASCII is served as ISO 8859-1 to a Mac that reads it as Mac Roman, and
// Netscape 3 knows no numeric reference above 255: typographic punctuation is written in ASCII.
const PLAIN = { "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2013": "-", "\u2014": "--", "\u2026": "...", "\u2192": "->", "\u2190": "<-",
  "\u00d7": "x", "\u2318": "Cmd-", "\u2325": "Option-", "\u21e7": "Shift-", "\u2303": "Control-", "\u2022": "&#183;", "\u00a0": "&nbsp;", "\u2265": ">=", "\u2264": "<=", "\u2212": "-" };
// A window's title bar is drawn in the Mac's own script: a title with no Chinese in it, on a Chinese page
// too, has its dashes and quotes written in ASCII, so a Mac without the language kit shows them right.
const plainTitle = t => /[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(t) ? t : t.replace(/[\u00a0-\u2318]/g, c => (PLAIN[c] ?? c).replace(/^&.*;$/, " "));
const encodeOut = (s, enc) => {
  s = s.replace(/\ufffd/g, "");   // bytes the source's own charset does not define
  return encodeText(enc === "us-ascii" ? s.replace(/[\u00a0-\u2318]/g, c => PLAIN[c] ?? c) : s, enc);
};

// ---- Renderer --------------------------------------------------------------------------------
const browser = await chromium.launch({ args: ["--disable-gpu-rasterization"] });   // the GPU can draw a pixel one shade off, now and then
const ctxB = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 1400, height: 1000 } });
ctxB.setDefaultTimeout(180000);   // a busy machine draws slowly, not wrongly
const chrome = await ctxB.newPage();
const reading = `
  .doc { width:${TW}px; font-family:var(--clio-font-text); font-size:12px; line-height:16px; color:#000; background:#fff; }
  .doc a[href] { color:#0000cc; text-decoration:underline; }
  .doc h1 { font-family:var(--clio-font-chrome); font-size:24px; line-height:28px; margin:4px 0 12px; }
  .doc h2 { font-family:var(--clio-font-chrome); font-size:16px; line-height:20px; margin:16px 0 8px; }
  .doc h3, .doc h4, .doc h5, .doc h6 { font-family:var(--clio-font-chrome); font-size:12px; line-height:16px; margin:12px 0 4px; }
  .doc p, .doc ul, .doc ol, .doc table, .doc pre, .doc dl, .doc .run { margin:0 0 12px; }
  .doc ul, .doc ol { padding-left:24px; }
  .doc li { margin:0; }
  .doc b, .doc strong { font-weight:normal; text-shadow:1px 0 0 currentColor; }
  .doc pre { font-family:var(--clio-font-mono, monospace); white-space:pre-wrap; }
  .doc img { max-width:${TW}px; height:auto; }
  .doc table { border-collapse:separate; }
  .doc td, .doc th { vertical-align:top; }
  .doc * { max-width:${TW}px; }
`;
const renderHtmlPath = join(OUT, ".render.tmp.html");
const docHtmlPath = join(OUT, ".doc.tmp.html");
const shellFor = era => `<!doctype html><html lang="zh-CN" data-era="${era}"><head><meta charset="utf-8">
<link rel="stylesheet" href="file://${cssFor(era)}"><style>${reading}</style></head>
<body style="margin:0;padding:20px;background:#fff"><div id="stage"></div></body></html>`;
async function loadEra(era) {
  writeFileSync(renderHtmlPath, shellFor(era));
  await chrome.goto("file://" + renderHtmlPath);
  await chrome.evaluate(() => document.fonts.ready);
}
await loadEra(ERA);

const rawOf = png => decodePng(png).rgb;
// Chrome and text have a handful of exact colours; a picture with more than 256 is cut to 256.
const gifOf = (raw, w, h) => encodeGif(raw, w, h) || encodeGif(reduce(raw, w, h, 256), w, h);
const gifBytes = new Map();
function store(gif) {
  const hash = createHash("sha1").update(gif).digest("hex").slice(0, 16), url = `${BASE}g/${hash}.gif`;
  if (!gifBytes.has(url)) { writeFileSync(join(OUT, "g", hash + ".gif"), gif); gifBytes.set(url, gif.length); }
  return url;
}

const memo = new Map();
let stageQueue = Promise.resolve();
const withStage = fn => {
  const next = stageQueue.then(fn, fn);
  stageQueue = next.catch(() => {});
  return next;
};
async function snapHTML(key, html, width = 0) {
  if (memo.has(key)) return memo.get(key);
  return withStage(async () => {
    if (memo.has(key)) return memo.get(key);
    await chrome.evaluate(([h, w]) => { document.getElementById("stage").innerHTML = `<div id="t" class="clio" style="display:inline-block;background:#fff;vertical-align:top;${w ? `width:${w}px;` : ""}">${h}</div>`; }, [html, width]);
    await chrome.evaluate(() => document.fonts.ready);
    const r = await chrome.evaluate(() => {
      const t = document.getElementById("t").getBoundingClientRect();
      const areas = [...document.querySelectorAll("#t [data-href]")].flatMap(a => [...a.getClientRects()].map(b => ({ href: a.dataset.href, alt: a.textContent.trim(), x: Math.floor(b.x - t.x), y: Math.floor(b.y - t.y), w: Math.ceil(b.width), h: Math.ceil(b.height) })));
      return { x: t.x, y: t.y, w: Math.ceil(t.width), h: Math.ceil(t.height), areas };
    });
    const png = await chrome.screenshot({ clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
    const out = { url: store(gifOf(rawOf(png), r.w, r.h)), w: r.w, h: r.h, areas: r.areas };
    memo.set(key, out); return out;
  });
}
// ---- Window frames, measured from clio.css ----------------------------------------------------
const hex = (raw, W, x, y) => { const o = (y * W + x) * 3; return "#" + [raw[o], raw[o + 1], raw[o + 2]].map(v => v.toString(16).padStart(2, "0")).join(""); };
function crop(raw, W, x, y, w, h) {
  const rows = Buffer.alloc(w * h * 3);
  for (let r = 0; r < h; r++) raw.copy(rows, r * w * 3, ((y + r) * W + x) * 3, ((y + r) * W + x + w) * 3);
  return { url: store(gifOf(rows, w, h)), w, h };
}
// One clio.css window drawn on magenta, so whatever is not magenta around it is its shadow.
async function windowShot(title, active, width) {
  await chrome.evaluate(([t, a, w]) => {
    document.getElementById("stage").innerHTML = `<div id="wrap" style="display:inline-block;padding:12px;background:#ff00ff"><div class="window${a ? "" : " inactive"}" style="width:${w}px;margin:0"><div class="title-bar"><button class="close" aria-label="Close"></button><h3 class="title"></h3><button class="resize" aria-label="Zoom"></button></div><div class="window-pane" style="height:120px"></div></div></div>`;
    document.querySelector("#wrap .title").textContent = t;
  }, [title, active, width]);
  await chrome.evaluate(() => document.fonts.ready);
  const g = await chrome.evaluate(() => {
    const n = v => Math.round(parseFloat(v) || 0), R = e => e.getBoundingClientRect();
    const wrap = document.getElementById("wrap"), win = wrap.querySelector(".window"), pane = wrap.querySelector(".window-pane");
    const W = R(wrap), r = R(win), p = R(pane), cs = getComputedStyle(win), ps = getComputedStyle(pane);
    return {
      clip: { x: Math.round(W.x), y: Math.round(W.y), width: Math.round(W.width), height: Math.round(W.height) },
      x: Math.round(r.x - W.x), y: Math.round(r.y - W.y), w: Math.round(r.width), h: Math.round(r.height), b: n(cs.borderTopWidth),
      px: Math.round(p.x - W.x) + n(ps.borderLeftWidth), py: Math.round(p.y - W.y) + n(ps.borderTopWidth),
      pr: Math.round(p.right - W.x) - n(ps.borderRightWidth), pb: Math.round(p.bottom - W.y) - n(ps.borderBottomWidth),
    };
  });
  const png = await chrome.screenshot({ clip: g.clip });
  return { ...g, raw: rawOf(png), W: g.clip.width };
}
// Frame of an era: border width and colour, the bands between border and pane (one colour per
// pixel column, sampled halfway down the pane), and the 1px drop shadow if the era has one.
const frames = {};
async function measureFrame(era) {
  if (frames[era]) return frames[era];
  const fr = { border: 0, borderColor: {}, bandL: {}, bandR: {}, shadow: {}, paper: "#ffffff" };
  for (const [s, active] of [["a", true], ["i", false]]) {
    const g = await withStage(() => windowShot("x", active, 200));
    const px = (x, y) => hex(g.raw, g.W, x, y), mid = g.py + 60, ix = g.x + g.b, ir = g.x + g.w - g.b;
    fr.border = g.b;
    fr.borderColor[s] = g.b ? px(g.x, mid) : "";
    fr.bandL[s] = Array.from({ length: Math.max(0, g.px - ix) }, (_, k) => px(ix + k, mid));
    fr.bandR[s] = Array.from({ length: Math.max(0, ir - g.pr) }, (_, k) => px(g.pr + k, mid));
    const sh = px(g.x + g.w, mid);
    fr.shadow[s] = sh === "#ff00ff" ? "" : sh;
  }
  return (frames[era] = fr);
}
// Head (title bar down to the pane) and foot (below the pane: size box, resize bar) of one window.
const winKey = (title, active, width) => createHash("sha1").update(`${title}|${active ? 1 : 0}|${width}`).digest("hex").slice(0, 10);
const titleSpecs = new Map(); // winKey -> { title, active, width }
async function titleParts(era, title, active, width) {
  const key = `parts|${era}|${active}|${width}|${title}`;
  if (memo.has(key)) return memo.get(key);
  return withStage(async () => {
    if (memo.has(key)) return memo.get(key);
    const g = await windowShot(title, active, width);
    const ix = g.x + g.b, iy = g.y + g.b, iw = g.w - 2 * g.b, ib = g.y + g.h - g.b;
    const out = { head: crop(g.raw, g.W, ix, iy, iw, g.py - iy), foot: ib > g.pb ? crop(g.raw, g.W, ix, g.pb, iw, ib - g.pb) : null };
    memo.set(key, out); return out;
  });
}
const isClassicMacSite = PRESET === "classicmac" || (PRESET === "auto" && pageSet.has("index.html") && decode(readFileSync(join(SRC, "index.html"))).text.includes("犄角旮旯"));
const staticOrHome = target => (pageSet.has(target) || (isClassicMacSite && target === "fonts.html")) ? `${BASE}${target}` : `${BASE}index.html`;
// The classicmac preset's menus. Other sites get theirs from the settings file, or one menu of
// their pages (genericMenus, below).
const MENU_DEFS = [
  { key: "file", label: "文件", alt: "File", staticHref: () => `${BASE}index.html`, items: [
    { label: "主页", alt: "Home", href: `${BASE}index.html` },
    { label: "原站页面", alt: "Original Page", href: "__ORIGIN_PAGE__" },
    { sep: true },
    { label: "关闭菜单", alt: "Close Menu", href: "__CLOSE_MENU__" },
  ]},
  { key: "edit", label: "编辑", alt: "Edit", staticHref: () => staticOrHome("fonts.html"), items: [
    { label: "文字模式可全选与复制", alt: "Select and Copy in Text Mode", disabled: true },
    { sep: true },
    { label: "窗口切换：点非活动标题栏", alt: "Click Inactive Title Bar", disabled: true },
  ]},
  { key: "view", label: "显示", alt: "View", staticHref: (p, mode) => mode === "img" ? `${BASE}t/${p}` : `${BASE}${p}`, items: [
    { label: "以图片显示", alt: "Show Pictures", href: "__IMG_MODE__" },
    { label: "以文字显示", alt: "Show Text", href: "__TEXT_MODE__" },
    { label: "English 版", alt: "English", href: `${BASE}index_en.html` },
    { sep: true },
    { label: "System 6 (1-bit)", alt: "System 6", href: "__ERA_system6__" },
    { label: "System 7", alt: "System 7", href: "__ERA_system7__" },
    { label: "Mac OS 8/9 (Platinum)", alt: "Platinum", href: "__ERA_platinum__" },
    { label: "Drawing Board", alt: "Drawing Board", href: "__ERA_drawingboard__" },
    { label: "NeXTSTEP", alt: "NeXTSTEP", href: "__ERA_nextstep__" },
  ]},
  { key: "special", label: "特殊", alt: "Special", staticHref: () => staticOrHome("software.html"), items: [
    { label: "入门", alt: "Beginner", href: `${BASE}beginner.html` },
    { label: "硬件指南", alt: "Hardware", href: `${BASE}hardware.html` },
    { label: "软件指南", alt: "Software", href: `${BASE}software.html` },
    { label: "Mac OS X 专区", alt: "Mac OS X", href: `${BASE}macosx/index.html` },
  ]},
  { key: "help", label: "帮助", alt: "Help", staticHref: () => staticOrHome("help.html"), items: [
    { label: "Mac 帮助", alt: "Mac Help", href: `${BASE}help.html` },
    { label: "安装中文字体", alt: "Install Chinese Fonts", href: `${BASE}fonts.html` },
    { sep: true },
    { label: "关于本站", alt: "About", href: `${BASE}about.html` },
  ]},
];
// Menu bar of an era, closed and with each menu open. Mac OS eras: a bar across the top, cut after
// the last title; the page fills the rest with the bar's own colour. NeXTSTEP: the main menu panel.
async function measureMenus(era) {
  const layout = ALL_ERAS[era].layout, col = layout === "column";
  const defs = MENUS.map(({ key, label, alt, items }) => ({ key, label, alt, items }));
  const siteTitle = SITE_TITLE;
  const shoot = async clip => { const png = await chrome.screenshot({ clip }); return { url: store(gifOf(rawOf(png), clip.width, clip.height)), w: clip.width, h: clip.height }; };
  const draw = async active => {
    await chrome.evaluate(([defs, activeKey, col, siteTitle]) => {
      const lis = defs.map(d => {
        const btn = open => `<button role="menuitem"${col ? ` aria-haspopup="true"` : ""}${open ? ` aria-expanded="true"` : ""}>${d.label}</button>`;
        if (d.key !== activeKey) return `<li role="none">${btn(false)}</li>`;
        const sub = d.items.map(it => it.sep ? `<li role="separator"></li>` : `<li role="none"><button role="menuitem"${it.disabled ? ` aria-disabled="true"` : ""}>${it.label}</button></li>`).join("");
        return `<li role="none" class="open">${btn(true)}<ul class="menu" role="menu"${col ? ` aria-label="${d.label}"` : ""}>${sub}</ul></li>`;
      }).join("");
      document.getElementById("stage").innerHTML = `<div style="padding-bottom:300px;width:1100px"><ul class="menu-bar" role="menubar"${col ? ` aria-label="${siteTitle.replace(/[&<"]/g, "")}"` : ` style="width:1000px"`}>${lis}</ul></div>`;
    }, [defs, active, col, siteTitle]);
    await chrome.evaluate(() => document.fonts.ready);
    return chrome.evaluate(([defs, activeKey, col]) => {
      const m = document.querySelector(".menu-bar").getBoundingClientRect();
      const btns = [...document.querySelectorAll(".menu-bar > li > button")];
      const h = col ? Math.round(m.height) : Math.round(m.height) - 1;
      const w = col ? Math.round(m.width) : Math.ceil(btns[btns.length - 1].getBoundingClientRect().right - m.x);
      const boxes = btns.map((b, i) => {
        const r = b.getBoundingClientRect();
        return { key: defs[i].key, alt: defs[i].alt, x: Math.floor(r.x - m.x), y: col ? Math.floor(r.y - m.y) : 0, w: Math.ceil(r.width), h: col ? Math.ceil(r.height) : h };
      });
      const out = { bar: { x: Math.round(m.x), y: Math.round(m.y), width: w, height: h }, boxes,
        full: { x: Math.round(m.x), y: Math.round(m.y), width: Math.round(m.width), height: Math.round(m.height) } };
      const drop = activeKey && document.querySelector(".menu-bar .menu");
      if (drop) {
        const dr = drop.getBoundingClientRect(), items = [...drop.querySelectorAll(":scope > li")], areas = [];
        defs.find(d => d.key === activeKey).items.forEach((it, k) => {
          if (it.sep || it.disabled || !it.href) return;
          const r = items[k].getBoundingClientRect();
          areas.push({ href: it.href, alt: it.alt, x: Math.floor(r.x - dr.x), y: Math.floor(r.y - dr.y), w: Math.ceil(r.width), h: Math.ceil(r.height) });
        });
        out.drop = { clip: { x: Math.round(dr.x), y: Math.round(dr.y), width: Math.ceil(dr.width), height: Math.ceil(dr.height) },
          offsetX: Math.round(dr.x - m.x), offsetY: Math.round(dr.y - m.y), areas };
      }
      return out;
    }, [defs, active, col]);
  };
  return withStage(async () => {
    const closed = await draw("");
    const full = rawOf(await chrome.screenshot({ clip: closed.full })), fw = closed.full.width;
    const barFill = col ? "" : hex(full, fw, fw - 10, 2);
    const barLine = col ? "" : hex(full, fw, fw - 10, closed.full.height - 1);
    const closedBar = { ...(await shoot(closed.bar)), boxes: closed.boxes };
    const menus = {};
    for (const d of defs) {
      const o = await draw(d.key);
      menus[d.key] = {
        bar: { ...(await shoot(o.bar)), areas: o.boxes.map(b => ({ href: b.key === d.key ? "__CLOSE_MENU__" : `?menu=${b.key}`, alt: b.alt, x: b.x, y: b.y, w: b.w, h: b.h })) },
        drop: { ...(await shoot(o.drop.clip)), offsetX: o.drop.offsetX, offsetY: o.drop.offsetY, areas: o.drop.areas },
      };
    }
    return { layout, barFill, barLine, closedBar, menus };
  });
}
// All eras for the edge worker's ?era= switch: frames, menus and the head/foot of every window built.
async function exportEras() {
  if (STATIC_ONLY) return;
  const eras = {};
  for (const [name, cfg] of Object.entries(ALL_ERAS)) {
    if (!existsSync(cssFor(name))) continue;
    await loadEra(name);
    const frame = await measureFrame(name), m = await measureMenus(name), titles = {};
    for (const [k, t] of titleSpecs) titles[k] = await titleParts(name, t.title, t.active, t.width);
    // content pictures: System 6 takes the 1-bit copies, the colour eras the colour ones
    const images = name === "system6" ? (DEPTH === "1bit" ? "i" : "i1") : (DEPTH === "1bit" ? "ic" : "i");
    eras[name] = { deskBg: cfg.deskBg, deskTile: cfg.deskTile ? `${BASE}art/${cfg.deskTile}` : "", frame, ...m, titles, images };
  }
  writeFileSync(join(OUT, "art", "eras.json"), JSON.stringify({ default: ERA, title: SITE_TITLE, origin: ORIGIN, eras }));
}

// ---- HTML 3.2 building blocks --------------------------------------------------------------
const hEsc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const sp = (w, h) => `<img src="${BASE}art/sp.gif" width=${w} height=${h} alt="">`;
let mapSeq = 0;
const TOP = ` target="_top"`;
const img = (b, alt = "") => imgMap(b, { alt, name: `m${++mapSeq}` });
let FRAME, ERA_MENUS, MENUS = MENU_DEFS, SITE_TITLE = "Classic Mac", anyCjk = true;
// Menus for a site without a preset: the settings file's, else one menu listing the pages. A build for
// the edge worker adds View (pictures or text, the eras); on a file host each title opens a page of its
// own, m/<key>.html, with the menu down.
function genericMenus() {
  const href = h => /^[a-z][\w+.-]*:/i.test(h) ? h : (resolveHref(h, "index.html", "img") || h);
  let defs = CONFIG.menus;
  if (!defs) {
    const pages = [...plan.keys()].sort((a, b) => (b === "index.html") - (a === "index.html") || a.localeCompare(b)).slice(0, 24);
    defs = [{ label: "Pages", items: pages.map(p => ({ label: plan.get(p).winTitle.slice(0, 40), href: p })) }];
  }
  const menus = defs.map((d, i) => ({ key: `m${i + 1}`, label: d.label, alt: d.alt || d.label, staticHref: () => `${BASE}m/m${i + 1}.html`,
    items: d.items.map(it => it.sep ? { sep: true } : { label: it.label, alt: it.alt || it.label, href: href(it.href) }) }));
  if (!STATIC_ONLY) menus.push({ key: "view", label: "View", alt: "View", staticHref: () => `${BASE}index.html`, items: [
    ...(anyCjk ? [{ label: "Show Pictures", alt: "Show Pictures", href: "__IMG_MODE__" }, { label: "Show Text", alt: "Show Text", href: "__TEXT_MODE__" }, { sep: true }] : []),
    { label: "System 6", alt: "System 6", href: "__ERA_system6__" },
    { label: "System 7", alt: "System 7", href: "__ERA_system7__" },
    { label: "Mac OS 8/9 (Platinum)", alt: "Platinum", href: "__ERA_platinum__" },
    { label: "Drawing Board", alt: "Drawing Board", href: "__ERA_drawingboard__" },
    { label: "NeXTSTEP", alt: "NeXTSTEP", href: "__ERA_nextstep__" },
  ] });
  return menus;
}
async function windowHTML({ title, width, active, body, titleHref = "" }) {
  const key = winKey(title, active, width);
  titleSpecs.set(key, { title, active, width });
  const { head, foot } = await titleParts(ERA, title, active, width);
  return windowFrame(FRAME, { key, width, active, head, foot, body, titleHref, alt: title, sp });
}
function closedMenu(pagePath, mode) {
  const M = ERA_MENUS, fullPage = `${BASE}${mode === "text" ? "t/" : ""}${pagePath}`;
  const bar = { ...M.closedBar, areas: M.closedBar.boxes.map((b, i) => ({
    href: STATIC_ONLY ? MENUS[i].staticHref(pagePath, mode) : `${fullPage}?menu=${b.key}`, alt: b.alt, x: b.x, y: b.y, w: b.w, h: b.h })) };
  return menuHTML(M, { layout: M.layout, bar, sp });
}
function shellHTML(title, charset, body) {
  const bgAttr = ERA_CONFIG.deskTile ? ` background="${BASE}art/${ERA_CONFIG.deskTile}"` : "";
  return `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 3.2 Final//EN">
<html><head><meta http-equiv="Content-Type" content="text/html; charset=${charset}"><title>${hEsc(plainTitle(title))}</title></head>
<body bgcolor="${ERA_CONFIG.deskBg}"${bgAttr} text="#000000" link="#0000cc" vlink="#551a8b" topmargin=0 leftmargin=0 marginwidth=0 marginheight=0>
${body}
</body></html>
`;
}
async function pageShell(title, inner, charset, pagePath = "index.html", mode = "img") {
  return shellHTML(title, charset, pageBody(ERA_MENUS.layout, closedMenu(pagePath, mode), inner, sp));
}
// A file host cannot open a menu over a page, so each menu has a page: the bar with that menu down.
function emitMenuPages() {
  const M = ERA_MENUS;
  const subst = h => h === "__CLOSE_MENU__" ? `${BASE}index.html` : h.startsWith("?menu=") ? `${BASE}m/${h.slice(6)}.html` : h;
  for (const d of MENUS) {
    const o = M.menus[d.key];
    const menu = menuHTML(M, { layout: M.layout, bar: o.bar, drop: o.drop, href: subst, sp, fallback: true });
    writeOut(`m/${d.key}.html`, encodeOut(shellHTML(`${d.label} - ${SITE_TITLE}`, "iso-8859-1", pageBody(M.layout, menu, "", sp)), "us-ascii"));
  }
}
const indent = inner => `<table border=0 cellspacing=0 cellpadding=0><tr><td>${sp(16, 1)}</td><td valign=top>${inner}</td></tr></table>`;

// ---- Paths and links -------------------------------------------------------------------------
const pic = p => BASE + p, txt = p => BASE + "t/" + p;
const parts = new Map();
const anchorsAt = new Map();
const partName = (p, i) => i === 0 ? p : p.replace(/(\.html?)$/i, `_${i + 1}$1`);
function resolveHref(href, from, mode) {
  href = href.trim();
  if (!href || /^(javascript|data):/i.test(href)) return null;
  if (/^[a-z][\w+.-]*:/i.test(href)) return href;
  const [pathPart, frag] = href.split("#");
  const target = pathPart ? posix.normalize(posix.join(posix.dirname(from), pathPart)).replace(/^\.\//, "") : from;
  if (pageSet.has(target) || (isClassicMacSite && target === "fonts.html")) {
    let file = target;
    if (mode === "img" && frag && anchorsAt.get(target)?.has(frag)) file = partName(target, anchorsAt.get(target).get(frag));
    return (mode === "img" ? pic(file) : txt(file)) + (frag ? "#" + frag : "");
  }
  if (target.startsWith("..")) return null;
  return ORIGIN + target + (frag ? "#" + frag : "");
}

// ---- Content images (converted to GIF, width <= TW) ------------------------------------------
// Chromium decodes and scales the source picture, whatever its format; the colours are reduced here.
// A build for the edge worker also writes each picture at the other depth, so the worker can hand
// System 6 black-and-white pictures and the colour eras colour ones: i/ holds the build's own depth,
// i1/ the 1-bit copies of a colour build, ic/ the colour copies of a 1-bit build.
const imgPage = await ctxB.newPage();
const imgHtmlPath = join(OUT, ".img.tmp.html");
async function renderImage(file, fit) {
  writeFileSync(imgHtmlPath, `<!doctype html><body style="margin:0;background:#fff"><img id="i" src="${pathToFileURL(file).href}" style="display:block">`);
  await imgPage.goto("file://" + imgHtmlPath, { waitUntil: "load" });
  const nat = await imgPage.evaluate(() => { const i = document.getElementById("i"); return i.naturalWidth ? [i.naturalWidth, i.naturalHeight] : null; });
  if (!nat) return null;
  const [w, h] = fit(nat[0], nat[1]);
  await imgPage.evaluate(([w, h]) => { const i = document.getElementById("i"); i.style.width = w + "px"; i.style.height = h + "px"; }, [w, h]);
  const png = await imgPage.screenshot({ clip: { x: 0, y: 0, width: w, height: h }, fullPage: true });
  return { nat, w, h, rgb: rawOf(png) };
}
const depthGif = (rgb, w, h, depth) => depth === "1bit"
  ? encodeGif(oneBit(rgb, w, h), w, h)
  : encodeGif(reduce(rgb, w, h, depth === "16" ? 16 : 64, "bayer"), w, h);
const OTHER_DEPTH = STATIC_ONLY ? null : DEPTH === "1bit" ? { dir: "ic", depth: "auto" } : { dir: "i1", depth: "1bit" };
const imgDone = new Map();
async function prepareImage(srcPath, maxW = TW) {
  const key = srcPath + "|" + maxW;
  if (imgDone.has(key)) return imgDone.get(key);
  const file = join(SRC, srcPath);
  const r = existsSync(file) && statSync(file).isFile() ? await renderImage(file, (w, h) => w > maxW ? [maxW, Math.max(1, Math.round(h * maxW / w))] : [w, h]) : null;
  if (!r) { imgDone.set(key, null); return null; }
  const rel = srcPath.replace(/\.[^.]+$/, "") + (maxW !== TW ? `.${maxW}` : "") + ".gif";
  const put = (dir, depth) => {
    const f = join(OUT, dir, rel);
    mkdirSync(dirname(f), { recursive: true });
    // a GIF that needs no scaling is kept as it is (it may be animated), unless it must lose its colours
    if (/\.gif$/i.test(srcPath) && r.w === r.nat[0] && depth !== "1bit") copyFileSync(file, f);
    else writeFileSync(f, depthGif(r.rgb, r.w, r.h, depth));
    return f;
  };
  const f = put("i", DEPTH);
  if (OTHER_DEPTH) put(OTHER_DEPTH.dir, OTHER_DEPTH.depth);
  const out = { url: BASE + "i/" + rel, w: r.w, h: r.h, bytes: statSync(f).size };
  imgDone.set(key, out); return out;
}
// Pictures are prepared while a page is analysed; after that the answer is at hand.
const contentImage = (srcPath, maxW = TW) => imgDone.get(srcPath + "|" + maxW) ?? null;
const localImage = (src, from) => src && !/^[a-z][\w+.-]*:/i.test(src) ? posix.normalize(posix.join(posix.dirname(from), src.split(/[?#]/)[0])) : "";

// ---- Layout one source page in Chromium and cut it into segments ----------------------------
const doc = await ctxB.newPage();
// Elements marked data-html32="picture" mean nothing without the site's own style sheets (a
// styled component, a chart): each is drawn once from the real page, scripts running, and becomes a GIF.
const liveCtx = await browser.newContext({ deviceScaleFactor: 1, viewport: { width: TW + 38, height: 900 } });
liveCtx.setDefaultTimeout(180000);
const live = await liveCtx.newPage();
async function capturePictures(srcPath, html) {
  if (!/data-html32\s*=\s*["']?picture/i.test(html)) return [];
  await live.goto(pathToFileURL(join(SRC, srcPath)).href + (CONFIG.pictureQuery || "").replaceAll("{era}", ERA), { waitUntil: "load" });
  await live.evaluate(() => document.fonts.ready);
  await live.waitForTimeout(300);   // scripts that lay out on the next frames
  const boxes = await live.evaluate(() => [...document.querySelectorAll('[data-html32="picture"]')].map(e => {
    const r = e.getBoundingClientRect();
    return { x: Math.round(r.x + scrollX), y: Math.round(r.y + scrollY), width: Math.round(r.width), height: Math.round(r.height), alt: e.getAttribute("data-html32-alt") || e.getAttribute("aria-label") || "" };
  }));
  const out = [];
  for (const { alt, ...box } of boxes) {
    if (box.width < 1 || box.height < 1) { out.push(null); continue; }
    const clip = { ...box, width: Math.min(box.width, TW) };
    // A big specimen far down the page can still be painting after the wait above: shoot until
    // two shots agree, so the same page always gives the same GIF.
    const shot = () => live.screenshot({ clip, fullPage: true, animations: "disabled", caret: "hide" });
    let png = await shot();
    for (let i = 0; i < 10; i++) {
      await live.waitForTimeout(100);
      const again = await shot();
      if (again.equals(png)) break;
      png = again;
    }
    const raw = rawOf(png);
    const url = store(DEPTH === "1bit" ? encodeGif(oneBit(raw, clip.width, clip.height), clip.width, clip.height) : gifOf(raw, clip.width, clip.height));
    out.push({ url, file: pathToFileURL(join(OUT, url.slice(BASE.length))).href, w: clip.width, h: clip.height, alt });
  }
  return out;
}
async function layout(srcPath, html, pictures = [], winTitle = "") {
  const clean = downgradeHTML5(html);
  const body = (clean.match(/<body[^>]*>([\s\S]*)<\/body>/i) || [, clean])[1];
  writeFileSync(docHtmlPath, `<!doctype html><html lang="zh-CN" data-era="${ERA}"><head><meta charset="utf-8"><base href="file://${join(SRC, dirname(srcPath))}/">
<link rel="stylesheet" href="file://${CLIO}"><style>${reading}</style></head><body style="margin:0;padding:20px;background:#ffffff"><div class="doc clio" id="doc">${body}</div></body></html>`);
  await doc.goto("file://" + docHtmlPath, { waitUntil: "load" });
  await doc.evaluate(() => document.fonts.ready);
  return doc.evaluate(([pictures, winTitle]) => {
    const BLOCK = /^(P|H[1-6]|UL|OL|DL|TABLE|PRE|BLOCKQUOTE|HR|FORM|ADDRESS)$/, WRAP = /^(DIV|CENTER|SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV)$/;
    const root = document.getElementById("doc");
    // What an HTML 3.2 browser cannot use, before the page is measured.
    root.querySelectorAll('[data-html32="skip"]').forEach(e => e.remove());
    [...root.querySelectorAll('[data-html32="picture"]')].forEach((e, i) => {
      const p = pictures[i];
      if (!p) { e.remove(); return; }
      const im = document.createElement("img"), wrap = document.createElement("p");
      im.src = p.file; im.width = p.w; im.height = p.h; im.alt = p.alt; im.setAttribute("data-h32", p.url);
      wrap.append(im); e.replaceWith(wrap);
    });
    // controls that only a script answers; links with nothing to show
    root.querySelectorAll("button:not([type=submit]), select").forEach(e => { if (!e.closest("form")) e.remove(); });
    root.querySelectorAll("a[href]").forEach(a => { if (!a.textContent.trim() && !a.querySelector("img")) a.remove(); });
    // <details>: its summary as a bold line, its content always shown
    root.querySelectorAll("details").forEach(d => {
      const sum = d.querySelector(":scope > summary"), box = document.createElement("div");
      if (sum) { const p = document.createElement("p"), b = document.createElement("b"); b.append(...sum.childNodes); p.append(b); box.append(p); sum.remove(); }
      box.append(...d.childNodes); d.replaceWith(box);
    });
    // a data table written for a style sheet gets its grid back
    root.querySelectorAll("table").forEach(t => {
      if (!t.querySelector("th") || ["border", "cellpadding", "cellspacing", "width", "bgcolor"].some(a => t.hasAttribute(a))) return;
      t.setAttribute("border", "1"); t.setAttribute("cellpadding", "3"); t.setAttribute("cellspacing", "0");
    });
    // the window's title bar already says it
    const h1 = winTitle && root.querySelector("h1");
    if (h1 && h1.textContent.replace(/\s+/g, " ").trim() === winTitle) h1.remove();
    // a line of <pre> wider than the window would widen the whole page (Internet Explorer 5 sets it at 8 pixels
    // a character): it breaks at a space, the rest indented
    root.querySelectorAll("pre").forEach(pre => {
      const MAX = 78, lines = pre.textContent.split("\n");
      if (!lines.some(l => l.length > MAX)) return;
      pre.textContent = lines.flatMap(l => {
        const out = [], pad = l.match(/^\s*/)[0] + "    ";
        while (l.length > MAX) {
          let cut = l.lastIndexOf(" ", MAX);
          if (cut <= pad.length) cut = MAX;
          out.push(l.slice(0, cut)); l = pad + l.slice(cut).trimStart();
        }
        return [...out, l];
      }).join("\n");
    });
    // a section's id is a link target: it moves to the section's first block, which is what stays
    root.querySelectorAll("div[id], section[id], article[id], main[id], header[id], footer[id], nav[id]").forEach(w => {
      const b = w.querySelector("p, h1, h2, h3, h4, h5, h6, ul, ol, dl, table, pre, blockquote, address");
      if (!b) return;
      if (b.id) { const a = document.createElement("a"); a.setAttribute("name", w.id); b.prepend(a); } else b.id = w.id;
      w.removeAttribute("id");
    });
    function normalize(el) {
      const kids = [...el.childNodes]; let run = [];
      const flush = () => {
        while (run.length && (run[run.length - 1].nodeName === "BR" || (run[run.length - 1].nodeType === 3 && !run[run.length - 1].textContent.trim()))) run.pop().remove();
        if (run.length && run.some(n => n.nodeType === 1 || n.textContent.trim())) { const d = document.createElement("div"); d.className = "run"; run[0].before(d); run.forEach(n => d.append(n)); }
        else run.forEach(n => n.remove());
        run = [];
      };
      for (let i = 0; i < kids.length; i++) {
        const n = kids[i];
        if (n.nodeType === 1 && (BLOCK.test(n.nodeName) || WRAP.test(n.nodeName))) { flush(); if (WRAP.test(n.nodeName)) normalize(n); continue; }
        if (n.nodeType === 8) { n.remove(); continue; }
        const prev = [...run].reverse().find(m => m.nodeType !== 3 || m.textContent.trim());
        if (n.nodeName === "BR" && prev?.nodeName === "BR") { run.splice(run.indexOf(prev)).forEach(m => m.remove()); n.remove(); flush(); continue; }
        if (n.nodeName === "BR" && !run.length) { n.remove(); continue; }
        run.push(n);
      }
      flush();
    }
    normalize(root);
    const segs = [];
    (function collect(el) {
      for (const n of el.children) {
        if (/^(DIV|CENTER|SECTION|ARTICLE|MAIN|HEADER|FOOTER|NAV)$/.test(n.nodeName) && n.className !== "run" && [...n.children].some(c => c.className === "run" || /^(P|H[1-6]|UL|OL|DL|TABLE|PRE|BLOCKQUOTE|HR|FORM|DIV)$/.test(c.nodeName))) { collect(n); continue; }
        segs.push(n);
      }
    })(root);
    const R = root.getBoundingClientRect();
    return segs.map((n, i) => {
      n.dataset.seg = i;
      const b = n.getBoundingClientRect(), text = n.textContent.replace(/\s+/g, " ").trim();
      const imgs = [...n.querySelectorAll("img")].map(m => ({ src: m.getAttribute("src"), pic: m.getAttribute("data-h32") || "", alt: m.alt || "", w: m.width, h: m.height, href: m.closest("a")?.getAttribute("href") || null }));
      const links = [...n.querySelectorAll("a[href]")].flatMap(a => [...a.getClientRects()].map(r => ({ href: a.getAttribute("href"), alt: a.textContent.replace(/\s+/g, " ").trim(), x: Math.floor(r.x - R.x), y: Math.floor(r.y - b.y), w: Math.ceil(r.width), h: Math.ceil(r.height) })));
      const names = [...n.querySelectorAll("a[name], [id]")].map(a => a.getAttribute("name") || a.id).filter(Boolean);
      if (n.getAttribute("name") || n.id) names.push(n.getAttribute("name") || n.id);
      const align = (n.getAttribute("align") || getComputedStyle(n).textAlign || "").toLowerCase();
      return { i, tag: n.nodeName, html: n.outerHTML, text, cjk: /[\u2e80-\u9fff\uff00-\uffef\u3000-\u303f]/.test(text), imgs, links, names, align,
        x: Math.floor(b.x - R.x), y: Math.floor(b.y + scrollY), w: Math.ceil(b.width), h: Math.ceil(b.height), top: b.y + scrollY, mt: parseFloat(getComputedStyle(n).marginTop) || 0 };
    });
  }, [pictures, winTitle]);
}

async function sliceSegment(seg, from) {
  const clip = { x: 20, y: Math.floor(seg.top), width: TW, height: Math.max(1, seg.h) };
  const png = await doc.screenshot({ clip, fullPage: true });
  const raw = rawOf(png), w = clip.width, h = clip.height;
  const blank = y => { const row = raw.subarray(y * w * 3, (y + 1) * w * 3); for (let k = 0; k < row.length; k++) if (row[k] !== 255) return false; return true; };
  let right = 0; for (let y = 0; y < h; y++) for (let x = w - 1; x > right; x--) { const o = (y * w + x) * 3; if (raw[o] !== 255 || raw[o + 1] !== 255 || raw[o + 2] !== 255) { right = x; break; } }
  for (const l of seg.links) right = Math.max(right, l.x + l.w - 1);
  const cw = Math.min(w, right + 2);
  const cuts = [0];
  while (h - cuts[cuts.length - 1] > SLICE) {
    const start = cuts[cuts.length - 1]; let c = start + SLICE;
    while (c > start + 40 && !blank(c)) c--;
    if (c <= start + 40) c = start + SLICE;
    cuts.push(c);
  }
  cuts.push(h);
  const out = [];
  for (let k = 0; k < cuts.length - 1; k++) {
    const y0 = cuts[k], y1 = cuts[k + 1], sh = y1 - y0;
    const rows = Buffer.alloc(cw * sh * 3);
    for (let y = 0; y < sh; y++) raw.copy(rows, y * cw * 3, ((y0 + y) * w) * 3, ((y0 + y) * w + cw) * 3);
    const gif = gifOf(rows, cw, sh);
    const areas = seg.links.filter(l => l.y < y1 && l.y + l.h > y0).map(l => {
      const yy = Math.max(l.y, y0), yb = Math.min(l.y + l.h, y1);
      return { href: l.href, alt: l.alt, x: l.x, y: yy - y0, w: l.w, h: yb - yy };
    }).map(a => ({ ...a, href: resolveHref(a.href, from, "img") })).filter(a => a.href);
    out.push({ url: store(gif), w: cw, h: sh, areas });
  }
  return out;
}

function nativeHTML(html, from, mode) {
  return inlineStyleToHTML32(html)
    .replace(/<[a-z][^>]*>/gi, tag => tag.replace(/\s(class|id|data-(?!h32=)[a-z0-9-]+|aria-[a-z]+|role)="[^"]*"/gi, ""))
    .replace(/<a\s([^>]*?)href="([^"]*)"([^>]*)>/gi, (m, a, h, b) => { const u = resolveHref(h, from, mode); return u ? `<a ${a}href="${esc(u)}"${b}${TOP}>` : `<a ${a}${b}>`; })
    .replace(/<img\s([^>]*?)src="([^"]*)"([^>]*)>/gi, (m, a, s, b) => {
      const pic = (a + b).match(/data-h32="([^"]+)"/);
      if (pic) { const at = n => ((a + b).match(new RegExp(`\\s${n}="([^"]*)"`)) || [])[1] || ""; return `<img src="${pic[1]}" width=${at("width")} height=${at("height")} alt="${at("alt")}" border=0>`; }
      if (/^[a-z]+:/i.test(s)) return `<img ${a}src="${s}"${b}>`;
      const ci = contentImage(localImage(s, from));
      if (!ci) return "";
      const rest = (a + b).replace(/\s(width|height|src)="?[^"\s>]*"?/gi, "").replace(/\/\s*$/, "");
      return `<img src="${ci.url}" width=${ci.w} height=${ci.h}${rest} border=0>`;
    })
    .replace(/<\/img>/gi, "");
}

// ---- Convert one page --------------------------------------------------------------------------
const report = [];
const plan = new Map();
async function analyse(p) {
  const buf = readFileSync(join(SRC, p)), { text, enc } = decode(buf);
  const title = ((text.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || p).replace(/\s+/g, " ").trim()
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
  // "Window - Site name": the window is titled by the page, as a document window is
  const winTitle = isClassicMacSite ? title : (title.split(/\s+[\u2014\u2013|\u00b7:-]\s+/)[0].trim() || title);
  const pictures = await capturePictures(p, text);
  const segs = await layout(p, text, pictures, winTitle);
  for (const s of segs) for (const m of s.imgs) { const f = !m.pic && localImage(m.src, p); if (f) await prepareImage(f); }
  const picBytes = m => m.pic ? gifBytes.get(m.pic) || 0 : 0;
  const chromeImgs = 6, overhead = 12 * 1024;
  let bytes = overhead, imgs = chromeImgs, part = 0; const at = new Map();
  for (const s of segs) {
    const imgBytes = s.imgs.reduce((a, m) => { const ci = !m.pic && contentImage(localImage(m.src, p)); return a + (ci ? ci.bytes : 0) + picBytes(m); }, 0);
    const est = s.cjk ? Math.ceil(s.w * s.h / 10) : imgBytes + s.html.length;
    const n = s.cjk ? s.h / SLICE + (s.names.length ? 1 : 0) : s.imgs.length;
    if ((bytes + est > BUDGET.bytes || imgs + n > BUDGET.images) && bytes > overhead) { part++; bytes = overhead; imgs = chromeImgs; }
    bytes += est; imgs += n; s.part = part;
    for (const nm of s.names) at.set(nm, part);
  }
  // a heading goes to the next page with the text it heads
  for (let i = segs.length - 2; i >= 0; i--) if (/^H[1-6]$/.test(segs[i].tag) && segs[i + 1].part > segs[i].part && i > 0 && segs[i - 1].part === segs[i].part) {
    segs[i].part = segs[i + 1].part;
    for (const nm of segs[i].names) at.set(nm, segs[i].part);
  }
  anchorsAt.set(p, at); parts.set(p, Array.from({ length: part + 1 }, (_, i) => partName(p, i)));
  plan.set(p, { title, winTitle, enc, segs, pictures, html: text });
}

const charsetOf = enc => enc === "us-ascii" ? "iso-8859-1" : enc;
function modeBar(p, mode, enc) {
  if (enc === "us-ascii") return "";
  const q = STATIC_ONLY ? "" : (mode === "img" ? "?cjk=text" : "?cjk=img");
  const other = mode === "img" ? `${txt(p)}${q}` : `${pic(p)}${q}`;
  // the classicmac preset writes a guide to installing the fonts (fonts.html)
  const guide = (label, lead) => isClassicMacSite ? `${lead}<a href="${pic("fonts.html")}"${TOP}>${label}</a>` : "";
  return mode === "img"
    ? `<table border=0 cellspacing=0 cellpadding=4 width=${TW} bgcolor="#ffffcc"><tr><td>No Chinese fonts: Chinese is shown as pictures and cannot be copied. ${guide("How to install Chinese fonts", "")}${isClassicMacSite ? " | " : ""}<a href="${other}"${TOP}>I have Chinese fonts: show text</a></td></tr></table>${sp(1, 8)}<br>`
    : `<a href="${other}"${TOP}>Chinese text garbled? Show it as pictures</a>${guide("Install Chinese fonts", " | ")}<br>${sp(1, 8)}<br>`;
}

async function emitPage(p) {
  const { title, winTitle, enc, segs, pictures, html: srcHTML } = plan.get(p), names = parts.get(p), cs = charsetOf(enc);
  const again = await layout(p, srcHTML, pictures, winTitle);
  if (again.length !== segs.length || again.some((s, i) => Math.abs(s.top - segs[i].top) > 0.5)) throw new Error(`layout of ${p} is not stable`);
  mapSeq = 0;
  // Text mode is for Macs that have the fonts; a site with no Chinese, Japanese or Korean page has no use for it.
  if (anyCjk) {
    const body = segs.map(s => (s.names.map(n => `<a name="${esc(n)}"></a>`).join("")) + nativeHTML(s.html, p, "text")).join("\n");
    const tHtml = await pageShell(title, indent(await windowHTML({ title: winTitle, width: W, active: true, body: modeBar(p, "text", enc) + body })), cs, p, "text");
    writeOut("t/" + p, encodeOut(tHtml, enc));
    frameset("t/" + p, title, enc);
  }
  for (let k = 0; k < names.length; k++) {
    mapSeq = 0;
    const out = [];
    let bytes = 0;
    let group = [];
    const flush = async () => {
      if (!group.length) return;
      const first = group[0], last = group[group.length - 1], top = first.top;
      const region = { top, h: Math.ceil(last.top + last.h - top), links: group.flatMap(g => g.links.map(l => ({ ...l, y: l.y + Math.round(g.top - top) }))) };
      const slices = await sliceSegment(region, p);
      out.push(first.names.map(n => `<a name="${esc(n)}"></a>`).join("") + slices.map(b => img(b, group.map(g => g.text).join(" ").slice(0, 60))).join("<br>") + `<br>${sp(1, 12)}<br>`);
      for (const b of slices) bytes += gifBytes.get(b.url) || 0;
      group = [];
    };
    for (const s of segs.filter(s => s.part === k)) {
      if (s.cjk) { if (s.names.length) await flush(); group.push(s); continue; }
      await flush();
      out.push(s.names.map(n => `<a name="${esc(n)}"></a>`).join("") + nativeHTML(s.html, p, "img"));
      for (const m of s.imgs) { const ci = !m.pic && contentImage(localImage(m.src, p)); bytes += (ci ? ci.bytes : 0) + (m.pic ? gifBytes.get(m.pic) || 0 : 0); }
    }
    await flush();
    const nav = names.length > 1 ? `Page ${k + 1} / ${names.length}: ` + names.map((n, i) => i === k ? `<b>${i + 1}</b>` : `<a href="${pic(n)}"${TOP}>${i + 1}</a>`).join(" ") +
      (k < names.length - 1 ? ` | <a href="${pic(names[k + 1])}"${TOP}>Next &gt;&gt;</a>` : "") + `<br>${sp(1, 8)}<br>` : "";
    const html = await pageShell(title + (names.length > 1 ? ` (${k + 1}/${names.length})` : ""),
      indent(await windowHTML({ title: winTitle, width: W, active: true, body: (k === 0 ? modeBar(p, "img", enc) : "") + nav + out.join("\n") + (names.length > 1 ? `<br>${nav}` : "") })), cs, p, "img");
    const file = encodeOut(html, enc);
    writeOut(names[k], file); frameset(names[k], title, enc);
    report.push({ page: names[k], segs: segs.filter(s => s.part === k).length, gifBytes: bytes, html: file.length, total: bytes + file.length + 3000, imgs: new Set([...html.matchAll(/<img src="([^"]+)"/g)].map(m => m[1])).size });
  }
}
function writeOut(rel, buf) { const f = join(OUT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, buf); }
function frameset(rel, title, enc) {
  const frameSrc = STATIC_ONLY ? `${BASE}${rel}` : `${BASE}n/${rel}`;
  const html = `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.0 Frameset//EN">
<html><head><meta http-equiv="Content-Type" content="text/html; charset=${charsetOf(enc)}"><title>${hEsc(plainTitle(title))}</title></head>
<frameset rows="100%,*" border=0 frameborder=0 framespacing=0><frame src="${frameSrc}" marginwidth=1 marginheight=1 scrolling=auto noresize><frame src="${BASE}blank.html" scrolling=no noresize></frameset></html>
`;
  writeOut("f/" + rel, encodeOut(html, enc));
}

// ---- Run --------------------------------------------------------------------------------------
FRAME = await measureFrame(ERA);
const only = arg("only");
const todo = only ? pagesSrc.filter(p => only.split(",").includes(p)) : pagesSrc;
for (const p of pagesSrc) if (!only || todo.includes(p)) { process.stdout.write(`layout ${p}\n`); await analyse(p); }
anyCjk = isClassicMacSite || [...plan.values()].some(v => v.enc !== "us-ascii");
if (!isClassicMacSite) {
  SITE_TITLE = CONFIG.title || plan.get("index.html")?.winTitle || "Home";
  MENUS = genericMenus();
}
ERA_MENUS = await measureMenus(ERA);
if (STATIC_ONLY && !isClassicMacSite) emitMenuPages();
const useClassicMac = PRESET === "classicmac" || (PRESET === "auto" && (plan.get("index.html")?.html || "").includes("犄角旮旯"));
const special = useClassicMac ? await import("./special-classicmac.mjs") : null;
for (const p of todo) {
  if (special?.handles?.(p)) continue;
  process.stdout.write(`emit ${p}\n`); await emitPage(p);
}
{ const shot = ["page.png", "page.gif"].map(f => join(SRC, f)).find(existsSync);
  const r = shot && await renderImage(shot, () => [158, 118]);
  if (r) writeFileSync(join(OUT, "i", "page.thumb.gif"), depthGif(r.rgb, r.w, r.h, "auto")); }
if (special) await special.emit({ SRC, OUT, BASE, ORIGIN, TW, W, STATIC_ONLY, plan, pic, txt, img, sp, esc, hEsc, windowHTML, pageShell, indent, snapHTML, store, encodeOut, writeOut, frameset, resolveHref, contentImage, report, TOP, charsetOf, setMapSeq: v => (mapSeq = v) });
await exportEras();
rmSync(renderHtmlPath, { force: true });
rmSync(docHtmlPath, { force: true });
rmSync(imgHtmlPath, { force: true });
writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 1));
const over = report.filter(r => r.total > BUDGET.bytes * 1.15 || r.imgs > BUDGET.images + 5);
console.log(`${report.length} picture pages, ${gifBytes.size} block GIFs (${Math.round([...gifBytes.values()].reduce((a, b) => a + b, 0) / 1024)} KB), ${imgDone.size} content images`);
if (over.length) console.log("over budget:", over.map(r => `${r.page} ${Math.round(r.total / 1024)}KB ${r.imgs}img`).join(", "));
await browser.close();

if (CHECK_LINKS && !checkLinks(OUT, BASE)) process.exit(1);
