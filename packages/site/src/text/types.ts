// The site's words. Each language is one file beside this one (en.tsx is the source; the others
// translate its prose). Selectors, markup, token names and the evidence rows are never translated:
// they come from components.json as they are.
import type { ComponentChildren } from "preact";
import type { EvidenceStatus } from "../../../core/src/types.ts";
import type { Sheet, Use } from "../install.ts";

export type LangId = "en" | "zh-hans" | "zh-hant";
/** `dir` is the folder under the site's root ("" for English); `tag` is the HTML lang. */
export type Lang = { id: LangId; dir: string; tag: string; label: string };
export type Counts = { components: number; rows: number } & Record<EvidenceStatus, number>;
export type Links = { repo: string; root: string; name: string; version: string };
/** A component's prose in another language. `variants` follow components.json's order. */
export type Prose = { summary: string; accessibility: string; variants?: { name: string; note: string }[] };

export type Text = {
  title: string;
  description: string;
  pageTitle: (name: string) => string;
  pageDescription: (name: string, summary: string) => string;
  ogAlt: string;
  skip: string;
  menu: { home: string; readMe: string; installer: string; evidence: string; retro: string; find: string; about: string };
  groups: Record<"windows" | "controls" | "lists", { menu: string; title: string }>;
  contents: string;
  components: string;
  era: string;
  eraSlide: string;
  copy: string;
  copied: string;
  copyHtml: string;
  example: string;
  readMe: {
    title: string;
    lede: ComponentChildren;
    packageTitle: string;
    packageItems: (n: Counts) => ComponentChildren[];
    erasTitle: string;
    erasHead: [string, string, string, string];
    erasDefault: string;
    erasOwnFile: string;
    measuredFrom: Record<"system6" | "system7" | "drawingboard" | "platinum" | "nextstep", string>;
    erasNote: ComponentChildren;
    systemCss: ComponentChildren;
    agents: (l: Links) => ComponentChildren;
  };
  installer: {
    title: string;
    mode: string;
    easy: string;
    custom: string;
    options: string;
    use: string;
    uses: Record<Use, string>;
    sheet: string;
    sheets: Record<Sheet, string>;
    js: string;
    easyNote: ComponentChildren;
    filesNote: ComponentChildren;
  };
  policy: { title: string; body: (l: Links) => ComponentChildren };
  status: Record<EvidenceStatus, string>;
  about: { title: string; version: (v: string) => string; body: (l: Links) => ComponentChildren; ok: string };
  info: {
    title: (name: string) => string;
    selectors: string;
    tokens: string;
    tokenHead: [string, string];
    accessibility: string;
    aliases: (kit: string, codes: ComponentChildren) => ComponentChildren;
    aliasesLead: string;
    evidence: (n: number) => string;
    caption: string;
    head: [string, string, string, string];
  };
  compare: string;
  find: { title: string; label: string; hint: string; none: string; failed: string; done: string; kinds: Record<"component" | "token" | "evidence", string> };
  /** Marks a passage this language has not translated yet; the build searches for it. */
  untranslated?: string;
  prose?: Record<string, Prose>;
};
