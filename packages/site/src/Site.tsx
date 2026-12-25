// The docs site as Preact components. tooling/build-site.ts renders every page to a string at build
// time (Vite SSR + preact-render-to-string), so it reads in full without JavaScript. Each component's
// live specimen is drawn by the shared components (packages/components/examples/<id>.tsx); the
// snippet under it shows components.json's html. The words are in text/, one file per language.
import { ERAS as MORPH } from "../../../examples/era-morph/era-morph.js";
import type { ComponentChildren } from "preact";
import { renderToString } from "preact-render-to-string";
import type { Component, EvidenceStatus, PackageInfo } from "../../core/src/types.ts";
import { SHEETS, USES, installCode } from "./install.ts";
import { ERA } from "./labels.ts";
import { groups } from "./nav.ts";
import css from "./site.css?raw";
import { TEXT, built } from "./text/index.ts";
import type { Counts, Lang, Links, Text } from "./text/types.ts";

/** One example module: the default export is the component's markup, `variants` its named variants. */
export type ExampleModule = { default: () => ComponentChildren; variants?: Record<string, () => ComponentChildren> };
/** `page` is a component id, or "index" for the home page. Every page is a file beside its language's index.html. */
export type SiteProps = { pkg: PackageInfo; components: Component[]; examples: Record<string, ExampleModule>; script: string; page: string; lang: Lang };

/** The file a page is written to, which is also its link from any other page in the same language. */
export const fileOf = (page: string): string => `${page}.html`;

/** A passage in the page's language, or the English one behind the language's marker when it has no translation yet. */
const said = (t: Text, own: string | undefined, english: string): string => own ?? (t.untranslated ? `${t.untranslated}${english}` : english);

/** A meta description cut at a word, so the attribute as written stays within 200 characters. */
function clip(text: string): string {
  const written = (t: string): number => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").length;
  if (written(text) <= 200) return text;
  while (written(text) > 199) text = /\s/.test(text) ? text.replace(/\s+\S*$/, "") : text.slice(0, -1);
  return `${text.replace(/[,;:(，；：（]$/, "")}…`;
}

// Before the first paint: the era the reader chose (?era=, else the one kept from the last page), so
// a page does not flash System 6 first. NeXTSTEP ships in its own file: the stylesheet is swapped.
const EARLY_ERA =
  '(function(){var q=new URLSearchParams(location.search).get("era"),e=q;try{if(q)localStorage.setItem("clio-era",q);else e=localStorage.getItem("clio-era")}catch(_){}if(["system7","drawingboard","platinum","nextstep"].indexOf(e)<0)return;document.documentElement.setAttribute("data-era",e);var s=document.getElementById("clio-sheet");if(e==="nextstep")s.setAttribute("href",s.getAttribute("href").replace("clio.css","clio.nextstep.css"))})();';

// The single page this site used to be linked every component as index.html#<id> (also #h-<id> and
// #code-<id>). The home page sends those links to the component's own page before it draws.
const redirect = (ids: string[]): string =>
  `(function(){var h=location.hash.slice(1),k=h.replace(/^(h|code)-/,""),ids=${JSON.stringify(ids)};if(ids.indexOf(k)<0)k=k.replace(/-\\d+$/,"");if(ids.indexOf(k)>=0)location.replace(k+".html"+location.search+(h===k?"":"#"+h));})();`;

const Codes = ({ items, sep = " " }: { items: string[]; sep?: string }) => (
  <>
    {items.map((s, i) => (
      <>
        {i > 0 && sep}
        <code>{s}</code>
      </>
    ))}
  </>
);

