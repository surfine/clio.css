// The docs page (docs/index.html) as Preact components. tooling/build-site.ts renders it to a
// string at build time (Vite SSR + preact-render-to-string), so it reads in full without
// JavaScript. Each component's live specimen is drawn by the shared components
// (packages/components/examples/<id>.tsx); the snippet under it shows components.json's html.
import type { ComponentChildren } from "preact";
import type { Component, PackageInfo } from "../../core/src/types.ts";
import { ERA, STATUS } from "./labels.ts";
import { groups } from "./nav.ts";
import css from "./site.css?raw";

/** One example module: the default export is the component's markup, `variants` its named variants. */
export type ExampleModule = { default: () => ComponentChildren; variants?: Record<string, () => ComponentChildren> };
/** `page` is a component id, or "index" for the home page. Every page is a file beside index.html. */
export type SiteProps = { pkg: PackageInfo; components: Component[]; examples: Record<string, ExampleModule>; script: string; page: string };

const TITLE = "clio.css — Classic Mac OS and NeXTSTEP in CSS: System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP 3.3";
const DESCRIPTION =
  "Classic Mac OS and NeXTSTEP in CSS: System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP 3.3 windows, menus and controls, measured from real pixels. MIT.";

/** The file a page is written to, which is also its link from any other page. */
export const fileOf = (page: string): string => `${page}.html`;

/** A component page's meta description: its summary, cut at a word so the attribute as written stays within 200 characters. */
function describe(c: Component): string {
  const written = (t: string): number => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").length;
  let text = `${c.name} in clio.css, for System 6, System 7, Drawing Board, Mac OS 9 Platinum and NeXTSTEP. ${c.summary}`;
  if (written(text) <= 200) return text;
  while (written(text) > 199) text = text.replace(/\s+\S*$/, "");
  return `${text.replace(/[,;:(]$/, "")}…`;
}

// Before the first paint: the era the reader chose (?era=, else the one kept from the last page), so
// a page does not flash System 6 first. NeXTSTEP ships in its own file: the stylesheet is swapped.
const EARLY_ERA =
  '(function(){var q=new URLSearchParams(location.search).get("era"),e=q;try{if(q)localStorage.setItem("clio-era",q);else e=localStorage.getItem("clio-era")}catch(_){}if(["system7","drawingboard","platinum","nextstep"].indexOf(e)<0)return;document.documentElement.setAttribute("data-era",e);if(e==="nextstep")document.getElementById("clio-sheet").setAttribute("href","dist/clio.nextstep.css")})();';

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

function Example({ id, html, live, reserve, bare }: { id: string; html: string; live: ComponentChildren; reserve: number | undefined; bare: boolean | undefined }) {
  return (
    <>
      <div class="example" data-html32="picture" data-html32-alt={`Example: ${id}`} style={reserve ? `min-height: ${reserve}px` : undefined}>
        {bare ? live : <div class="specimen clio">{live}</div>}
      </div>
      <div class="snippet">
        <div class="snippet-bar clio" data-html32="skip">
          <button type="button" class="copy" data-copy={`code-${id}`}>
            Copy HTML
          </button>
        </div>
        <pre id={`code-${id}`}>
          <code>{html}</code>
        </pre>
      </div>
    </>
  );
}

