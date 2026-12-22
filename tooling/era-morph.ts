// Era morph: one continuous number between two neighbouring eras, in token space.
// Learned from ZeroKit's AppleUIEra (MIT, Oskar Groth): draw once, make the era a
// transform. Here the "draw" is clio.css's own era rules and the transform is the
// root tokens, interpolated slot by slot between two eras.
//
//   node tooling/era-morph.ts            writes examples/era-morph/era-morph.css
//   node tooling/era-morph.ts --check    writes nothing, exits 1 if the file is stale
//
// Rules (the page runtime is examples/era-morph/era-morph.js):
// - data-era is always the NEAREST era, so structural rules switch at the midpoint.
// - data-era-morph="a-b" and --clio-era-mix (0..1, already eased) are set only
//   strictly between two eras. At an era itself both are removed, so every era
//   renders exactly as it does today (ZeroKit's identity guarantee).
// - A token is morphed only when both eras give it a value of the same shape:
//   the same text with colours, lengths and percentages in the same places.
//   Colours mix with color-mix(), whole px lengths round to whole pixels (1-bit art
//   stays crisp; a fractional end travels unrounded so both ends stay exact), everything else (art, fonts and their sizes, keywords, unitless numbers) stays with
//   the nearest era.
// - A colour slot that flips between light and dark (selection black to lavender)
//   does not fade through grey: it switches at the midpoint (ZeroKit's polarity guard).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ERAS = ["system6", "system7", "drawingboard", "platinum"] as const;
const MIX = "var(--clio-era-mix)";
const MAX_VALUE = 1600; // longer templates stay discrete (inline art)

type Tokens = Record<string, string>;
type Slot = { kind: "color" | "px" | "len" | "num"; text: string };
type Part = string | Slot;

export function loadTokens(era: string): Tokens {
  return JSON.parse(readFileSync(join(root, "dist", "tokens", era + ".json"), "utf8"));
}

// var() resolution inside one era's root tokens.
export function resolve(value: string, t: Tokens, depth = 0): string {
  if (depth > 12) return value;
  let out = "", i = 0;
  while (i < value.length) {
    const at = value.indexOf("var(", i);
    if (at < 0) { out += value.slice(i); break; }
    out += value.slice(i, at);
    let d = 0, j = at + 3;
    for (; j < value.length; j++) { if (value[j] === "(") d++; else if (value[j] === ")" && --d === 0) break; }
    const inner = value.slice(at + 4, j);
    const comma = inner.indexOf(",");
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    if (name in t) out += resolve(t[name]!, t, depth + 1);
    else if (fallback !== undefined) out += resolve(fallback, t, depth + 1);
    else out += value.slice(at, j + 1);
    i = j + 1;
  }
  return out;
}

const NAMED: Record<string, [number, number, number, number]> = {
  black: [0, 0, 0, 1], white: [255, 255, 255, 1], transparent: [0, 0, 0, 0],
  gray: [128, 128, 128, 1], grey: [128, 128, 128, 1], silver: [192, 192, 192, 1],
};

export function parseColor(s: string): [number, number, number, number] | null {
  s = s.trim().toLowerCase();
  if (s in NAMED) return NAMED[s]!;
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1]!;
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (k: number) => parseInt(h.slice(k, k + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = /^rgba?\(([^)]*)\)$/.exec(s);
  if (m) {
    const p = m[1]!.split(/[\s,/]+/).filter(Boolean);
    const ch = (x: string) => (x.endsWith("%") ? (parseFloat(x) * 255) / 100 : parseFloat(x));
    const a = p[3] === undefined ? 1 : p[3]!.endsWith("%") ? parseFloat(p[3]!) / 100 : parseFloat(p[3]!);
    if (p.length < 3 || p.slice(0, 3).some((x) => Number.isNaN(ch(x)))) return null;
    return [ch(p[0]!), ch(p[1]!), ch(p[2]!), a];
  }
  return null;
}

export function luminance(c: [number, number, number, number]): number {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}