function Example({ t, id, html, live, reserve, bare }: { t: Text; id: string; html: string; live: ComponentChildren; reserve: number | undefined; bare: boolean | undefined }) {
  return (
    <>
      <div class="example" data-html32="picture" data-html32-alt={`${t.example}${id}`} style={reserve ? `min-height: ${reserve}px` : undefined}>
        {bare ? live : <div class="specimen clio">{live}</div>}
      </div>
      <div class="snippet">
        <div class="snippet-bar clio" data-html32="skip">
          <button type="button" class="copy" data-copy={`code-${id}`} data-done={t.copied}>
            {t.copyHtml}
          </button>
        </div>
        <pre id={`code-${id}`}>
          <code>{html}</code>
        </pre>
      </div>
    </>
  );
}

function EvidenceTable({ t, c }: { t: Text; c: Component }) {
  return (
    <table class="evidence">
      <caption>{t.info.caption}</caption>
      <thead>
        <tr>
          {t.info.head.map((h) => (
            <th scope="col">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {c.evidence.map((e) => (
          <tr>
            <td>{ERA[e.era]}</td>
            <td>{e.claim}</td>
            <td>
              <span class={`status status-${e.status}`}>{t.status[e.status]}</span>
            </td>
            <td>
              <code>{e.source}</code>
              <br />
              <span class="upstream">{e.upstream}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The page's example again, as a still: no ids (the live one keeps them) and its own radio groups. */
const still = (live: ComponentChildren, era: string): string =>
  renderToString(<>{live}</>)
    .replace(/\s(?:id|for|aria-labelledby|aria-describedby|aria-controls|list)="[^"]*"/g, "")
    .replace(/\sname="([^"]*)"/g, ` name="$1-${era}"`);

/** A component's page: the inside of its window. The window's title is the page's h1; variants are h2. */
function ComponentDoc({ t, c, mod }: { t: Text; c: Component; mod: ExampleModule | undefined }) {
  if (!mod) throw new Error(`site: no example for ${c.id} (packages/components/examples/${c.id}.tsx)`);
  const prose = t.prose?.[c.id];
  return (
    <>
      <p>{said(t, prose?.summary, c.summary)}</p>
      <EraPopup t={t} />
      <Example t={t} id={c.id} html={c.html} live={mod.default()} reserve={c.reserveHeight} bare={c.bare} />
      {!c.eras && (
        <details class="compare" data-html32="skip">
          <summary>{t.compare}</summary>
          <div class="compare-row">
            {ERAS.filter(([era]) => era !== "nextstep").map(([era, label]) => (
              <figure>
                <figcaption>{label}</figcaption>
                <div class="stage" data-era={era} inert aria-hidden="true" dangerouslySetInnerHTML={{ __html: c.bare ? still(mod.default(), era) : `<div class="specimen clio">${still(mod.default(), era)}</div>` }} />
              </figure>
            ))}
          </div>
        </details>
      )}
      {(c.variants || []).map((v, i) => {
        const render = mod.variants?.[v.name];
        if (!render) throw new Error(`site: ${c.id} has no variant "${v.name}" in its example`);
        return (
          <>
            <h2>{said(t, prose?.variants?.[i]?.name, v.name)}</h2>
            <p>{said(t, prose?.variants?.[i]?.note, v.note)}</p>
            <Example t={t} id={`${c.id}-${i}`} html={v.html} live={render()} reserve={0} bare={c.bare} />
          </>
        );
      })}
    </>
  );
}

/** Get Info: what the component is made of. The token values are read from the page by client.ts, in the chosen era. */
function ComponentInfo({ t, c }: { t: Text; c: Component }) {
  const aliases = c.aliases ? Object.entries(c.aliases) : [];
  const prose = t.prose?.[c.id];
  return (
    <>
      <dl class="facts">
        <dt>{t.info.selectors}</dt>
        <dd>
          <Codes items={c.selectors} />
        </dd>
        <dt>{t.info.tokens}</dt>
        <dd data-tokens={t.info.tokenHead.join("|")}>
          <Codes items={c.tokens} />
        </dd>
        <dt>{t.info.accessibility}</dt>
        <dd>{said(t, prose?.accessibility, c.accessibility)}</dd>
      </dl>
      {c.aliases && (
        <p class="aliases">
          {t.info.aliasesLead}{" "}
          {aliases.map(([k, v], i) => (
            <>
              {i > 0 && "; "}
              {t.info.aliases(k, <Codes items={v} sep=", " />)}
            </>
          ))}
          .
        </p>
      )}
      <details class="evidence-details">
        <summary>{t.info.evidence(c.evidence.length)}</summary>
        <EvidenceTable t={t} c={c} />
      </details>
    </>
  );
}

const ERAS: [string, string][] = [
  ["system6", "System 6"],
  ["system7", "System 7"],
  ["drawingboard", "Drawing Board"],
  ["platinum", "Mac OS 9 Platinum"],
  ["nextstep", "NeXTSTEP"],
];

/** The era switcher: the era's own pop-up menu. Every page has one, in its first window. */
function EraPopup({ t }: { t: Text }) {
  return (
    <div class="field-row era clio" data-html32="skip">
      <label for="era">{t.era}</label>
      <select id="era" name="era" autocomplete="off">
        {ERAS.map(([value, label]) => (
          <option value={value} selected={value === "system6"}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The four Mac OS eras on one slider; between two of them the page is a mix of both (client.ts). */
function EraSlider({ t }: { t: Text }) {
  return (
    <div class="era-slide clio" data-html32="skip" hidden>
      <label for="era-slider">{t.eraSlide}</label>
      <input id="era-slider" type="range" class="ticks" min="0" max={(MORPH.length - 1) * 100} value="0" autocomplete="off" style={`--clio-slider-tick-count: ${MORPH.length}`} />
      <div class="era-marks">
        {MORPH.map((era) => (
          <a href={`?era=${era}`} data-era-link={era}>
            {ERA[era]}
          </a>
        ))}
      </div>
    </div>
  );
}

type Item = { label: string; href: string; current?: boolean | undefined; open?: string | undefined; lang?: string | undefined } | "separator";

/** One menu of the menu bar. Its title is a link too, so the bar still leads somewhere without clio.js. */
function Menu({ title, href, items, side }: { title: string; href: string; items: Item[]; side?: boolean }) {
  return (
    <li role="none" class={side ? "side" : undefined}>
      <a role="menuitem" aria-haspopup="true" aria-expanded="false" href={href}>
        {title}
      </a>
      {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it) */}
      <ul class="menu" role="menu" aria-label={title}>
        {items.map((item) =>
          item === "separator" ? (
            // biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it)
            <li role="separator" />
          ) : (
            <li role="none">
              <a role="menuitem" href={item.href} class={item.current ? "checked" : undefined} aria-current={item.current ? "page" : undefined} data-open={item.open} lang={item.lang} hreflang={item.lang}>
                {item.label}
              </a>
            </li>
          ),
        )}
      </ul>
    </li>
  );
}

/** A window of the site. The first window of a page is the active one and carries the h1. */
function Window({ id, title, first, close, home, children }: { id: string; title: string; first?: boolean; close?: boolean; home?: string; children: ComponentChildren }) {
  const Title = first ? "h1" : "h2";
  return (
    <section id={id} class={first ? "window" : "window inactive"} aria-labelledby={`h-${id}`}>
      <div class="title-bar">
        {close && (
          <a class="close" href={fileOf("index")} data-html32="skip">
            <span class="visually-hidden">{home}</span>
          </a>
        )}
        <Title class="title" id={`h-${id}`}>
          {title}
        </Title>
      </div>
      <div class="window-pane doc">{children}</div>
    </section>
  );
}

// The systems each era is measured from, oldest first, with the year that system shipped.
const TIMELINE: ["system6" | "system7" | "drawingboard" | "platinum" | "nextstep", number][] = [
  ["system6", 1991],
  ["nextstep", 1992],
  ["system7", 1996],
  ["drawingboard", 1998],
  ["platinum", 1999],
];

function ReadMe({ t, n, links, examples }: { t: Text; n: Counts; links: Links; examples: Record<string, ExampleModule> }) {
  const r = t.readMe;
  const live = (id: string): ComponentChildren => {
    const mod = examples[id];
    if (!mod) throw new Error(`site: no example for ${id}`);
    return mod.default();
  };
  return (
    <>
      <p class="lede">{r.lede}</p>
      <EraPopup t={t} />
      <EraSlider t={t} />
      <div class="example" data-html32="picture" data-html32-alt={`${t.example}window, dialog`}>
        {live("window")}
        {live("dialog")}
      </div>
      <h2>{r.packageTitle}</h2>
      <ul>
        {r.packageItems(n).map((item) => (
          <li>{item}</li>
        ))}
      </ul>
      <h2 id="eras">{r.erasTitle}</h2>
      <table class="evidence eras">
        <thead>
          <tr>
            {r.erasHead.map((h) => (
              <th scope="col">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TIMELINE.map(([era, year]) => (
            <tr>
              <th scope="row">
                <a href={`?era=${era}`} data-era-link={era}>
                  {ERA[era]}
                </a>
              </th>
              <td>
                <code>{era === "nextstep" ? "clio.nextstep.css" : era}</code> {era === "system6" && `(${r.erasDefault})`}
                {era === "nextstep" && `(${r.erasOwnFile})`}
              </td>
              <td>{r.measuredFrom[era]}</td>
              <td>{year}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{r.erasNote}</p>
      <p>{r.systemCss}</p>
      <p id="for-agents">{r.agents(links)}</p>
    </>
  );
}

function Installer({ t, links }: { t: Text; links: Links }) {
  const i = t.installer;
  return (
    <>
      <form class="installer clio" data-name={links.name} data-version={links.version} data-html32="skip" hidden>
        <div class="field-row">
          <label for="install-mode">{i.mode}</label>
          <select id="install-mode" autocomplete="off">
            <option value="easy" selected>
              {i.easy}
            </option>
            <option value="custom">{i.custom}</option>
          </select>
        </div>
        <fieldset id="install-options" hidden>
          <legend>{i.options}</legend>
          <div class="field-row">
            <label for="install-use">{i.use}</label>
            <select id="install-use" autocomplete="off">
              {USES.map((u) => (
                <option value={u} selected={u === "html"}>
                  {i.uses[u]}
                </option>
              ))}
            </select>
          </div>
          <div class="field-row">
            <label for="install-sheet">{i.sheet}</label>
            <select id="install-sheet" autocomplete="off">
              {SHEETS.map((s) => (
                <option value={s} selected={s === "all"}>
                  {i.sheets[s]}
                </option>
              ))}
            </select>
          </div>
          <div class="field-row">
            <label>
              <input type="checkbox" id="install-js" autocomplete="off" /> {i.js}
            </label>
          </div>
        </fieldset>
      </form>
      <div class="snippet install-snippet">
        <div class="snippet-bar clio" data-html32="skip">
          <button type="button" class="copy" data-copy="install-code" data-done={t.copied}>
            {t.copy}
          </button>
        </div>
        <pre id="install-code">
          <code>{installCode({ use: "html", sheet: "all", js: false, name: links.name, version: links.version })}</code>
        </pre>
      </div>
      <p>{i.easyNote}</p>
      <p>{i.filesNote}</p>
    </>
  );
}

function About({ t, links }: { t: Text; links: Links }) {
  return (
    <>
      <p>{t.about.version(links.version)}</p>
      {t.about.body(links)}
    </>
  );
}

export function Site({ pkg, components, examples, script, page, lang }: SiteProps) {
  const t = TEXT[lang.id];
  if (!t) throw new Error(`site: no text for ${lang.id}`);
  const home = page === "index";
  const current = components.find((c) => c.id === page);
  if (!home && !current) throw new Error(`site: no page "${page}"`);
  const site = pkg.homepage;
  const root = lang.dir ? "../" : "";
  const file = home ? "" : fileOf(page);
  const url = `${site}${lang.dir}${file}`;
  const title = current ? t.pageTitle(current.name) : t.title;
  const description = current ? clip(t.pageDescription(current.name, t.prose?.[current.id]?.summary ?? current.summary)) : t.description;
  const repo = pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
  const links: Links = { repo, root, name: pkg.name, version: pkg.version };
  const nav = groups(components).map((g) => ({ ...g, ...t.groups[g.id as keyof Text["groups"]] }));
  const index = fileOf("index");
  const langs = built();
  const n: Counts = { components: components.length, rows: 0, measured: 0, inferred: 0, adapted: 0, "third-party": 0 };
  for (const c of components) for (const e of c.evidence) (n.rows++, n[e.status as EvidenceStatus]++);
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        "@id": `${site}#software`,
        name: "clio.css",
        description: t.description,
        url: site,
        codeRepository: repo,
        programmingLanguage: "CSS",
        license: "https://opensource.org/licenses/MIT",
        version: pkg.version,
        keywords: pkg.keywords.join(", "),
        runtimePlatform: "Web browsers",
        isAccessibleForFree: true,
        author: { "@type": "Person", "@id": "https://aaronlau.me/#aaron", name: "Aaron Lau", url: "https://aaronlau.me/" },
        hasPart: components.map((c) => ({ "@type": "WebPage", name: c.name, url: `${site}${lang.dir}${fileOf(c.id)}` })),
      },
      { "@type": "WebSite", "@id": `${site}#site`, name: "clio.css", url: site, inLanguage: langs.map((l) => l.tag) },
    ],
  };
  const pageld = current && {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: current.name,
    description: t.prose?.[current.id]?.summary ?? current.summary,
    url,
    inLanguage: lang.tag,
    isPartOf: { "@id": `${site}#site` },
    about: { "@id": `${site}#software` },
  };
  return (
    <html lang={lang.tag} data-era="system6" class="clio-scrollbars">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="author" content="Aaron Lau" />
        <link rel="canonical" href={url} />
        {langs.length > 1 && langs.map((l) => <link rel="alternate" hreflang={l.tag} href={`${site}${l.dir}${file}`} />)}
        {langs.length > 1 && <link rel="alternate" hreflang="x-default" href={`${site}${file}`} />}
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content="#ffffff" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="clio.css" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={`${site}og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={t.ogAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" type="image/svg+xml" href={`${root}favicon.svg`} />
        <link rel="alternate" type="text/plain" title="llms.txt" href={`${root}llms.txt`} />
        <link rel="alternate" type="application/json" title="Component index" href={`${root}components.json`} />
        <link rel="stylesheet" href={`${root}dist/clio.css`} id="clio-sheet" />
        {home && <link rel="stylesheet" href={`${root}era-morph.css`} />}
        <script dangerouslySetInnerHTML={{ __html: (home ? redirect(components.map((c) => c.id)) : "") + EARLY_ERA }} />
        <script src={`${root}dist/clio.js`} defer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageld ?? jsonld) }} />
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body>
        <a class="skip clio" href="#main" data-html32="skip">
          {t.skip}
        </a>
        <header class="bar" data-html32="skip">
          {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it) */}
          <ul class="menu-bar" role="menubar" aria-label="clio.css">
            <Menu
              title="clio.css"
              href={index}
              items={[
                { label: t.menu.about, href: `${index}#about`, open: home ? undefined : "about-box" },
                "separator",
                { label: t.menu.home, href: index, current: home },
                { label: t.menu.readMe, href: `${index}#start` },
                { label: t.menu.installer, href: `${index}#install` },
                { label: t.menu.evidence, href: `${index}#evidence-policy` },
                { label: t.menu.find, href: `${index}#components`, open: "find-box" },
                { label: t.menu.retro, href: `${root}retro/${lang.dir}index.html` },
                "separator",
                { label: "GitHub", href: repo },
                { label: "npm", href: `https://www.npmjs.com/package/${pkg.name}` },
              ]}
            />
            {nav.map((g) => (
              <Menu title={g.menu} href={`${index}#${g.id}`} items={g.components.map((c) => ({ label: c.name, href: fileOf(c.id), current: c.id === page }))} />
            ))}
            {langs.length > 1 && (
              <Menu side title={lang.label} href={`${root}${lang.dir}${file || index}`} items={langs.map((l) => ({ label: l.label, href: `${root}${l.dir}${file || index}`, current: l.id === lang.id, lang: l.tag }))} />
            )}
          </ul>
        </header>

        <div class="desk">
          <main id="main">
            {current ? (
              <>
                <Window id={current.id} title={current.name} first close home={t.menu.home}>
                  <ComponentDoc t={t} c={current} mod={examples[current.id]} />
                </Window>
                <Window id="info" title={t.info.title(current.name)}>
                  <ComponentInfo t={t} c={current} />
                </Window>
              </>
            ) : (
              <>
                <Window id="start" title={t.readMe.title} first>
                  <ReadMe t={t} n={n} links={links} examples={examples} />
                </Window>
                <Window id="install" title={t.installer.title}>
                  <Installer t={t} links={links} />
                </Window>
                <Window id="components" title={t.components}>
                  {nav.map((g) => (
                    <>
                      <h3 id={g.id}>{g.title}</h3>
                      <dl class="overview">
                        {g.components.map((c) => (
                          <>
                            <dt>
                              <a href={fileOf(c.id)}>{c.name}</a>
                            </dt>
                            <dd>{said(t, t.prose?.[c.id]?.summary, c.summary)}</dd>
                          </>
                        ))}
                      </dl>
                    </>
                  ))}
                </Window>
                <Window id="evidence-policy" title={t.policy.title}>
                  {t.policy.body(links)}
                </Window>
                <Window id="about" title={t.about.title}>
                  <About t={t} links={links} />
                </Window>
              </>
            )}
          </main>

          <nav class="window inactive contents" aria-labelledby="h-contents" data-html32="skip">
            <div class="title-bar">
              <h2 class="title" id="h-contents">
                {t.contents}
              </h2>
            </div>
            <div class="window-pane">
              <ul class="listbox">
                <li class={home ? "selected" : undefined}>
                  <a href={index} aria-current={home ? "page" : undefined}>
                    {t.menu.home}
                  </a>
                </li>
                {nav.map((g) => (
                  <>
                    <li class="group">{g.title}</li>
                    {g.components.map((c) => (
                      <li class={c.id === page ? "selected" : undefined}>
                        <a href={fileOf(c.id)} aria-current={c.id === page ? "page" : undefined}>
                          {c.name}
                        </a>
                      </li>
                    ))}
                  </>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        {!home && (
          <dialog id="about-box" class="modal-dialog site-dialog" aria-labelledby="h-about-box" data-html32="skip">
            <p class="heading" id="h-about-box">
              {t.about.title}
            </p>
            <About t={t} links={links} />
            <form method="dialog" class="dialog-buttons">
              <button type="submit" class="default">
                {t.about.ok}
              </button>
            </form>
          </dialog>
        )}
        <dialog
          id="find-box"
          class="modal-dialog site-dialog"
          aria-labelledby="h-find-box"
          data-html32="skip"
          data-index={`${root}components.json`}
          data-none={t.find.none}
          data-failed={t.find.failed}
          data-component={t.find.kinds.component}
          data-token={t.find.kinds.token}
          data-evidence={t.find.kinds.evidence}
        >
          <p class="heading" id="h-find-box">
            {t.find.title}
          </p>
          <div class="field-row">
            <label for="find-q">{t.find.label}</label>
            <input type="search" id="find-q" autocomplete="off" spellcheck={false} />
          </div>
          <p class="find-hint" aria-live="polite">
            {t.find.hint}
          </p>
          <ul class="listbox find-results" hidden />
          <form method="dialog" class="dialog-buttons">
            <button type="submit" class="default">
              {t.find.done}
            </button>
          </form>
        </dialog>

        <script dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
}
