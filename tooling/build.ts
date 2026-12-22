// Build clio.css with no dependencies.
//   dist/clio.css            System 6 by default; data-era="platinum" switches any subtree
//   dist/clio.system6.css    System 6 only
//   dist/clio.system7.css    System 7 as the page default
//   dist/clio.platinum.css   Platinum as the page default
//   dist/clio.drawingboard.css  Mac OS 8.5 Drawing Board as the page default
//   dist/clio.nextstep.css   NeXTSTEP 3.3 as the page default (D14; never in clio.css)
//   *.min.css, dist/fonts/, dist/components.json
//   docs/ (the site), docs/retro/ (the same site for 1990s browsers), llms.txt, llms-full.txt, EVIDENCE.md
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import * as esbuild from "esbuild";
import { build as viteBuild } from "vite";
import { execFileSync } from "node:child_process";
import { components, AIS6 } from "../packages/core/src/components.ts";
import { buildSite } from "./build-site.ts";
import { render as renderEraMorph } from "./era-morph.ts";
import { buildRetro, setRetroAside } from "./build-retro.ts";
import { renderLlms, renderLlmsFull, renderEvidence, renderSitemap } from "./site.ts";
// The layers (named as src/ named its files) come from the component fragments in packages/core.
import { srcFiles, source } from "../packages/core/src/bundles.ts";
import { contract, rootTokens } from "../packages/core/src/contract.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const read = (p: string): string => readFileSync(join(root, p), "utf8");
const write = (p: string, s: string): void => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); };

const eras = " * clio.css draws five eras: System 6, System 7, Mac OS 8.5 Drawing Board, Mac OS 9 Platinum and NeXTSTEP 3.3.\n";
const banner = (variant: string, scope: string): string => `/*! clio.css ${pkg.version}${variant} | MIT | ${pkg.homepage}
${eras} * This file: ${scope}.
 * Measured values traced to AI System 6; see EVIDENCE.md.
 * Includes art from system.css (MIT) and pixel reconstructions of Apple control art; see THIRD-PARTY.md. */\n`;