function EvidenceTable({ c }: { c: Component }) {
  return (
    <table class="evidence">
      <caption>Where each value comes from</caption>
      <thead>
        <tr>
          <th scope="col">Era</th>
          <th scope="col">Value</th>
          <th scope="col">Status</th>
          <th scope="col">Source</th>
        </tr>
      </thead>
      <tbody>
        {c.evidence.map((e) => (
          <tr>
            <td>{ERA[e.era]}</td>
            <td>{e.claim}</td>
            <td>
              <span class={`status status-${e.status}`}>{STATUS[e.status]}</span>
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

/** A component's page: the inside of its window. The window's title is the page's h1; variants are h2. */
function ComponentDoc({ c, mod }: { c: Component; mod: ExampleModule | undefined }) {
  if (!mod) throw new Error(`site: no example for ${c.id} (packages/components/examples/${c.id}.tsx)`);
  const aliases = c.aliases ? Object.entries(c.aliases) : [];
  return (
    <>
      <p>{c.summary}</p>
      <EraPopup />
      <Example id={c.id} html={c.html} live={mod.default()} reserve={c.reserveHeight} bare={c.bare} />
      {(c.variants || []).map((v, i) => {
        const render = mod.variants?.[v.name];
        if (!render) throw new Error(`site: ${c.id} has no variant "${v.name}" in its example`);
        return (
          <>
            <h2>{v.name}</h2>
            <p>{v.note}</p>
            <Example id={`${c.id}-${i}`} html={v.html} live={render()} reserve={0} bare={c.bare} />
          </>
        );
      })}
      <dl class="facts">
        <dt>Selectors</dt>
        <dd>
          <Codes items={c.selectors} />
        </dd>
        <dt>Tokens</dt>
        <dd>
          <Codes items={c.tokens} />
        </dd>
        <dt>Accessibility</dt>
        <dd>{c.accessibility}</dd>
      </dl>
      {c.aliases && (
        <p class="aliases">
          Also accepts:{" "}
          {aliases.map(([k, v], i) => (
            <>
              {i > 0 && "; "}
              {k} markup (<Codes items={v} sep=", " />)
            </>
          ))}
          .
        </p>
      )}
      <details class="evidence-details">
        <summary>Evidence ({c.evidence.length})</summary>
        <EvidenceTable c={c} />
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
function EraPopup() {
  return (
    <div class="field-row era clio" data-html32="skip">
      <label for="era">Era:</label>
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

type Item = { label: string; href: string; current?: boolean } | "separator";

/** One menu of the menu bar. Its title is a link too, so the bar still leads somewhere without clio.js. */
function Menu({ title, href, items }: { title: string; href: string; items: Item[] }) {
  return (
    <li role="none">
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
              <a role="menuitem" href={item.href} class={item.current ? "checked" : undefined} aria-current={item.current ? "page" : undefined}>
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
function Window({ id, title, first, close, children }: { id: string; title: string; first?: boolean; close?: boolean; children: ComponentChildren }) {
  const Title = first ? "h1" : "h2";
  return (
    <section id={id} class={first ? "window" : "window inactive"} aria-labelledby={`h-${id}`}>
      <div class="title-bar">
        {close && (
          <a class="close" href={fileOf("index")} data-html32="skip">
            <span class="visually-hidden">Home</span>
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

export function Site({ pkg, components, examples, script, page }: SiteProps) {
  const home = page === "index";
  const current = components.find((c) => c.id === page);
  if (!home && !current) throw new Error(`site: no page "${page}"`);
  const site = pkg.homepage;
  const url = home ? site : `${site}${fileOf(page)}`;
  const title = current ? `${current.name} — clio.css` : TITLE;
  const description = current ? describe(current) : DESCRIPTION;
  const repo = pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
  const nav = groups(components);
  const index = fileOf("index");
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        "@id": `${site}#software`,
        name: "clio.css",
        description: DESCRIPTION,
        url: site,
        codeRepository: repo,
        programmingLanguage: "CSS",
        license: "https://opensource.org/licenses/MIT",
        version: pkg.version,
        keywords: pkg.keywords.join(", "),
        runtimePlatform: "Web browsers",
        isAccessibleForFree: true,
        hasPart: components.map((c) => ({ "@type": "WebPage", name: c.name, url: `${site}${fileOf(c.id)}` })),
      },
      { "@type": "WebSite", "@id": `${site}#site`, name: "clio.css", url: site, inLanguage: "en" },
    ],
  };
  const pageld = current && {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: current.name,
    description: current.summary,
    url,
    inLanguage: "en",
    isPartOf: { "@id": `${site}#site` },
    about: { "@id": `${site}#software` },
  };
  return (
    <html lang="en" data-era="system6" class="clio-scrollbars">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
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
        <meta property="og:image:alt" content="A System 6 window and a Mac OS 9 Platinum window drawn with clio.css" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="alternate" type="text/plain" title="llms.txt" href="llms.txt" />
        <link rel="alternate" type="application/json" title="Component index" href="components.json" />
        <link rel="stylesheet" href="dist/clio.css" id="clio-sheet" />
        <script dangerouslySetInnerHTML={{ __html: (home ? redirect(components.map((c) => c.id)) : "") + EARLY_ERA }} />
        <script src="dist/clio.js" defer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageld ?? jsonld) }} />
        <style dangerouslySetInnerHTML={{ __html: css }} />
      </head>
      <body>
        <a class="skip clio" href="#main" data-html32="skip">
          Skip to the page
        </a>
        <header class="bar" data-html32="skip">
          {/* biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA role is part of clio.css's markup contract (clio.js and the stylesheet select on it) */}
          <ul class="menu-bar" role="menubar" aria-label="clio.css">
            <Menu
              title="clio.css"
              href={index}
              items={[
                { label: "Home", href: index, current: home },
                { label: "Get started", href: `${index}#start` },
                { label: "Evidence policy", href: `${index}#evidence-policy` },
                { label: "For AI agents", href: `${index}#for-agents` },
                { label: "For 1990s browsers", href: "retro/index.html" },
                "separator",
                { label: "GitHub", href: repo },
                { label: "npm", href: `https://www.npmjs.com/package/${pkg.name}` },
              ]}
            />
            {nav.map((g) => (
              <Menu title={g.menu} href={`${index}#${g.id}`} items={g.components.map((c) => ({ label: c.name, href: fileOf(c.id), current: c.id === page }))} />
            ))}
          </ul>
        </header>

        <div class="desk">
          <main id="main">
            {current ? (
              <Window id={current.id} title={current.name} first close>
                <ComponentDoc c={current} mod={examples[current.id]} />
              </Window>
            ) : (
              <>
                <Window id="start" title="clio.css" first>
                  <p class="lede">
                    A CSS library for Classic Mac OS and NeXTSTEP interfaces: <strong>System 6</strong>, <strong>System 7</strong>, Mac OS 8.5’s withdrawn{" "}
                    <strong>Drawing Board</strong> theme, <strong>Mac OS 8/9 Platinum</strong> and <strong>NeXTSTEP 3.3</strong> (its own file). Windows, menus, buttons, check
                    boxes, pop-up menus, scroll bars and dialogs, drawn with CSS and small SVGs. Every value is traced to measured pixels or marked as inferred. No JavaScript, no
                    screenshots or Apple fonts. MIT.
                  </p>
                  <EraPopup />
                  <h2>Get started</h2>
                  <div class="install">
                    <pre>
                      <code>npm install {pkg.name}</code>
                    </pre>
                    <pre>
                      <code>{`<link rel="stylesheet" href="https://unpkg.com/${pkg.name}@${pkg.version}/dist/clio.css">`}</code>
                    </pre>
                    <p>Optional behaviour (held controls, Return and Esc in dialogs, scroll bars with the era's fixed scroll box):</p>
                    <pre>
                      <code>{`<script src="https://unpkg.com/${pkg.name}@${pkg.version}/dist/clio.js" defer></script>`}</code>
                    </pre>
                  </div>
                  <p>
                    <code>clio.css</code> draws System 6 by default. Put <code>data-era="system7"</code>, <code>data-era="drawingboard"</code> or <code>data-era="platinum"</code>{" "}
                    on <code>{"<html>"}</code>, or on any element, to switch everything inside it to that era. <code>clio.system6.css</code>, <code>clio.system7.css</code>,{" "}
                    <code>clio.drawingboard.css</code> and <code>clio.platinum.css</code> are single-era builds. Every rule uses <code>:where()</code> or a single class, so your
                    own CSS always wins, and every value is a <code>--clio-*</code> custom property.
                  </p>
                  <p>
                    Coming from system.css? Its markup works unchanged: <code>.window</code>, <code>.title-bar</code> with <code>button.close</code> and{" "}
                    <code>button.resize</code>, <code>.details-bar</code>, <code>.window-pane</code>, <code>.btn</code>, <code>.btn-default</code>,{" "}
                    <code>.standard-dialog</code>, <code>.modal-dialog</code>, <code>.alert-box</code>, <code>.field-row</code> and <code>role="menu-bar"</code> menus.
                  </p>
                </Window>

                <Window id="components" title="Components">
                  {nav.map((g) => (
                    <>
                      <h3 id={g.id}>{g.title}</h3>
                      <dl class="overview">
                        {g.components.map((c) => (
                          <>
                            <dt>
                              <a href={fileOf(c.id)}>{c.name}</a>
                            </dt>
                            <dd>{c.summary}</dd>
                          </>
                        ))}
                      </dl>
                    </>
                  ))}
                </Window>

                <Window id="evidence-policy" title="Evidence policy">
                  <p>
                    The values come from <a href="https://github.com/surfine/AI-System-6">AI System 6</a>, a writing desktop that recreates these eras and measures them against
                    real screens: System 6.0.8, System 7.5.3 and Mac OS 8.5 (with the 8.5b6 Drawing Board theme) in the Infinite Mac emulator, and Mac OS 9.0 in Infinite Mac and
                    from GUIdebook captures. Each value carries one of four labels:
                  </p>
                  <ul>
                    <li>
                      <span class="status status-measured">Measured</span> read from real pixels of the era.
                    </li>
                    <li>
                      <span class="status status-inferred">Inferred</span> reasoned from documentation or behaviour, not yet measured.
                    </li>
                    <li>
                      <span class="status status-adapted">Adapted</span> a deliberate change for the web: touch sizes, keyboard focus, contrast.
                    </li>
                    <li>
                      <span class="status status-third-party">Third-party</span> art or a font from a named, licensed project.
                    </li>
                  </ul>
                  <p>
                    clio.css ships no screenshots, icons, logos or Apple fonts; screenshots stay evidence only. Small control parts for System 7, Mac OS 9 and Drawing Board
                    (boxes, arrows, check boxes, tab ends) are redrawn pixel for pixel by a script, from measured pixels or the theme’s own resources, and labelled in the
                    evidence; large textures are not reproduced. The fonts are ChicagoFLF (public domain) and Asap (SIL Open Font License). The full table is in{" "}
                    <a href={`${repo}/blob/main/EVIDENCE.md`}>EVIDENCE.md</a>.
                  </p>
                </Window>

                <Window id="for-agents" title="For AI agents">
                  <p>
                    Machine-readable entry points: <a href="llms.txt">llms.txt</a> (summary and links), <a href="llms-full.txt">llms-full.txt</a> (every component's markup and the
                    full stylesheet) and <a href="components.json">components.json</a> (selectors, tokens, markup and evidence per component).
                  </p>
                </Window>
              </>
            )}
            <footer class="legal clio">
              <p>
                clio.css {pkg.version} · MIT · Not affiliated with or endorsed by Apple Inc. Macintosh, Mac OS and Chicago are trademarks of Apple Inc., named here only to
                describe the eras recreated.
              </p>
            </footer>
          </main>

          <nav class="window inactive contents" aria-labelledby="h-contents" data-html32="skip">
            <div class="title-bar">
              <h2 class="title" id="h-contents">
                Contents
              </h2>
            </div>
            <div class="window-pane">
              <ul class="listbox">
                <li class={home ? "selected" : undefined}>
                  <a href={index} aria-current={home ? "page" : undefined}>
                    Home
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

        <script dangerouslySetInnerHTML={{ __html: script }} />
      </body>
    </html>
  );
}
