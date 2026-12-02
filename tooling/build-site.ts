// The docs site (docs/index.html and one page per component): packages/site/src as Preact components, rendered to static HTML
// with Vite's SSR build and preact-render-to-string. The page's behaviour (era switcher, copy
// buttons) is packages/site/src/client.ts, bundled by Vite and inlined at the end of the page.
// "clio-jsx" resolves to the Preact seam, as in tooling/build-components.ts and vitest.config.ts.
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import type { Component, PackageInfo } from "../packages/core/src/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = join(root, "packages/site/src");
const shared = { configFile: false, root, logLevel: "warn", publicDir: false } as const;

async function bundleClient(): Promise<string> {
  const out = await build({
    ...shared,
    build: {
      write: false, minify: false, target: "es2022", reportCompressedSize: false,
      lib: { entry: join(site, "client.ts"), formats: ["iife"], name: "clioSite" },
    },
  });
  const chunks = (Array.isArray(out) ? out : [out]).flatMap((o) => ("output" in o ? o.output : []));
  const chunk = chunks.find((c) => c.type === "chunk");
  if (chunks.length !== 1 || !chunk || chunk.type !== "chunk") throw new Error(`site client build: expected one chunk, got ${chunks.length}`);
  return `\n${chunk.code.trim()}\n  `;
}

export type RetroLang = { dir: string; menu: Record<"home" | "readMe" | "installer" | "evidence" | "about", string>; groups: Record<string, string> };

/** The site's pages as HTML, keyed by file (index.html, <component id>.html, and the same under each language's folder), and each language's menu words for the retro edition. */
export async function buildSite({ pkg, components }: { pkg: PackageInfo; components: Component[] }): Promise<{ pages: Record<string, string>; langs: RetroLang[] }> {
  const outDir = join(root, ".build/site");
  await build({
    ...shared,
    oxc: { jsx: { runtime: "automatic", importSource: "preact" } },
    resolve: { alias: { "clio-jsx": join(root, "packages/preact/src/jsx.ts") } },
    build: { ssr: join(site, "entry.tsx"), outDir, emptyOutDir: true, minify: false, target: "es2022", reportCompressedSize: false },
  });
  const { renderPages, retroLangs } = (await import(pathToFileURL(join(outDir, "entry.js")).href)) as { renderPages: (props: { pkg: PackageInfo; components: Component[]; script: string }) => Record<string, string>; retroLangs: () => RetroLang[] };
  const pages = renderPages({ pkg, components, script: await bundleClient() });
  // preact-render-to-string closes void elements with "/>"; the page has always written them plain
  // (an attribute value may hold ">", so quoted strings are skipped whole)
  return { langs: retroLangs(), pages: Object.fromEntries(Object.entries(pages).map(([page, html]) => [`${page}.html`, html.replace(/<(meta|link|input|br)\b((?:"[^"]*"|[^">])*?)\s?\/>/g, "<$1$2>")])) };
}