// Split a value into literal text and slots. Literal text must match between eras.
export function tokenize(v: string): Part[] {
  const parts: Part[] = [];
  const re = /url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*'|rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}(?![\w-])|(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)(?:px|%|em|rem|ch|ex|vh|vw|pt|deg|ms|s)?(?![\w-])|(?<![\w-])(?:black|white|transparent|gray|grey|silver)(?![\w-])/g;
  let last = 0, m: RegExpExecArray | null;
  const lit = (s: string) => { if (!s) return; const p = parts[parts.length - 1]; if (typeof p === "string") parts[parts.length - 1] = p + s; else parts.push(s); };
  while ((m = re.exec(v))) {
    const s = m[0];
    lit(v.slice(last, m.index));
    last = m.index + s.length;
    if (s.startsWith("url(") || s.startsWith('"') || s.startsWith("'")) { lit(s); continue; }
    if (parseColor(s)) { parts.push({ kind: "color", text: s }); continue; }
    if (s.endsWith("px")) parts.push({ kind: "px", text: s });
    else if (/[a-z%]$/i.test(s)) parts.push({ kind: "len", text: s });
    else parts.push({ kind: "num", text: s });
  }
  lit(v.slice(last));
  return parts;
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

export type Morph = { name: string; value: string } | { name: string; discrete: string };

// The interpolated value of one token, or why it stays with the nearest era.
export function morphValue(name: string, a: string, b: string): Morph {
  const pa = tokenize(a), pb = tokenize(b);
  if (pa.length !== pb.length) return { name, discrete: "shape" };
  let out = "", changed = false;
  for (let i = 0; i < pa.length; i++) {
    let x = pa[i]!, y = pb[i]!;
    // A bare 0 next to a length is that length's zero (calc() cannot add 0 and 4px).
    if (typeof x !== "string" && typeof y !== "string") {
      if (x.kind === "num" && x.text === "0" && (y.kind === "px" || y.kind === "len")) x = { kind: "px", text: "0px" };
      if (y.kind === "num" && y.text === "0" && (x.kind === "px" || x.kind === "len")) y = { kind: "px", text: "0px" };
    }
    if (typeof x === "string" || typeof y === "string") {
      if (typeof x !== typeof y || norm(x as string) !== norm(y as string)) return { name, discrete: "shape" };
      out += x; continue;
    }
    if (x.text === y.text) { out += x.text; continue; }
    const lengthy = (k: Slot["kind"]) => k === "px" || k === "len";
    if (x.kind === "color" && y.kind === "color") {
      const ca = parseColor(x.text)!, cb = parseColor(y.text)!;
      // Polarity guard: a light/dark flip switches at the midpoint instead of fading through grey.
      const w = Math.abs(luminance(ca) - luminance(cb)) > 0.5 && ca[3] > 0 && cb[3] > 0
        ? `clamp(0%, (${MIX} - 0.5) * 100000%, 100%)`
        : `calc(${MIX} * 100%)`;
      out += `color-mix(in srgb, ${x.text}, ${y.text} ${w})`;
    } else if (x.kind === "px" && y.kind === "px" && Number.isInteger(parseFloat(x.text)) && Number.isInteger(parseFloat(y.text))) {
      out += `round(nearest, calc(${x.text} + (${y.text} - ${x.text}) * ${MIX}), 1px)`;
    } else if (lengthy(x.kind) && lengthy(y.kind)) {
      out += `calc(${x.text} + (${y.text} - ${x.text}) * ${MIX})`;
    } else return { name, discrete: x.kind === "num" || y.kind === "num" ? "number" : "kind" };
    changed = true;
  }
  if (!changed) return { name, discrete: "same" };
  if (out.length > MAX_VALUE) return { name, discrete: "size" };
  return { name, value: out };
}

// Semantic normalisers, ZeroKit's morphRadius/morphFill idea for CSS values: rewrite
// "no shadow", "no border" and short box shorthands into the same shape as the other
// era's value, so they can travel instead of switching.
const topSplit = (v: string) => { const out: string[] = []; let d = 0, cur = ""; for (const c of v) { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { out.push(cur.trim()); cur = ""; } else cur += c; } out.push(cur.trim()); return out; };
const words = (v: string) => { const out: string[] = []; let d = 0, cur = ""; for (const c of v) { if (c === "(") d++; if (c === ")") d--; if (/\s/.test(c) && !d) { if (cur) out.push(cur); cur = ""; } else cur += c; } if (cur) out.push(cur); return out; };
const isLen = (w: string) => /^-?(?:\d+\.?\d*|\.\d+)(?:px|em|rem|%)?$/.test(w);
type Shadow = { inset: boolean; lens: string[]; color: string };
function parseShadows(v: string): Shadow[] | null {
  if (v.trim() === "none") return [];
  const out: Shadow[] = [];
  for (const item of topSplit(v)) {
    const w = words(item); let inset = false, color = ""; const lens: string[] = [];
    for (const x of w) { if (x === "inset") inset = true; else if (isLen(x)) lens.push(x === "0" ? "0px" : x); else if (parseColor(x) && !color) color = x; else return null; }
    if (lens.length < 2 || lens.length > 4 || !color) return null;
    while (lens.length < 4) lens.push("0px");
    out.push({ inset, lens, color });
  }
  return out;
}
const showShadows = (s: Shadow[]) => s.map((x) => `${x.inset ? "inset " : ""}${x.lens.join(" ")} ${x.color}`).join(", ");
export function normalise(name: string, a: string, b: string): [string, string] | null {
  const sa = parseShadows(a), sb = parseShadows(b);
  if (sa && sb && (sa.length || sb.length)) {
    const n = Math.max(sa.length, sb.length);
    const pad = (s: Shadow[], o: Shadow[]) => { const r = [...s]; for (let i = s.length; i < n; i++) r.push({ inset: o[i]!.inset, lens: ["0px", "0px", "0px", "0px"], color: "transparent" }); return r; };
    const A = pad(sa, sb), B = pad(sb, sa);
    if (A.every((x, i) => x.inset === B[i]!.inset)) return [showShadows(A), showShadows(B)];
  }
  const noBorder = /^(?:0|0px|none|0 none|none 0|0px none)$/;
  const border = /^(\S+) (solid|dashed|dotted) (\S+)$/;
  if (noBorder.test(a.trim()) && border.test(b.trim())) return [`0px ${border.exec(b.trim())![2]} transparent`, b];
  if (noBorder.test(b.trim()) && border.test(a.trim())) return [a, `0px ${border.exec(a.trim())![2]} transparent`];
  if (/padding|margin/.test(name)) {
    const wa = words(a), wb = words(b);
    const four = (w: string[]) => [w[0], w[1] ?? w[0], w[2] ?? w[0], w[3] ?? w[1] ?? w[0]].map((x) => (x === "0" ? "0px" : x!));
    if (wa.length && wb.length && wa.length <= 4 && wb.length <= 4 && [...wa, ...wb].every(isLen) && wa.length !== wb.length)
      return [four(wa).join(" "), four(wb).join(" ")];
  }
  return null;
}

export type PairReport = { a: string; b: string; morphed: Morph[]; discrete: Morph[]; onlyOne: string[] };

// These go with something that switches at the midpoint: a pixel font is drawn for one size,
// and a pop-up's padding is the room of its arrow.
const WITH_ART = /font-size|^--clio-popup-padding$/;

// What touch screens change in every era stays as it is between two of them.
function touchTokens(): string {
  const css = readFileSync(join(root, "packages/core/src/foundation/adapt.css"), "utf8");
  const block = /@media \(pointer: coarse\) \{\s*:root,\s*\[data-era\] \{([^}]*)\}/.exec(css);
  if (!block) throw new Error("era-morph: no touch tokens in adapt.css");
  return block[1]!.trimEnd();
}

export function pair(a: string, b: string): PairReport {
  const A = loadTokens(a), B = loadTokens(b);
  const morphed: Morph[] = [], discrete: Morph[] = [], onlyOne: string[] = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    if (!(k in A) || !(k in B)) { onlyOne.push(k); continue; }
    if (A[k] === B[k]) continue; // same raw value: follows the morphed tokens it refers to
    // Raw first (keeps var() references and keeps the rule short), then fully resolved.
    if (WITH_ART.test(k)) { discrete.push({ name: k, discrete: "art" }); continue; }
    let m = morphValue(k, A[k]!, B[k]!);
    if (!("value" in m)) m = morphValue(k, resolve(A[k]!, A), resolve(B[k]!, B));
    if (!("value" in m)) {
      const n = normalise(k, resolve(A[k]!, A), resolve(B[k]!, B));
      if (n) { const m2 = morphValue(k, n[0], n[1]); if ("value" in m2) m = m2; }
    }
    ("value" in m ? morphed : discrete).push(m);
  }
  return { a, b, morphed, discrete, onlyOne };
}

