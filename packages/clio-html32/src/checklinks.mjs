// Verify that every internal src/href/background in the built site resolves to an existing file
// and that all #fragment anchors exist on their target pages.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export function checkLinks(dist, base = "/") {
  const walk = d => readdirSync(d).flatMap(n => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  const html = walk(dist).filter(f => f.endsWith(".html"));
  const names = new Map(html.map(f => [
    relative(dist, f),
    new Set([...readFileSync(f, "latin1").matchAll(/<a name="([^"]+)"/g)].map(m => m[1])),
  ]));
  let bad = 0, checked = 0;
  for (const f of html) {
    const s = readFileSync(f, "latin1"), rel = relative(dist, f);
    for (const [, attr, u] of s.matchAll(/\b(src|href|background)="([^"]+)"/g)) {
      if (!u.startsWith(base) || u.startsWith("//")) continue;
      checked++;
      let [p, frag] = u.slice(base.length).split("#");
      p = p.split("?")[0] || "index.html";
      const file = p.startsWith("n/") ? p.slice(2) : p;
      if (!existsSync(join(dist, file))) {
        bad++;
        console.log(`missing  ${rel}: ${attr}=${u}`);
        continue;
      }
      if (frag && file.endsWith(".html") && !names.get(file)?.has(frag)) {
        bad++;
        console.log(`no anchor ${rel}: ${u}`);
      }
    }
  }
  console.log(`${html.length} pages, ${checked} internal references, ${bad} broken`);
  return bad === 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dist, base = "/"] = process.argv.slice(2);
  if (!dist) {
    console.error("usage: checklinks.mjs <dist> [base=/]");
    process.exit(1);
  }
  process.exit(checkLinks(dist, base) ? 0 : 1);
}
