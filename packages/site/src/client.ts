// The site's behaviour: the era pop-up, the copy buttons, the Installer's options, the token values
// in a component's Info window, and the About and Find boxes. tooling/build-site.ts bundles this with
// Vite and inlines the result at the end of every page. The era itself is applied before the first
// paint by the script in <head> (Site.tsx, EARLY_ERA); this file keeps the pop-up in step with it.
import { ERAS as MORPH, preload, setEra, snapped } from "../../../examples/era-morph/era-morph.js";
import { type Sheet, type Use, installCode } from "./install.ts";

const root = document.documentElement;
const $ = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
// NeXTSTEP ships in its own file (clio.nextstep.css): the page swaps stylesheets for it.
const sheet = $<HTMLLinkElement>("clio-sheet");
const popup = document.querySelector<HTMLSelectElement>("select#era");

/* ---- Info: each token's value in the chosen era ---- */
const tokens = document.querySelector<HTMLElement>("dd[data-tokens]");
function readTokens(): void {
  const stage = document.querySelector(".example");
  if (!tokens || !stage) return;
  // a token may be declared on the component itself, not on the page: read it where it first has a value
  const places = [...stage.querySelectorAll("*"), stage].map((e) => getComputedStyle(e));
  for (const cell of tokens.querySelectorAll<HTMLElement>("td[data-token]")) {
    const name = cell.getAttribute("data-token") as string;
    const value = places.map((s) => s.getPropertyValue(name).trim()).find(Boolean) ?? "";
    cell.textContent = value.length > 72 ? `${value.slice(0, 70)}…` : value || "—";
    cell.title = value.length > 72 ? value : "";
  }
}
if (tokens) {
  const [name, value] = (tokens.getAttribute("data-tokens") as string).split("|");
  const table = document.createElement("table");
  table.className = "evidence tokens";
  table.innerHTML = `<thead><tr><th scope="col"></th><th scope="col"></th></tr></thead><tbody></tbody>`;
  const heads = table.querySelectorAll("th");
  (heads[0] as HTMLElement).textContent = name ?? "";
  (heads[1] as HTMLElement).textContent = value ?? "";
  for (const code of tokens.querySelectorAll("code")) {
    const row = (table.tBodies[0] as HTMLTableSectionElement).insertRow();
    row.insertCell().append(code.cloneNode(true));
    row.insertCell().setAttribute("data-token", code.textContent ?? "");
  }
  tokens.replaceChildren(table);
  readTokens();
}

/* ---- Era ---- */
const slider = $<HTMLInputElement>("era-slider");
/* Between two eras the pop-up shows the nearest one's name on an item of its own, left out of the
   menu, so that choosing the era itself is a change. */
const between = popup && new Option("", "between");
if (between) between.hidden = true;
function keep(era: string, mixed = false): void {
  if (popup && between) {
    popup.value = era;
    if (mixed) {
      between.text = popup.selectedOptions[0]?.text ?? "";
      if (!between.parentNode) popup.append(between);
      popup.value = "between";
    } else between.remove();
  }
  try {
    localStorage.setItem("clio-era", era);
  } catch {}
}
function set(era: string): void {
  root.removeAttribute("data-era-morph");
  root.style.removeProperty("--clio-era-mix");
  root.setAttribute("data-era", ["platinum", "system7", "drawingboard", "nextstep"].indexOf(era) >= 0 ? era : "system6");
  const now = sheet?.getAttribute("href") ?? "";
  const href = now.replace(/clio(\.nextstep)?\.css$/, era === "nextstep" ? "clio.nextstep.css" : "clio.css");
  if (sheet && now !== href) {
    sheet.addEventListener("load", readTokens, { once: true });
    sheet.setAttribute("href", href);
  }
  keep(root.getAttribute("data-era") as string);
  place();
  readTokens();
}
if (popup) {
  popup.value = root.getAttribute("data-era") ?? "system6";
  popup.addEventListener("change", () => set(popup.value));
}
/* The slider: 100 to an era, drawn to each one it comes near. Between two eras era-morph.css mixes
   their tokens; the pop-up and the kept era are the nearest. */
function place(): void {
  const at = MORPH.findIndex((era) => era === root.getAttribute("data-era"));
  if (!slider || at < 0) return;
  slider.value = String(at * 100);
  slider.setAttribute("aria-valuetext", popup?.selectedOptions[0]?.text ?? "");
}
function slide(): void {
  if (!slider) return;
  const at = snapped(slider.valueAsNumber / 100), state = setEra(at), i = Math.floor(at);
  keep(state.era, !!state.morph);
  const name = (era: string | undefined): string => popup?.querySelector<HTMLOptionElement>(`option[value="${era}"]`)?.text ?? "";
  slider.setAttribute("aria-valuetext", state.morph ? `${name(MORPH[i])} – ${name(MORPH[i + 1])}, ${Math.round((at - i) * 100)}%` : name(state.era));
}
if (slider) {
  (slider.parentElement as HTMLElement).hidden = false;
  slider.addEventListener("pointerup", () => slider.focus({ preventScroll: true }));   // Safari's drag leaves the keys elsewhere
  place();
  slider.addEventListener("input", slide);
  // The other eras' pictures: when the page is idle, or sooner if someone reaches for the slider.
  let ready = false;
  const warm = (): void => {
    if (ready) return;
    ready = true;
    void preload((sheet?.href ?? "").replace("clio.nextstep.css", "clio.css"));
  };
  for (const type of ["pointerenter", "pointerdown", "focus"]) slider.addEventListener(type, warm, { once: true });
  const idle = (): void => void ("requestIdleCallback" in window ? requestIdleCallback(warm) : setTimeout(warm, 500));
  if (document.readyState === "complete") idle();
  else addEventListener("load", idle, { once: true });
  slider.addEventListener("change", () => {
    slider.value = String(snapped(slider.valueAsNumber / 100) * 100);
  });
  // An arrow key goes to the next quarter of the way, Page Up and Page Down to the next era.
  slider.addEventListener("keydown", (e) => {
    const by = { ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25, PageUp: 100, PageDown: -100 }[e.key];
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const step = Math.abs(by), at = slider.valueAsNumber / step;
    slider.value = String((by > 0 ? Math.floor(at) + 1 : Math.ceil(at) - 1) * step);
    slide();
  });
}
for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-era-link]")) {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    set(link.getAttribute("data-era-link") as string);
  });
}

