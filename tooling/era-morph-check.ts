// Checks the era morph without a browser: the generated rules evaluate, at the two
// ends of each pair, to the same values as the two eras (no jump when the morph
// attribute comes on), the midpoint stays on whole pixels, the light/dark guard
// switches at the midpoint, and the runtime's states are right.
//   node tooling/era-morph-check.ts
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, pair, loadTokens, resolve, normalise, parseColor, ERAS } from "./era-morph.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = 0;
const ok = (cond: boolean, msg: string) => { if (!cond) { failed++; console.log("FAIL " + msg); } };

// ---- A small evaluator for exactly the functions era-morph.css uses ----
type Lin = Record<string, number>; // unit -> coefficient ("" = plain number)
function evalCalc(expr: string): Lin {
  const toks = expr.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?[a-z%]*|[-+*/()]/gi) || [];
  let i = 0;
  const num = (t: string): Lin => { const m = /^(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)([a-z%]*)$/i.exec(t)!; return { [m[2]!.toLowerCase()]: parseFloat(m[1]!) }; };
  const add = (a: Lin, b: Lin, s: number): Lin => { const r = { ...a }; for (const k in b) r[k] = (r[k] || 0) + s * b[k]!; return r; };
  const scalar = (a: Lin) => Object.keys(a).every((k) => k === "" || Math.abs(a[k]!) < 1e-12);
  const mul = (a: Lin, b: Lin): Lin => { if (scalar(b)) { const r: Lin = {}; for (const k in a) r[k] = a[k]! * (b[""] || 0); return r; } if (scalar(a)) return mul(b, a); throw new Error("unit*unit in " + expr); };
  const factor = (): Lin => { const t = toks[i++]!; if (t === "(") { const v = sum(); i++; return v; } if (t === "-") return mul(factor(), { "": -1 }); return num(t); };
  const term = (): Lin => { let v = factor(); while (toks[i] === "*" || toks[i] === "/") { const op = toks[i++]; const f = factor(); v = op === "*" ? mul(v, f) : mul(v, { "": 1 / (f[""] || NaN) }); } return v; };
  const sum = (): Lin => { let v = term(); while (toks[i] === "+" || toks[i] === "-") { const op = toks[i++]; v = add(v, term(), op === "+" ? 1 : -1); } return v; };
  return sum();
}
const showLin = (l: Lin) => { const ks = Object.keys(l).filter((k) => Math.abs(l[k]!) > 1e-9); if (!ks.length) return `0${Object.keys(l).find((k) => k) || ""}`; if (ks.length > 1) return ks.map((k) => `${+l[k]!.toFixed(4)}${k}`).join("+"); const k = ks[0]!; return `${+l[k]!.toFixed(4)}${k}`; };
const rgba = (c: number[]) => `rgba(${c.slice(0, 3).map((x) => Math.round(x)).join(",")},${+c[3]!.toFixed(3)})`;

function innermost(s: string, name: string): { at: number; end: number; inner: string } | null {
  let best: { at: number; end: number; inner: string } | null = null;
  const re = new RegExp(`${name}\\(`, "g"); let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    let d = 0, j = m.index + name.length;
    for (; j < s.length; j++) { if (s[j] === "(") d++; else if (s[j] === ")" && --d === 0) break; }
    const inner = s.slice(m.index + name.length + 1, j);
    if (!inner.includes(`${name}(`)) { best = { at: m.index, end: j + 1, inner }; break; }
  }
  return best;
}

const splitTop = (v: string) => { const out: string[] = []; let d = 0, cur = ""; for (const c of v) { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { out.push(cur.trim()); cur = ""; } else cur += c; } out.push(cur.trim()); return out; };

