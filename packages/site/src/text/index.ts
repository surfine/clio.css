// The languages the site is written in. English is at the site's root; each other language is a
// folder that mirrors it (zh-hans/window.html beside window.html).
import { en } from "./en.tsx";
import { zhHans } from "./zh-hans.tsx";
import { zhHant } from "./zh-hant.tsx";
import type { Lang, LangId, Text } from "./types.ts";

export const LANGS: Lang[] = [
  { id: "en", dir: "", tag: "en", label: "English" },
  { id: "zh-hans", dir: "zh-hans/", tag: "zh-Hans", label: "简体中文" },
  { id: "zh-hant", dir: "zh-hant/", tag: "zh-Hant", label: "繁體中文" },
];
export const TEXT: Partial<Record<LangId, Text>> = { en, "zh-hans": zhHans, "zh-hant": zhHant };
/** The languages that have a text: the ones the site is built in. */
export const built = (): Lang[] => LANGS.filter((l) => TEXT[l.id]);
