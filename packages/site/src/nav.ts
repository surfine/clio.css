// The site's navigation: which menu of the menu bar, and which group of the home page's overview and
// the Contents window, each component belongs to. A new component must be added to one group
// (packages/site/src/Site.tsx throws when one is missing).
import type { Component } from "../../core/src/types.ts";

/** `menu` is the title in the menu bar, kept short for a phone; `title` heads the group elsewhere. */
export type Group = { id: string; menu: string; title: string; components: Component[] };

const GROUPS: [id: string, menu: string, title: string, ids: string[]][] = [
  ["windows", "Windows", "Windows and desktop", ["window", "dialog", "nav-dialog", "standard-file", "rounded-window", "side-utility-window", "menu", "desktop", "control-strip", "dock", "miniwindow", "shelf", "balloon", "placard", "split-bar", "scrollbar"]],
  ["controls", "Controls", "Controls", ["button", "bevel-button", "help-button", "checkbox", "radio", "text-field", "select", "combo-box", "pull-down", "color-well", "form", "slider", "little-arrows", "disclosure", "tabs", "fieldset", "progress", "chasing-arrows", "image-well"]],
  ["lists", "Lists", "Lists and type", ["listbox", "list-view", "browser", "typography"]],
];

export function groups(components: Component[]): Group[] {
  const byId = new Map(components.map((c) => [c.id, c]));
  const out = GROUPS.map(([id, menu, title, ids]) => ({
    id,
    menu,
    title,
    components: ids.map((i) => {
      const c = byId.get(i);
      if (!c) throw new Error(`site nav: no component "${i}"`);
      byId.delete(i);
      return c;
    }),
  }));
  if (byId.size) throw new Error(`site nav: add ${[...byId.keys()].join(", ")} to a group in packages/site/src/nav.ts`);
  return out;
}