export function evaluate(value: string, mix: number, tokens: Record<string, string>): string {
  let s = resolve(value.replaceAll("var(--clio-era-mix)", String(mix)), tokens);
  for (let guard = 0; guard < 500; guard++) {
    let f = innermost(s, "clamp");
    if (f) { const [lo, x, hi] = splitTop(f.inner).map((p) => evalCalc(p)); const v = Math.min(Math.max(x!["%"] || 0, lo!["%"] || 0), hi!["%"] || 0); s = s.slice(0, f.at) + `${v}%` + s.slice(f.end); continue; }
    f = innermost(s, "calc");
    if (f) { s = s.slice(0, f.at) + showLin(evalCalc(f.inner)) + s.slice(f.end); continue; }
    f = innermost(s, "round");
    if (f) { const [, x] = splitTop(f.inner).map((p) => p.trim()); const l = evalCalc(x!); s = s.slice(0, f.at) + `${Math.round(l["px"] || 0)}px` + s.slice(f.end); continue; }
    f = innermost(s, "color-mix");
    if (f) {
      const parts = splitTop(f.inner); // "in srgb", "A", "B W%"
      const a = parseColor(parts[1]!)!; const m = /^(.*\S)\s+(-?[\d.]+)%$/.exec(parts[2]!)!; const b = parseColor(m[1]!)!; const w = parseFloat(m[2]!) / 100;
      // premultiplied sRGB mix, as CSS Color 5 specifies
      const alpha = a[3] * (1 - w) + b[3] * w;
      const ch = (k: number) => (alpha ? (a[k]! * a[3] * (1 - w) + b[k]! * b[3] * w) / alpha : 0);
      s = s.slice(0, f.at) + rgba([ch(0), ch(1), ch(2), alpha]) + s.slice(f.end); continue;
    }
    break;
  }
  return s;
}
// Canonical form for comparing: colours to rgba(), 0 to 0px, whitespace collapsed.
const canon = (v: string) => v
  .replace(/rgba?\([^)]*\)|#[0-9a-f]{3,8}(?![\w-])|(?<![\w-])(?:black|white|transparent)(?![\w-])/gi, (c) => { const p = parseColor(c); return p ? rgba(p) : c; })
  .replace(/(?<![\w.-])0(?![\w.%])/g, "0px").replace(/(\d)\.0+(?=[a-z%\s,)]|$)/gi, "$1").replace(/\s+/g, " ").trim();

// ---- 1. The committed file is what the generator writes ----
const { css, reports } = render();
const file = readFileSync(join(root, "examples", "era-morph", "era-morph.css"), "utf8");
ok(file === css, "examples/era-morph/era-morph.css is stale (node tooling/era-morph.ts)");