export function render(): { css: string; reports: PairReport[] } {
  const reports = ERAS.slice(0, -1).map((e, i) => pair(e, ERAS[i + 1]!));
  let css = `/* clio.css era morph (generated by tooling/era-morph.ts; do not edit).
   Load after clio.css. examples/era-morph/era-morph.js sets data-era to the nearest
   era, and data-era-morph and --clio-era-mix only between two eras. */
@property --clio-era-mix { syntax: "<number>"; inherits: true; initial-value: 0; }
`;
  for (const r of reports) {
    css += `\n/* ${r.a} -> ${r.b}: ${r.morphed.length} tokens morph, ${r.discrete.length} switch at the midpoint, ${r.onlyOne.length} belong to one era */\n`;
    css += `[data-era][data-era-morph="${r.a}-${r.b}"] {\n`;
    for (const m of r.morphed) css += `  ${m.name}: ${(m as { value: string }).value};\n`;
    css += `}\n`;
  }
  css += `\n/* Touch screens: the same sizes as at the eras. */\n@media (pointer: coarse) {\n  [data-era][data-era-morph] {${touchTokens()}\n  }\n}\n`;
  return { css, reports };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { css, reports } = render();
  const file = join(root, "examples", "era-morph", "era-morph.css");
  for (const r of reports) {
    const why: Record<string, number> = {};
    for (const d of r.discrete) why[(d as { discrete: string }).discrete] = (why[(d as { discrete: string }).discrete] || 0) + 1;
    console.log(`${r.a} -> ${r.b}: ${r.morphed.length} morph, ${r.discrete.length} discrete ${JSON.stringify(why)}, ${r.onlyOne.length} in one era only`);
  }
  if (process.argv.includes("--check")) {
    let old = ""; try { old = readFileSync(file, "utf8"); } catch {}
    if (old !== css) { console.log("era-morph.css is stale: run node tooling/era-morph.ts"); process.exit(1); }
    console.log("era-morph.css is current");
  } else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, css);
    console.log(`wrote ${file.slice(root.length + 1)} (${css.length} bytes)`);
  }
}