// clio.js draws scroll bars as elements (fixed-size scroll boxes, held arrows, the
// dragged outline). Every ::-webkit-scrollbar rule is copied onto those elements, right
// after the original, so the two bars share one set of rules. Each pseudo-class maps to
// one class (or an always-true :not()), keeping the rules' relative specificity.
const SB = "> .clio-sb-anchor > ";
const ANY = ":not(.clio-sb-never)";
function mirrorSelector(sel: string): string | null {
  const m = sel.match(/^(.*?)::-webkit-scrollbar(-[a-z]+)?((?::[a-z-]+)*)$/s);
  if (!m) return null;
  const [, host, part = "", states] = m;
  if (/html\.clio-scrollbars\)?\s*$/.test(host) && !/\*\)?\s*$/.test(host)) return null;   // the page's own scroll bar stays native
  const st = states.split(":").filter(Boolean);
  if (st.includes("start") && st.includes("increment") || st.includes("end") && st.includes("decrement")) return null;   // double arrows: placed by clio.js
  let axis = "", own = "";
  for (const s of st) {
    if (s === "vertical") axis += ".clio-sb-v";
    else if (s === "horizontal") axis += ".clio-sb-h";
    else if (s === "decrement") own += ".clio-sb-dec";
    else if (s === "increment") own += ".clio-sb-inc";
    else if (s === "start" || s === "end") own += ANY;
    else if (s === "active") own += ".clio-held";
    else if (s === "hover") own += ":hover";
    else throw new Error("mirrorSelector: unknown scroll-bar state :" + s);
  }
  const bar = `.clio-sb${axis}`;
  if (part === "") return `${host} ${SB}${bar}${own}`;
  if (part === "-corner") return `${host} ${SB}.clio-sb-corner${own}`;
  return `${host} ${SB}${bar} > .clio-sb${part}${own}`;
}
function splitList(sel: string): string[] {
  const out = []; let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++; else if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function mirrorScrollbars(css: string): string {
  let out = "", i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) { out += css.slice(i); break; }
    // the rule's prelude starts after the last top-level "}" or comment
    let depth = 1, j = open + 1;
    while (depth && j < css.length) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
    const chunk = css.slice(i, j);
    out += chunk;
    const prelude = css.slice(i, open).replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!prelude.startsWith("@") && prelude.includes("::-webkit-scrollbar")) {
      const sels = splitList(prelude).map(mirrorSelector).filter(Boolean);
      if (sels.length) out += "\n\n" + sels.join(",\n") + " " + css.slice(open, j);
    }
    i = j;
  }
  return out;
}
const part = (f: string): string => {
  const css = source(f).trim() + "\n";
  return /scrollbar-js/.test(f) ? css : mirrorScrollbars(css);
};
// NeXTSTEP (src/93-nextstep.css) ships only in its own file: clio.css stays the Classic bundle (D5, D14).
const isNext = (f: string): boolean => f.includes("nextstep");
const all = srcFiles.filter((f) => !isNext(f)).map(part).join("\n");
const isEra = (f: string): boolean => /system7|platinum|drawingboard|nextstep/.test(f);
// Drawing Board shares the Platinum layer, whose rules are scoped to either era.
const SHARED = ':is([data-era="platinum"], [data-era="drawingboard"])';
const layers: Record<string, string[]> = { system7: ["system7"], platinum: ["platinum"], drawingboard: ["platinum", "drawingboard"], nextstep: ["nextstep"] };
const eraDefault = (era: string): string => srcFiles
  .filter((f) => !isEra(f) || (layers[era].some((l) => f.includes(l)) && !(f.includes("platinum-only") && era !== "platinum")))
  .map((f) => (isEra(f) ? part(f).replaceAll(SHARED, ":root").replaceAll(`[data-era="${era}"]`, ":root") : part(f)))
  .join("\n");
const system6 = srcFiles.filter((f) => !isEra(f)).map(part).join("\n").replace(',\n[data-era="system7"]', "");
const system7Default = eraDefault("system7");
const platinumDefault = eraDefault("platinum");
const drawingboardDefault = eraDefault("drawingboard");
// In Chromium a NeXTSTEP scroll-bar rule under :root did not apply (2026-11-26:
// \`:root .x::-webkit-scrollbar-button:vertical:start\` was ignored where \`html .x::…\` and
// \`[data-era] .x::…\` applied), so its scroll-bar rules take html as the page default.
const nextstepDefault = srcFiles
  .filter((f) => !isEra(f) || f.includes("nextstep"))
  .map((f) => (isEra(f) ? part(f).replace(/\[data-era="nextstep"\](?=[^{};]*?::-webkit-scrollbar)/g, "html").replaceAll('[data-era="nextstep"]', ":root") : part(f)))
  .join("\n");

function minify(css: string): string {
  return css
    .replace(/\/\*(?!!)[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};])\s*/g, "$1")
    .replace(/,\s+/g, ",")
    .replace(/;}/g, "}")
    .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3(?![0-9a-f])/gi, "#$1$2$3")   // #aabbcc -> #abc (data URIs spell # as %23)
    .replace(/ ?> ?/g, ">")    // combinators (data URIs spell > as %3E)
    .replace(/: (?=[^;{}]*[;}])/g, ":")   // "prop: value" (selectors never put a space after a colon)
    .replace(/\/\*![\s\S]*?\*\//, (m) => m + "\n")
    .trim() + "\n";
}

// Lightning CSS (Vite's css.transformer option, Parcel) refuses a relative url() in a custom property,
// because the property may be read from another file. The single-era files' token art is small
// (4 to 6 KB), so they carry it as data: URIs. clio.css and clio.drawingboard.css would grow by 85 KB:
// they keep the files, and Lightning CSS cannot build them.
const inlineTokenArt = (css: string): string => css.replace(/--clio-[\w-]+\s*:[^;{}]*/g, (token) =>
  token.replace(/art\/[\w/-]+\.png/g, (f) => `data:image/png;base64,${readFileSync(join(root, f), "base64")}`));