// ---- 2. Both ends of every morphed token equal the two eras; the middle stays on whole pixels ----
let checked = 0, normalised = 0;
for (const r of reports) {
  const A = loadTokens(r.a), B = loadTokens(r.b);
  for (const m of r.morphed) {
    const v = (m as { value: string }).value;
    const ra = resolve(A[m.name]!, A), rb = resolve(B[m.name]!, B);
    const n = normalise(m.name, ra, rb);
    const at0 = canon(evaluate(v, 0, A)), at1 = canon(evaluate(v, 1, B));
    const want = (x: string, t: Record<string, string>) => canon(evaluate(x, 0, t)); // the source's own calc() evaluated the same way
    const exact = at0 === want(ra, A) && at1 === want(rb, B);
    const okEnds = exact || (!!n && at0 === want(n[0], A) && at1 === want(n[1], B));
    if (!exact) normalised++;
    ok(okEnds, `${r.a}-${r.b} ${m.name}: ends\n   got  ${at0.slice(0, 160)}\n   want ${canon(ra).slice(0, 160)}\n   got  ${at1.slice(0, 160)}\n   want ${canon(rb).slice(0, 160)}`);
    for (const t of [0.25, 0.5, 0.75]) {
      const mid = evaluate(v, t, t < 0.5 ? A : B);
      ok(!/NaN|calc\(|round\(|color-mix\(|clamp\(/.test(mid), `${m.name} at ${t} did not evaluate: ${mid.slice(0, 120)}`);
      if (v.includes("round(")) ok(!/\d\.\d+px/.test(mid.replace(/\d+\.\d+e|em/g, "")), `${m.name} at ${t} leaves a fraction of a pixel: ${mid.slice(0, 120)}`);
    }
    checked++;
  }
}

// ---- 3. Light/dark guard: selection colours switch at the midpoint, never grey ----
{
  const r = reports.find((x) => x.a === "system7")!;
  const sel = r.morphed.find((m) => m.name === "--clio-selection-bg") as { value: string } | undefined;
  ok(!!sel, "system7-drawingboard morphs --clio-selection-bg");
  if (sel) {
    const S7 = loadTokens("system7"), DB = loadTokens("drawingboard");
    ok(canon(evaluate(sel.value, 0.49, S7)) === canon(S7["--clio-selection-bg"]!), "selection-bg holds system7 until the midpoint");
    ok(canon(evaluate(sel.value, 0.51, DB)) === canon(DB["--clio-selection-bg"]!), "selection-bg is drawingboard after the midpoint");
  }
}

// ---- 4. Runtime states ----
const rt = await import(join(root, "examples", "era-morph", "era-morph.js"));
for (let i = 0; i < ERAS.length; i++) { const s = rt.eraState(i); ok(s.era === ERAS[i] && s.morph === null && s.mix === null, `at era ${i} no morph (identity)`); }
ok(rt.eraState(0.3).era === "system6" && rt.eraState(0.7).era === "system7", "data-era is the nearest era");
ok(rt.eraState(1.5).morph === "system7-drawingboard" && Math.abs(rt.eraState(1.5).mix - 0.5) < 1e-9, "midpoint mix is 0.5");
ok(rt.eraState(2.9995).morph === null && rt.eraState(2.9995).era === "platinum", "near an era counts as the era");
ok(rt.eraState(-1).era === "system6" && rt.eraState(9).era === "platinum", "progress is clamped");
ok(rt.snapped(1.94) === 2 && rt.snapped(1.85) === 1.85, "detents snap within 0.1 only");
let monotone = true; for (let t = 0; t < 1; t += 0.01) if (rt.smoothstep(t + 0.01) < rt.smoothstep(t)) monotone = false;
ok(monotone && rt.smoothstep(0) === 0 && rt.smoothstep(1) === 1, "smoothstep is monotone 0..1");

// ---- 5. Each pair's rule outranks the era rules it overrides ----
// Era tokens sit on :root / [data-era="x"] / :is([data-era="x"], …) (one attribute).
// [data-era][data-era-morph="a-b"] has two. Report any rule that could match <html>
// with two or more attributes or classes and declares a morphed token.
const base = readFileSync(join(root, "dist", "clio.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const morphedNames = new Set(reports.flatMap((r) => r.morphed.map((m) => m.name)));
const strong: string[] = [];
for (const m of base.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)) {
  for (const sel of m[1]!.split(/,(?![^(]*\))/).map((x) => x.trim())) {
    if (/[\s>+~]/.test(sel.replace(/\([^)]*\)/g, ""))) continue; // has a combinator: not the root element itself
    const weight = (sel.replace(/:where\([^)]*\)/g, "").replace(/:is\(([^)]*)\)/g, (_, x) => x.split(",")[0]).match(/\[|\.|:(?!root|is|where)/g) || []).length;
    if (weight < 2) continue;
    const decl = [...m[2]!.matchAll(/(--clio-[\w-]+)\s*:/g)].map((x) => x[1]!).filter((n) => morphedNames.has(n));
    if (decl.length) strong.push(`${sel} { ${decl.join(", ")} }`);
  }
}

console.log(`${reports.map((r) => `${r.a}->${r.b} ${r.morphed.length} morph / ${r.discrete.length} switch / ${r.onlyOne.length} one era`).join("; ")}`);
console.log(`${checked} morphed tokens evaluated at 0, 0.25, 0.5, 0.75 and 1 (${normalised} through a shadow, border or box normaliser)`);
console.log(strong.length ? `note: ${strong.length} root-level rules outrank the morph: ${strong.join(" | ")}` : "no root-level rule outranks the morph");
console.log(failed ? `${failed} FAILED` : "all era morph checks pass");
process.exit(failed ? 1 : 0);
