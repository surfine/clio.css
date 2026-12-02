// The server-rendered entry that tooling/build-site.ts builds with Vite and imports.
import { renderToString } from "preact-render-to-string";
import type { Component, PackageInfo } from "../../core/src/types.ts";
import { type ExampleModule, Site } from "./Site.tsx";
import { built } from "./text/index.ts";

// Every example in packages/components/examples, keyed by component id.
const modules = import.meta.glob<ExampleModule>("../../components/examples/*.tsx", { eager: true });
const examples = Object.fromEntries(Object.entries(modules).map(([path, mod]) => [path.replace(/^.*\/(.+)\.tsx$/, "$1"), mod]));

/** Every page of the site in every language: "index" and one per component, keyed by path without ".html" (zh-hans/window). */
export function renderPages(props: { pkg: PackageInfo; components: Component[]; script: string }): Record<string, string> {
  const pages = ["index", ...props.components.map((c) => c.id)];
  return Object.fromEntries(built().flatMap((lang) => pages.map((page) => [`${lang.dir}${page}`, `<!doctype html>\n${renderToString(<Site {...props} examples={examples} page={page} lang={lang} />)}\n`])));
}
