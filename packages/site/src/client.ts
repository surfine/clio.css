// The site's behaviour: the era pop-up and the copy buttons. tooling/build-site.ts bundles this with
// Vite and inlines the result at the end of every page. The era itself is applied before the first
// paint by the script in <head> (Site.tsx, EARLY_ERA); this file keeps the pop-up in step with it.
const root = document.documentElement;
// NeXTSTEP ships in its own file (clio.nextstep.css): the page swaps stylesheets for it.
const sheet = document.getElementById("clio-sheet");
function set(era: string): void {
  root.setAttribute("data-era", ["platinum", "system7", "drawingboard", "nextstep"].indexOf(era) >= 0 ? era : "system6");
  const href = era === "nextstep" ? "dist/clio.nextstep.css" : "dist/clio.css";
  if (sheet && sheet.getAttribute("href") !== href) sheet.setAttribute("href", href);
}
const popup = document.querySelector<HTMLSelectElement>("select#era");
if (popup) {
  popup.value = root.getAttribute("data-era") ?? "system6";
  popup.addEventListener("change", () => {
    set(popup.value);
    try {
      localStorage.setItem("clio-era", popup.value);
    } catch {}
  });
}
document.querySelectorAll<HTMLButtonElement>("button.copy").forEach((button) => {
  button.addEventListener("click", () => {
    const text = document.getElementById(button.getAttribute("data-copy") as string)?.textContent ?? "";
    const done = (): void => {
      button.textContent = "Copied";
      setTimeout(() => {
        button.textContent = "Copy HTML";
      }, 1500);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
  });
});
