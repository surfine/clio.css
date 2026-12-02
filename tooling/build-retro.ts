// The retro edition of the site, docs/retro/: the same pages as HTML 3.2 and GIFs for Netscape 3 and 4
// and Internet Explorer 3 to 5, made by packages/clio-html32 from the built site (docs/).
//
// It needs Playwright's Chromium, which draws the pictures. Without it the copy already in docs/retro
// is kept. When nothing it reads has changed since the last build here, that copy is kept too.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { Component } from "../packages/core/src/types.ts";
import { groups } from "../packages/site/src/nav.ts";
import type { RetroLang } from "./build-site.ts";

type Pkg = { name: string; homepage: string; repository: { url: string } };
const SKIP = ["touch.html", "sounds-panel.html"];
const NAMES: Record<string, string> = { "": "English", "zh-hans/": "Chinese (Simplified)", "zh-hant/": "Chinese (Traditional)" };

const walk = (dir: string): string[] => readdirSync(dir).sort().flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

/** Move docs/retro out of the way before docs/ is emptied. */
export function setRetroAside(root: string): void {
  const kept = join(root, "node_modules/.cache/clio-retro/kept");
  rmSync(kept, { recursive: true, force: true });
  if (!existsSync(join(root, "docs/retro"))) return;
  mkdirSync(join(root, "node_modules/.cache/clio-retro"), { recursive: true });
  renameSync(join(root, "docs/retro"), kept);
}

export async function buildRetro({ root, pkg, components, langs }: { root: string; pkg: Pkg; components: Component[]; langs: RetroLang[] }): Promise<void> {
  const docs = join(root, "docs"), out = join(docs, "retro"), kept = join(root, "node_modules/.cache/clio-retro/kept"), stamp = join(root, "node_modules/.cache/clio-retro/hash");
  const tool = join(root, "packages/clio-html32");
  const repo = pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
  // one run of the converter per language: its pages are a folder of their own, with menus in its words
  const others = langs.filter((l) => l.dir).flatMap((l) => walk(join(docs, l.dir)).map((f) => relative(docs, f).split("\\").join("/")));
  const configs = langs.map((l) => ({
    title: "clio.css",
    skip: l.dir ? SKIP : [...SKIP, ...others],
    pictureQuery: "?era={era}",
    menus: [
      { label: "clio.css", items: [
        { label: l.menu.home, href: "index.html" },
        { label: l.menu.readMe, href: "index.html#start" },
        { label: l.menu.installer, href: "index.html#install" },
        { label: l.menu.evidence, href: "index.html#evidence-policy" },
        { label: l.menu.about, href: "index.html#about" },
        { sep: true },
        // the other languages, named in ASCII: an English page has no Chinese font to draw their own names with
        ...langs.filter((o) => o.dir !== l.dir).map((o) => ({ label: NAMES[o.dir] ?? o.dir, href: `${pkg.homepage}retro/${o.dir}index.html` })),
        { sep: true },
        { label: "GitHub", href: repo },
        { label: "npm", href: `https://www.npmjs.com/package/${pkg.name}` },
      ] },
      ...groups(components).map((g) => ({ label: l.groups[g.id] ?? g.menu, items: g.components.map((c) => ({ label: c.name, href: `${c.id}.html` })) })),
    ],
  }));
  const keep = (why: string): void => {
    if (existsSync(kept)) renameSync(kept, out);
    console.log(`retro edition: ${why}`);
  };

  // everything the converter reads: the built site, itself, and the browser that draws
  const hash = createHash("sha256").update(JSON.stringify(configs));
  const inputs = [
    ...walk(docs).filter((f) => !f.endsWith("sitemap.xml")),
    ...["src", "bin", "assets"].flatMap((d) => (existsSync(join(tool, d)) ? walk(join(tool, d)) : [])),
    join(root, "node_modules/playwright-core/package.json"),
  ];
  for (const f of inputs) hash.update(relative(root, f)).update(readFileSync(f));
  const digest = hash.digest("hex");
  if (existsSync(kept) && existsSync(stamp) && readFileSync(stamp, "utf8") === digest) return keep("unchanged");

  const { chromium } = await import("playwright");
  const canLaunch = await chromium.launch().then((b) => b.close().then(() => true), () => false);
  if (!canLaunch) return keep(existsSync(kept) ? "kept as it is (no Chromium: npx playwright install chromium)" : "not built (no Chromium: npx playwright install chromium)");

  mkdirSync(join(root, "node_modules/.cache/clio-retro"), { recursive: true });
  const base = new URL(pkg.homepage).pathname + "retro/";
  // English first: its run empties docs/retro, and the others then write their folders into it
  for (const [i, l] of langs.entries()) {
    const configFile = join(root, `node_modules/.cache/clio-retro/config${l.dir ? `-${l.dir.replace("/", "")}` : ""}.json`);
    writeFileSync(configFile, JSON.stringify(configs[i]));
    const log = execFileSync(process.execPath, [join(tool, "bin/clio-html32.mjs"), "--src", join(docs, l.dir), "--out", join(out, l.dir), "--base", base + l.dir,
      "--origin", pkg.homepage + l.dir, "--static-only", "--preset", "none", "--config", configFile, "--check-links"], { encoding: "utf8", maxBuffer: 64 << 20 });
    console.log(`retro edition${l.dir ? ` (${l.dir.replace("/", "")})` : ""}: ${log.trim().split("\n").filter((x) => !/^(layout|emit) /.test(x)).join("; ")}`);
  }
  rmSync(kept, { recursive: true, force: true });
  writeFileSync(stamp, digest);
}
