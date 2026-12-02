#!/usr/bin/env node
import { argv, exit } from "node:process";
import { readFileSync } from "node:fs";

if (argv.includes("-v") || argv.includes("--version")) {
  console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
  exit(0);
}
if (argv.includes("-h") || argv.includes("--help") || argv.length <= 2) {
  console.log(`clio-html32: convert a static site into HTML 3.2 and GIFs drawn with clio.css

Usage:
  clio-html32 --src <dir> [--out <dir>] [options]

Options:
  --src <dir>       Source site (required)
  --out <dir>       Output directory (default: ./dist-html32; emptied first)
  --base <path>     URL path the output is served from (default: /)
  --origin <url>    Original site, for links to files that are not converted (default: http://classicmac.top/)
  --config <file>   Settings: title, menus, skip, pictureQuery (default: html32.json in --src; see README)
  --era <name>      system6 | system7 | platinum | drawingboard | nextstep (default: system7)
  --clio <file>     clio.css stylesheet to draw with (default: the installed clio.css for --era)
  --depth <mode>    Content image colours: auto | 1bit | 16 | 64 (default: 1bit for system6, else auto)
  --static-only     Plain static links, no edge worker needed (SourceForge, GitHub Pages)
  --preset <name>   auto | classicmac | none (default: auto)
  --only <pages>    Comma-separated source pages to build
  --check-links     Check every internal link, image and #anchor after the build
  -v, --version     Print the version
  -h, --help        Show this help

Needs Chromium for Playwright (npx playwright install chromium).
`);
  exit(0);
}

await import("../src/build.mjs");
