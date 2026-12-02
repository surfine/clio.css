// What the Installer window writes: the lines that add clio.css to a page or a project. The site
// renders the default (Easy Install) at build time; client.ts calls this again when an option changes.
export type Use = "html" | "esm" | "preact" | "react";
export type Sheet = "all" | "system6" | "system7" | "drawingboard" | "platinum" | "nextstep";
export const USES: Use[] = ["html", "esm", "preact", "react"];
export const SHEETS: Sheet[] = ["all", "system6", "system7", "drawingboard", "platinum", "nextstep"];

export function installCode(o: { use: Use; sheet: Sheet; js: boolean; name: string; version: string }): string {
  const file = o.sheet === "all" ? "clio.css" : `clio.${o.sheet}.css`;
  const cdn = `https://unpkg.com/${o.name}@${o.version}/dist/`;
  if (o.use === "html") return [`<link rel="stylesheet" href="${cdn}${file}">`, ...(o.js ? [`<script src="${cdn}clio.js" defer></script>`] : [])].join("\n");
  // package.json exports every sheet by name except Drawing Board's, which is reached through dist/
  const sheet = o.sheet === "all" ? o.name : o.sheet === "drawingboard" ? `${o.name}/dist/${file}` : `${o.name}/${o.sheet}`;
  const lines = [`npm install ${o.name}${o.use === "esm" ? "" : ` ${o.name}-${o.use} ${o.use}`}`, "", `import "${sheet}";`];
  if (o.use !== "esm") lines.push(`import { Window, Button } from "${o.name}-${o.use}";`);
  if (o.js) lines.push(`import { install } from "${o.name}/js.esm";`, "install();");
  return lines.join("\n");
}