/* ---- Copy ---- */
document.querySelectorAll<HTMLButtonElement>("button.copy").forEach((button) => {
  const label = button.textContent;
  button.addEventListener("click", () => {
    const text = $(button.getAttribute("data-copy") as string)?.textContent ?? "";
    const done = (): void => {
      button.textContent = button.getAttribute("data-done");
      setTimeout(() => {
        button.textContent = label;
      }, 1500);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
  });
});

/* ---- Installer ---- */
const installer = document.querySelector<HTMLFormElement>("form.installer");
if (installer) {
  const mode = $<HTMLSelectElement>("install-mode"), options = $<HTMLFieldSetElement>("install-options");
  const use = $<HTMLSelectElement>("install-use"), which = $<HTMLSelectElement>("install-sheet"), js = $<HTMLInputElement>("install-js");
  const code = document.querySelector("#install-code code");
  const write = (): void => {
    if (!mode || !options || !use || !which || !js || !code) return;
    const custom = mode.value === "custom";
    options.hidden = !custom;
    code.textContent = installCode({
      use: custom ? (use.value as Use) : "html",
      sheet: custom ? (which.value as Sheet) : "all",
      js: custom && js.checked,
      name: installer.getAttribute("data-name") as string,
      version: installer.getAttribute("data-version") as string,
    });
  };
  installer.hidden = false;
  installer.addEventListener("change", write);
  installer.addEventListener("submit", (e) => e.preventDefault());
  write();
}

/* ---- About and Find: a menu item with data-open opens the box of that id ---- */
for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-open]")) {
  const box = $<HTMLDialogElement>(link.getAttribute("data-open") as string);
  if (!box) continue;
  link.addEventListener("click", (e) => {
    e.preventDefault();
    if (!box.open) box.showModal();
    box.querySelector<HTMLInputElement>("input")?.select();
  });
}

type Entry = { kind: "component" | "token" | "evidence"; text: string; where: string; href: string };
const find = $<HTMLDialogElement>("find-box");
if (find) {
  const q = $<HTMLInputElement>("find-q") as HTMLInputElement;
  const hint = find.querySelector(".find-hint") as HTMLElement, list = find.querySelector(".find-results") as HTMLElement;
  const start = hint.textContent;
  let index: Entry[] | undefined, loading: Promise<void> | undefined;
  const load = (): Promise<void> =>
    (loading ??= fetch(find.getAttribute("data-index") as string)
      .then((r) => r.json())
      .then((d: { components: { id: string; name: string; summary: string; selectors: string[]; tokens: string[]; evidence: { claim: string }[] }[] }) => {
        // components first, then tokens, then evidence rows
        index = [
          ...d.components.map((c) => ({ kind: "component" as const, text: `${c.name} ${c.summary} ${c.selectors.join(" ")}`, where: c.name, href: `${c.id}.html` })),
          ...d.components.flatMap((c) => c.tokens.map((t) => ({ kind: "token" as const, text: t, where: c.name, href: `${c.id}.html#info` }))),
          ...d.components.flatMap((c) => c.evidence.map((e) => ({ kind: "evidence" as const, text: e.claim, where: c.name, href: `${c.id}.html#info` }))),
        ];
      }));
  const show = (): void => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || !index) {
      list.hidden = true;
      hint.hidden = false;
      hint.textContent = start;
      return;
    }
    const hits = index.filter((e) => words.every((w) => e.text.toLowerCase().includes(w))).slice(0, 40);
    list.replaceChildren(
      ...hits.map((e) => {
        const li = document.createElement("li"), a = document.createElement("a"), kind = document.createElement("span");
        kind.className = "find-kind";
        kind.textContent = `${find.getAttribute(`data-${e.kind}`)}: `;
        a.href = e.href;
        a.append(kind, e.kind === "component" ? e.where : `${e.text.length > 90 ? `${e.text.slice(0, 88)}…` : e.text} (${e.where})`);
        li.append(a);
        return li;
      }),
    );
    list.hidden = !hits.length;
    hint.hidden = !!hits.length;
    hint.textContent = find.getAttribute("data-none");
  };
  q.addEventListener("focus", () => {
    load().then(show, () => {
      hint.textContent = find.getAttribute("data-failed");
    });
  });
  q.addEventListener("input", show);
  // Return opens the first result; it does not press Done (clio.js leaves a handled key alone)
  q.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    list.querySelector<HTMLAnchorElement>("a")?.click();
  });
}
