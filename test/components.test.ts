// P5: the shared components, run once per framework (vitest.config.ts: projects "preact" and
// "react"). Each example in packages/components/examples renders, on the server, to markup that
// a browser parses into the same DOM as the component's html in components.json.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright";
import { buildSync } from "esbuild";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { type ComponentProps, framework, render } from "clio-render";
import { components } from "../packages/core/src/components.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const done = readdirSync(join(root, "packages/components/examples")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(/\.tsx$/, ""));

let browser: Browser;
let compare: (a: string, b: string) => Promise<string | null>;
// the browser's start is slow on a busy machine: that is not a failure
beforeAll(async () => {
  browser = await chromium.launch();
  const page = await browser.newPage();
  // Both strings parse in one document. JSX drops the whitespace-only text between tags that a
  // hand-written example has (the examples restore the ones that show: the site's screenshots guard
  // visible spacing), and React separates adjacent text with comments: the walk ignores
  // both, collapses runs of white space in text, and compares style as the browser reads it.
  compare = (want, got) => page.evaluate(([a, b]) => {
    const parse = (html: string) => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };
    const kids = (n: Node) => [...n.childNodes].filter((c) => c.nodeType === 1 || (c.nodeType === 3 && /\S/.test(c.textContent!)));
    const path = (n: Node): string => (n.parentNode && n.parentNode.nodeType === 1 ? path(n.parentNode) + " > " : "") + (n.nodeType === 1 ? (n as Element).tagName.toLowerCase() : "#text");
    const same = (x: Node, y: Node): string | null => {
      if (x.nodeType !== y.nodeType) return `${path(x)}: node type ${x.nodeType} vs ${y.nodeType}`;
      if (x.nodeType === 3) { const s = (t: string) => t.replace(/\s+/g, " "); return s(x.textContent!) === s(y.textContent!) ? null : `${path(x)}: text ${JSON.stringify(x.textContent)} vs ${JSON.stringify(y.textContent)}`; }
      const ex = x as Element, ey = y as Element;
      if (x.nodeType === 1 && ex.tagName !== ey.tagName) return `${path(x)}: <${ex.tagName}> vs <${ey.tagName}>`;
      const attrs = (e: Element) => Object.fromEntries([...e.attributes].map((a) => [a.name, a.name === "style" ? (e as HTMLElement).style.cssText : a.name === "class" ? a.value.trim().split(/\s+/).sort().join(" ") : a.value]));
      const ax = x.nodeType !== 1 ? "" : JSON.stringify(Object.entries(attrs(ex)).sort()), ay = y.nodeType !== 1 ? "" : JSON.stringify(Object.entries(attrs(ey)).sort());
      if (ax !== ay) return `${path(x)}: attributes ${ax} vs ${ay}`;
      const kx = kids(x), ky = kids(y);
      if (kx.length !== ky.length) return `${path(x)}: ${kx.length} children vs ${ky.length}`;
      for (let i = 0; i < kx.length; i++) { const d = same(kx[i]!, ky[i]!); if (d) return d; }
      return null;
    };
    const drop = (n: Node) => { for (const c of [...n.childNodes]) { if (c.nodeType === 8) c.remove(); else drop(c); } return n; };
    return same(parse(a), drop(parse(b)));
  }, [want, got] as const);
}, 60_000);
afterAll(async () => { await browser?.close(); }, 60_000); // closing Chromium can take over 10 s on a loaded machine

const react = String(framework) === "react";   // each tsconfig knows its own framework only