rmSync(join(root, "dist"), { recursive: true, force: true });
const outputs = {
  "clio.css": banner("", "the four Classic eras, System 6 by default (NeXTSTEP is clio.nextstep.css)") + all,
  "clio.system6.css": banner(" (System 6 only)", "System 6 only") + inlineTokenArt(system6),
  "clio.system7.css": banner(" (System 7 default)", "System 7 only, as the page default") + inlineTokenArt(system7Default),
  "clio.platinum.css": banner(" (Platinum default)", "Platinum only, as the page default") + inlineTokenArt(platinumDefault),
  "clio.drawingboard.css": banner(" (Drawing Board default)", "Drawing Board only, as the page default") + drawingboardDefault,
  "clio.nextstep.css": `/*! clio.css ${pkg.version} (NeXTSTEP) | MIT | ${pkg.homepage}
${eras} * This file: NeXTSTEP 3.3 only: windows, menus, controls, scrollers, browser and dock.
 * Every value is measured, inferred or adapted; see EVIDENCE.md.
 * Fonts: Clio Sans NX is Liberation Sans 2 (SIL OFL 1.1), renamed; see THIRD-PARTY.md. */\n` + inlineTokenArt(nextstepDefault),
};
for (const [name, css] of Object.entries(outputs)) {
  write(`dist/${name}`, css);
  write(`dist/${name.replace(/\.css$/, ".min.css")}`, minify(css));
}
mkdirSync(join(root, "dist/fonts"), { recursive: true });
for (const f of readdirSync(join(root, "fonts"))) copyFileSync(join(root, "fonts", f), join(root, "dist/fonts", f));
// Drawing Board theme art: the files the stylesheets reference, beside them.
const artFiles = [...new Set([...(all + nextstepDefault).matchAll(/url\("(art\/[^"]+)"\)/g)].map((m) => m[1]))].sort();   // NeXTSTEP's cursors too
const copyArt = (to: string): void => {
  for (const f of artFiles) { mkdirSync(dirname(join(root, to, f)), { recursive: true }); copyFileSync(join(root, f), join(root, to, f)); }
};
copyArt("dist");
// clio.js, the optional behaviour layer: ES modules (packages/core/src/runtime/ and each component's
// *.behaviour.ts), bundled by Vite into dist/clio.js (a plain script that sets window.clio, as ever)
// and dist/clio.mjs (the same modules; importing it installs nothing: call its install()).
// The Appearance > Sound panel for sites that serve sound packs is still one TypeScript file
// (packages/core/src/sounds-panel/), checked strict and emitted by tsc as a plain script (.build/, then here). The globals'
// types ship as dist/clio.d.ts (types/clio.d.ts).
const tsc = join(root, "node_modules/.bin/tsc");
if (!existsSync(tsc)) { console.error("tsc not found: run npm install (typescript is a dev dependency)."); process.exit(1); }
rmSync(join(root, ".build"), { recursive: true, force: true });
execFileSync(tsc, ["-p", root], { stdio: "inherit" });
const emitted = (f: string): string => read(`.build/${f}`).replace(/^"use strict";\n/, "");   // the scripts keep "use strict" inside their own function
const runtime = "packages/core/src/runtime";
const jsBanner = read(`${runtime}/clio.ts`).match(/^\/\*![\s\S]*?\*\//)![0] + "\n";   // clio.ts opens with the /*! banner
async function bundleRuntime(entry: string, format: "iife" | "es"): Promise<string> {
  const out = await viteBuild({
    configFile: false, root, logLevel: "warn", publicDir: false,
    build: {
      write: false, minify: false, target: "es2022", reportCompressedSize: false,
      lib: { entry: join(root, runtime, entry), formats: [format], name: "clio" },
      rolldownOptions: { output: { strict: false, topLevelVar: false,  comments: { legal: false, annotation: true, jsdoc: false } } },
    },
  });
  const chunks = (Array.isArray(out) ? out : [out]).flatMap((o) => ("output" in o ? o.output : []));
  const chunk = chunks.find((c) => c.type === "chunk");
  if (chunks.length !== 1 || !chunk || chunk.type !== "chunk") throw new Error(`clio runtime ${format} build: expected one chunk, got ${chunks.length}`);
  // a script keeps "use strict" inside its own function, so concatenating it does not make its neighbours strict
  return format === "iife" ? chunk.code.replace(/^\(function\(\) \{\n/, '(function() {\n"use strict";\n') : chunk.code;
}
const version = (js: string): string => js.replace("0.0.0-source", pkg.version);
write("dist/clio.js", version(jsBanner + await bundleRuntime("iife.ts", "iife")));
write("dist/clio.mjs", version(jsBanner + await bundleRuntime("clio.ts", "es")));
write("dist/clio-sounds-panel.js", emitted("clio-sounds-panel.js"));
for (const f of readdirSync(join(root, "types"))) write(`dist/${f}`, read(`types/${f}`));
// clio.min.js: the same program, minified by esbuild (a dev dependency). It bundles the entry itself
// instead of minifying dist/clio.js: esbuild folds, inlines and drops unused top-level code in a
// module graph, which it cannot do inside the function Vite wraps a script in (about 800 bytes).
const min = esbuild.buildSync({ entryPoints: [join(root, runtime, "iife.ts")], bundle: true, format: "iife", target: "es2020", minify: true, legalComments: "none", write: false, logLevel: "warning" }).outputFiles[0]!.text;
if (!min.startsWith('"use strict";(()=>{')) throw new Error("clio.min.js: esbuild's iife wrapper changed");
write("dist/clio.min.js", version(jsBanner + min.replace('"use strict";(()=>{', '(()=>{"use strict";')));   // "use strict" inside the function, as in clio.js

// Machine-readable component index.
const index = {
  name: "clio.css",
  version: pkg.version,
  description: pkg.description,
  homepage: pkg.homepage,
  license: pkg.license,
  eras: [
    { id: "system6", name: "Macintosh System 6", attribute: 'data-era="system6"', default: true, file: "dist/clio.system6.css" },
    { id: "system7", name: "Macintosh System 7 (colour)", attribute: 'data-era="system7"', file: "dist/clio.system7.css" },
    { id: "drawingboard", name: "Mac OS 8.5 Drawing Board (beta theme)", attribute: 'data-era="drawingboard"', file: "dist/clio.drawingboard.css" },
    { id: "platinum", name: "Mac OS 8/9 Platinum", attribute: 'data-era="platinum"', file: "dist/clio.platinum.css" },
    { id: "nextstep", name: "NeXTSTEP 3.3", attribute: 'data-era="nextstep"', file: "dist/clio.nextstep.css", bundle: false },
  ],
  install: {
    npm: `npm install ${pkg.name}`,
    cdn: `https://unpkg.com/${pkg.name}@${pkg.version}/dist/clio.css`,
    jsdelivr: `https://cdn.jsdelivr.net/npm/${pkg.name}@${pkg.version}/dist/clio.css`,
  },
  evidenceStatuses: {
    measured: "read from real pixels of the era",
    inferred: "reasoned from documentation or behaviour, not measured",
    adapted: "a deliberate departure for the web (touch, focus, contrast)",
    "third-party": "art or font from a named, licensed project",
  },
  evidenceBase: AIS6,
  components,
};
const json = JSON.stringify(index, null, 2) + "\n";
write("dist/components.json", json);

// The host contract (M2) and each era's page-default token values.
const eraFiles: Record<string, keyof typeof outputs> = { system6: "clio.system6.css", system7: "clio.system7.css", drawingboard: "clio.drawingboard.css", platinum: "clio.platinum.css", nextstep: "clio.nextstep.css" };
const tokens = Object.fromEntries(Object.entries(eraFiles).map(([era, f]) => [era, rootTokens(outputs[f])]));
for (const [era, t] of Object.entries(tokens)) write(`dist/tokens/${era}.json`, JSON.stringify(t, null, 2) + "\n");
const c = contract(pkg.version, components, tokens);
write("dist/contract.js", `// clio.css ${pkg.version} host contract (generated by tooling/build.ts)\nexport default ${JSON.stringify(c, null, 2)};\n`);
// The types are exact except token values (art is data URIs): each era's names, as strings.
const { tokens: _values, ...shape } = c;
const tokenTypes = Object.entries(c.tokens).map(([era, t]) => `    ${era}: {\n${Object.keys(t).map((k) => `      ${JSON.stringify(k)}: string;`).join("\n")}\n    };`).join("\n");
write("dist/contract.d.ts", `// clio.css ${pkg.version} host contract: dist/contract.js's eras, components and token names.\ndeclare const contract: ${JSON.stringify(shape, null, 2).replace(/\n}$/, ",\n  \"tokens\": {\n" + tokenTypes + "\n  }\n}")};\nexport default contract;\n`);

// Site and agent-facing files.
setRetroAside(root);
rmSync(join(root, "docs"), { recursive: true, force: true });
const { pages, langs } = await buildSite({ pkg, components });
for (const [file, html] of Object.entries(pages)) write(`docs/${file}`, html);
write("docs/components.json", json);
// the era slider's rules, from the tokens just written: for the home page and the example
const morph = renderEraMorph().css;
write("docs/era-morph.css", morph);
write("examples/era-morph/era-morph.css", morph);
const llms = renderLlms({ pkg, components });
const llmsFull = renderLlmsFull({ pkg, components, css: all });
write("docs/llms.txt", llms);
write("docs/llms-full.txt", llmsFull);
write("llms.txt", llms);
write("docs/sitemap.xml", renderSitemap({ pkg, pages: Object.keys(pages) }));
write("docs/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${pkg.homepage}sitemap.xml\n`);
write("docs/.nojekyll", "");
// GitHub Pages serves the site at the host named here (the homepage in package.json)
write("docs/CNAME", `${new URL(pkg.homepage).host}\n`);
// the touch bench for real phones (test/touch.html; not indexed)
copyFileSync(join(root, "test/touch.html"), join(root, "docs/touch.html"));
// the sound panel's demo (test/sounds-panel.html; ?base= points it at a pack, none ship)
copyFileSync(join(root, "test/sounds-panel.html"), join(root, "docs/sounds-panel.html"));
// reusable AI agent rules template
copyFileSync(join(root, "AGENT-RULES.md"), join(root, "docs/agent-rules.md"));
write("EVIDENCE.md", renderEvidence({ pkg, components }));
mkdirSync(join(root, "docs/dist/fonts"), { recursive: true });
for (const f of readdirSync(join(root, "dist"))) {
  if (f.endsWith(".css") || f.endsWith(".js")) copyFileSync(join(root, "dist", f), join(root, "docs/dist", f));
}
for (const f of readdirSync(join(root, "dist/fonts"))) copyFileSync(join(root, "dist/fonts", f), join(root, "docs/dist/fonts", f));
copyArt("docs/dist");
copyFileSync(join(root, "assets/og.png"), join(root, "docs/og.png"));
copyFileSync(join(root, "assets/favicon.svg"), join(root, "docs/favicon.svg"));
await buildRetro({ root, pkg, components, langs });

// Size report.
for (const f of readdirSync(join(root, "dist")).filter((f) => f.endsWith(".css")).sort()) {
  const buf = readFileSync(join(root, "dist", f));
  console.log(`${f.padEnd(24)} ${String(buf.length).padStart(7)} B  gzip ${String(gzipSync(buf).length).padStart(6)} B`);
}
console.log(`${components.length} components, ${components.reduce((n, c) => n + c.evidence.length, 0)} evidence rows, ${artFiles.length} art files`);
