import { optedOut } from "../../runtime/shared.ts";

/* ---- Tabs ----------------------------------------------------------------- */
// Opt-in, as a framework may already switch the panes: on a tablist marked data-clio-tabs,
// clicking a tab that names its pane (aria-controls) brings the pane to the front. The tab
// row is one Tab stop; Left, Right, Home and End move along it (WAI-ARIA APG, adapted: the
// Mac had no keyboard tabs).
const LIST = "[role=tablist][data-clio-tabs]";
const usable = ":not(:disabled, [aria-disabled=true])";
const tabsOf = (list: Element) => [...list.querySelectorAll<HTMLElement>("[role=tab][aria-controls]")];
const paneOf = (tab: Element) => document.getElementById(tab.getAttribute("aria-controls")!);

function show(list: Element, front: HTMLElement) {
  for (const tab of tabsOf(list)) {
    tab.setAttribute("aria-selected", String(tab === front));
    tab.tabIndex = tab === front ? 0 : -1;
    paneOf(tab)?.toggleAttribute("hidden", true);
  }
  paneOf(front)?.toggleAttribute("hidden", false);   // last: tabs may share one pane
}

function claim(root: Document | Element) {
  const own = root instanceof Element && root.closest(LIST);   // a tab added to a row
  for (const list of own ? [own] : root.querySelectorAll(LIST)) {
    const tabs = tabsOf(list), front = tabs.find((t) => t.getAttribute("aria-selected") === "true") ?? tabs.find((t) => t.matches(usable)) ?? tabs[0];
    if (front && !optedOut(list)) show(list, front);
  }
}

const tabAt = (e: Event) => {
  const tab = e.target instanceof Element && e.target.closest<HTMLElement>(`${LIST} [role=tab][aria-controls]`);
  return tab && !e.defaultPrevented && !optedOut(tab) ? tab : null;
};

export function install(): void {
  document.addEventListener("click", (e) => {
    const tab = tabAt(e);
    if (tab?.matches(usable)) show(tab.closest(LIST)!, tab);
  });

  document.addEventListener("keydown", (e) => {
    const tab = tabAt(e);
    if (!tab || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const list = tab.closest(LIST)!, tabs = tabsOf(list).filter((t) => t.matches(usable));
    const ahead = getComputedStyle(list).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const at = tabs.indexOf(tab), n = tabs.length;
    const to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === ahead ? (at + 1) % n : /^Arrow(Left|Right)$/.test(e.key) ? (at - 1 + n) % n : -1;
    if (!tabs[to]) return;
    e.preventDefault();
    tabs[to].focus();
    tabs[to].click();   // the page hears it as a click too
  });

  const start = () => {
    claim(document);
    new MutationObserver((records) => {
      for (const r of records) {
        for (const n of r.addedNodes) if (n instanceof Element) claim(n);
        if (r.removedNodes.length && r.target instanceof Element && r.target.closest(LIST)) claim(r.target);   // perhaps the tab in front
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}