describe(`components (${framework})`, () => {
  test("every example names a component", () => {
    expect(done.filter((id) => !components.some((c) => c.id === id))).toEqual([]);
  });
  test("a component keeps its own classes beside `class` and `className`", async () => {
    const C = await import("../packages/components/src/index.ts");
    const both = { class: "mine", className: "yours" } as object;
    expect(await compare('<div class="window inactive mine yours"><div class="title-bar"><h3 class="title">A</h3></div><div class="window-pane mine yours"></div></div>',
      render(C.Window({ title: "A", inactive: true, closable: false, zoomable: false, paneProps: both, ...both })))).toBeNull();
    expect(await compare('<input type="range" class="ticks" style="width: 90px; --clio-slider-tick-count: 5">', render(C.Slider({ ticks: 5, style: { width: "90px" } })))).toBeNull();
    if (!react) expect(await compare('<input type="range" class="ticks" style="width: 90px; --clio-slider-tick-count: 5">', render(C.Slider({ ticks: 5, style: "width: 90px" as never })))).toBeNull();
  });

  test("a wrapper hands a native element's props on, signals included", async () => {
    const C = await import("../packages/components/src/index.ts");
    // npm run typecheck compiles these under each framework.
    const Push = (p: ComponentProps<"button">) => C.Button(p);
    const Well = (p: ComponentProps<"button">) => C.ColorWell({ ...p, color: "red" });
    const Range = (p: ComponentProps<"input">) => C.Slider({ ...p, ticks: 5 });
    const Box = (p: ComponentProps<"input">) => C.Checkbox({ ...p, label: "Check" });
    const Row = (p: ComponentProps<"tr">) => C.ListViewRow({ ...p, level: 1 });
    expect(await compare('<button class="mine"></button>', render(Push({ className: "mine" })))).toBeNull();
    void Box;   // its hooks need a page: only its types are checked here
    const own = { style: react ? { color: "red" } : "color: red" } as ComponentProps<"tr">;
    expect(await compare('<table><tr style="color: red; --clio-level: 1"></tr></table>', `<table>${render(Row(own))}</table>`)).toBeNull();
    if (react) return;
    const { signal } = await import("@preact/signals");
    const signals = { class: signal("mine"), style: signal("color: red") } as object;
    expect(await compare('<button class="mine" style="color: red"></button>', render(Push(signals)))).toBeNull();
    expect(await compare('<button type="button" class="color-well mine" style="color: red; --clio-color: red"></button>', render(Well(signals)))).toBeNull();
    expect(await compare('<input type="range" class="ticks mine" style="color: red; --clio-slider-tick-count: 5">', render(Range(signals)))).toBeNull();
  });

  test.runIf(react)("the built package starts with \"use client\", so a Server Component can import it", () => {
    expect(readFileSync(join(root, "packages/react/dist/index.js"), "utf8")).toMatch(/^"use client";/);
  });

  test("ComboBox: the input takes the props, the box takes the class and style", async () => {
    const C = await import("../packages/components/src/index.ts");
    expect(await compare('<div class="combo-box wide" style="width: 90px"><input type="text" id="city" name="city" placeholder="City" disabled><button type="button" aria-label="Show choices" disabled></button></div>',
      render(C.ComboBox({ id: "city", name: "city", placeholder: "City", disabled: true, className: "wide", style: { width: "90px" } })))).toBeNull();
  });

  // The components with state on a live page, beside clio.js.
  test("in a page: collapsed windows, forms, disabled items, labels and the mixed check box", async () => {
    const app = `
      ${react ? 'import { useState } from "react"; import { createRoot } from "react-dom/client";' : 'import { render } from "preact"; import { useState } from "preact/hooks";'}
      import * as C from "./packages/components/src/index.ts";
      const log = window.log = [];
      function App() {
        const [folded, fold] = useState(false), [palette, foldPalette] = useState(true), [inactive, setInactive] = useState(false), [clicks, click] = useState(0), [some, setSome] = useState(true);
        window.setSome = setSome;
        window.setInactive = setInactive;
        return <form onSubmit={(e) => { e.preventDefault(); log.push("submit"); }}>
          <C.Window id="win" title="A" shade collapsed={folded} inactive={inactive} onShade={() => fold(!folded)} />
          <C.UtilityWindow id="palette" title="B" collapsed={palette} onCollapse={() => foldPalette(!palette)} />
          <C.RoundedWindow title="C" /><C.TabList aria-label="T"><C.Tab>One</C.Tab></C.TabList><C.LittleArrows /><C.HelpButton /><C.BevelButton>B</C.BevelButton>
          <C.Disclosure aria-label="D" /><C.DesktopIcon label="E" /><C.ColorWell aria-label="F" /><C.PullDown>G</C.PullDown>
          <ul className="menu" role="menu"><C.MenuItem id="off" disabled onClick={() => log.push("disabled item")}>Print</C.MenuItem><C.MenuItem id="on" onClick={() => log.push("item")}>Open</C.MenuItem></ul>
          <C.Checkbox id="mixed" label="All" indeterminate checked={false} onChange={() => click(clicks + 1)} />
          <C.Checkbox id="some" label="Some" indeterminate={some || undefined} />
          <C.TextField label="Name" name="name" />
          <C.Button id="send">Send</C.Button>
        </form>;
      }
      const root = document.querySelector("#root");
      ${react ? "createRoot(root).render(<App />)" : "render(<App />, root)"};`;
    const js = buildSync({ stdin: { contents: app, loader: "tsx", resolveDir: root }, bundle: true, write: false, format: "iife", jsx: "automatic", jsxImportSource: framework, alias: { "clio-jsx": join(root, `packages/${framework}/src/jsx.ts`) } }).outputFiles[0]!.text;
    const page = await browser.newPage();
    await page.setContent('<!doctype html><div id="root"></div>');
    await page.addScriptTag({ path: join(root, "dist/clio.js") });
    await page.addScriptTag({ content: js });
    const at = (sel: string) => page.evaluate((s) => { const e = document.querySelector(s)!; return [e.className, e.querySelector(".shade, .collapse")!.getAttribute("aria-expanded")].join(" | "); }, sel);
    await page.waitForSelector("#win");

    await page.locator("#win .shade").click();
    expect(await at("#win"), "one click folds a controlled window once").toBe("window collapsed | false");
    await page.evaluate(() => (window as unknown as { setInactive(on: boolean): void }).setInactive(true));
    await page.waitForSelector("#win.inactive");
    expect(await at("#win"), "it stays folded when it goes inactive").toBe("window inactive collapsed | false");
    await page.locator("#win .shade").click();
    expect(await at("#win")).toBe("window inactive | true");
    await page.locator("#palette .collapse").click();
    expect(await at("#palette")).toBe("window utility | true");

    for (const b of await page.locator("button:not(#send)").all()) await b.evaluate((e: HTMLElement) => e.click());
    const log = () => page.evaluate(() => (window as unknown as { log: string[] }).log.splice(0));
    expect(await log(), "only the enabled menu item answers, and nothing submits the form").toEqual(["item"]);
    await page.locator("#send").click();
    expect(await log()).toEqual(["submit"]);

    await page.locator("#mixed").click();
    expect(await page.locator("#mixed").evaluate((e: HTMLInputElement) => e.indeterminate), "a click leaves a controlled mixed box mixed").toBe(true);
    const some = () => page.locator("#some").evaluate((e: HTMLInputElement) => e.indeterminate);
    const before = await some();
    await page.evaluate(() => (window as unknown as { setSome(on: boolean): void }).setSome(false));
    await page.waitForTimeout(50);
    expect([before, await some()], "a mixed box whose prop goes away is no longer mixed").toEqual([true, false]);
    await page.getByText("Name").click();
    expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).name), "a label without an id focuses its field").toBe("name");
    await page.close();
  });

  for (const id of done) {
    const c = components.find((x) => x.id === id)!;
    test(`${id}: the example renders components.json's markup`, async () => {
      const mod = await import(`../packages/components/examples/${id}.tsx`);
      expect(await compare(c.html, render(mod.default()))).toBeNull();
      const vs = (mod.variants ?? {}) as Record<string, () => unknown>;
      expect(Object.keys(vs).sort()).toEqual((c.variants ?? []).map((v) => v.name).sort());
      for (const v of c.variants ?? []) expect(await compare(v.html, render(vs[v.name]!())), v.name).toBeNull();
    });
  }
});
