// Screenshots of the docs site (docs/) in every era, to prove a change to how the site is made
// leaves what it shows alone, and to review a change to its look.
//
//   node tooling/site-shots.ts capture <dir> [options]     full pages
//   node tooling/site-shots.ts specimens <dir> [options]   every live specimen (.example) on its own, Chromium
//   node tooling/site-shots.ts compare <a> <b>             the same shots, pixel by pixel
//
// Options:
//   --docs <dir>        the built site (default: docs)
//   --pages a,b,c       page ids (default for capture: index,window,menu,select,typography; for specimens: all)
//   --engines a,b       chromium,webkit,firefox (default: all three; specimens always use Chromium)
//   --eras a,b          default: all five
//   --viewports WxH,…   default: 1200x900. A width under 768 is captured as a touch phone at 2x.
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ERAS = ["system6", "system7", "drawingboard", "platinum", "nextstep"];
const ENGINES = { chromium, webkit, firefox };
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => { const i = argv.indexOf(`--${k}`); return i >= 0 ? (argv[i + 1] ?? d) : d; };
const [mode, a, b] = argv;
const docs = resolve(opt("docs", join(root, "docs")));
const eras = opt("eras", ERAS.join(",")).split(",");
const allPages = (): string[] => readdirSync(docs).filter((f) => f.endsWith(".html") && !["touch.html", "sounds-panel.html"].includes(f)).map((f) => f.slice(0, -5)).sort();
const urlOf = (page: string, era: string): string => `${pathToFileURL(join(docs, `${page}.html`)).href}?era=${era}`;
// the site before it was split into pages: every component is a section of index.html
const single = !existsSync(join(docs, "window.html"));

if (mode === "capture" && a) {
  mkdirSync(a, { recursive: true });
  const pages = single ? ["index"] : opt("pages", "index,window,menu,select,typography").split(",");
  const engines = opt("engines", Object.keys(ENGINES).join(",")).split(",") as (keyof typeof ENGINES)[];
  const viewports = opt("viewports", "1200x900").split(",").map((v) => v.split("x").map(Number) as [number, number]);
  for (const name of engines) {
    const browser = await ENGINES[name].launch();
    let n = 0;
    for (const [width, height] of viewports) {
      const phone = Math.min(width, height) < 768;
      const size = viewports.length > 1 || width !== 1200 ? `-${width}x${height}` : "";
      for (const era of eras) for (const p of pages) {
        // a fresh context: the site keeps the chosen era in localStorage
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, reducedMotion: "reduce", ...(phone && name !== "firefox" ? { hasTouch: true, isMobile: true } : {}) });
        const page = await context.newPage();
        await page.goto(urlOf(p, era));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(400);   // clio.js lays out scroll bars and centred labels on the next frames
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (wide > 0) console.log(`OVERFLOW ${name} ${era} ${p} ${width}x${height}: the page is ${wide}px wider than the screen`);
        await page.screenshot({ path: join(a, `${name}-${era}${single ? "" : `-${p}`}${size}.png`), fullPage: true, animations: "disabled", caret: "hide" });
        await context.close();
        n++;
      }
    }
    await browser.close();
    console.log(`${name}: ${n} shots`);
  }
} else if (mode === "specimens" && a) {
  // Each .example, named by the snippet that follows it (code-<id>), which is the same before and after a restructure.
  mkdirSync(a, { recursive: true });
  const pages = single ? ["index"] : opt("pages", allPages().join(",")).split(",");
  const browser = await chromium.launch();
  let n = 0;
  for (const era of eras) for (const p of pages) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await page.goto(urlOf(p, era));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const boxes = await page.evaluate(() => [...document.querySelectorAll(".example")].map((e) => {
      const r = e.getBoundingClientRect();
      // inside the stage's own frame: where the stage falls on a fraction of a pixel, its rounded corners antialias differently
      return { id: e.nextElementSibling?.querySelector("pre")?.id ?? "", x: Math.round(r.x + scrollX) + 9, y: Math.round(r.y + scrollY) + 9, width: Math.round(r.width) - 18, height: Math.round(r.height) - 18 };
    }));
    for (const { id, ...clip } of boxes) {
      if (!id) continue;
      await page.screenshot({ path: join(a, `${era}-${id}.png`), clip, fullPage: true, animations: "disabled", caret: "hide" });
      n++;
    }
    await page.close();
  }
  await browser.close();
  console.log(`${n} specimens`);
} else if (mode === "compare" && a && b) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let bad = 0, same = 0;
  for (const f of readdirSync(a).filter((f) => f.endsWith(".png")).sort()) {
    if (!existsSync(join(b, f))) { bad++; console.log(`GONE  ${f}`); continue; }
    const pa = readFileSync(join(a, f)), pb = readFileSync(join(b, f));
    if (pa.equals(pb)) { same++; continue; }
    const r = await page.evaluate(async ([x, y]) => {
      const load = async (s: string) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); return i; };
      const [ia, ib] = [await load(x), await load(y)];
      if (ia.width !== ib.width || ia.height !== ib.height) return `size ${ia.width}x${ia.height} vs ${ib.width}x${ib.height}`;
      const px = (i: HTMLImageElement) => { const c = new OffscreenCanvas(i.width, i.height); const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
      const [da, db] = [px(ia), px(ib)];
      let n = 0, top = -1;
      for (let k = 0; k < da.length; k += 4) if (da[k] !== db[k] || da[k + 1] !== db[k + 1] || da[k + 2] !== db[k + 2]) { n++; if (top < 0) top = Math.floor(k / 4 / ia.width); }
      return n ? `${n} pixels differ, first at y=${top}` : null;
    }, [pa.toString("base64"), pb.toString("base64")] as const);
    if (r) { bad++; console.log(`DIFF  ${f}: ${r}`); } else same++;
  }
  await browser.close();
  console.log(bad ? `${bad} shots differ, ${same} identical` : `all ${same} shots identical`);
  process.exit(bad ? 1 : 0);
} else {
  console.error("usage: site-shots.ts capture <dir> | specimens <dir> | compare <a> <b>   (options: see the top of the file)");
  process.exit(2);
}
