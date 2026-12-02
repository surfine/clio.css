# clio.html32

Converts a static site into HTML 3.2 and GIFs drawn with [clio.css](https://github.com/surfine/clio.css),
so Netscape 3/4 and Internet Explorer 3–5 on a real Classic Mac can read it. The output has no script
and no CSS. Window frames, title bars and menus are GIFs cut from clio.css; tables hold them together.

Each source page becomes two pages:

- `/<page>`: picture mode. Chinese, Japanese and Korean paragraphs are GIFs, so a Mac without those
  fonts can still read them. Links inside them are image maps.
- `/t/<page>`: text mode. The original text inside the same window, for Macs that have the fonts.

A site with no Chinese, Japanese or Korean page gets picture mode only; its text stays text.
Pages over about 100 KB or 30 images are split into parts. Source pages may be UTF-8, GB2312 or Big5.

## Install

```bash
npm install clio.html32
npx playwright install chromium
```

Node 20 or later and Playwright's Chromium are all it needs. Versions before 0.2.0 also needed
`ffmpeg`, `ffprobe` and `iconv`.

## Build

```bash
npx clio-html32 --src ./site --out ./dist-html32 --check-links
```

`--era` picks the look: `system6`, `system7` (default), `platinum`, `drawingboard` or `nextstep`.
`system6` also dithers content images to black and white.

Run `npx clio-html32 --help` for every option.

## Preparing the source

The converter keeps text, links, lists, tables and images, and drops style sheets and scripts. Two
attributes in the source say what to do with the rest:

- `data-html32="skip"`: leave this element out. Use it on a navigation bar, a search box or a button
  that only a script answers.
- `data-html32="picture"`: draw this element as a GIF from the real page, with its style sheets and
  scripts running. Use it on a styled component or a chart. `data-html32-alt` gives the picture its
  alternative text.

A settings file, `html32.json` in the source directory or the file named by `--config`, sets the menus:

```json
{
  "title": "My site",
  "menus": [
    { "label": "Guides", "items": [
      { "label": "Install", "href": "install.html" },
      { "sep": true },
      { "label": "Source", "href": "https://example.com/source" }
    ] }
  ],
  "skip": ["drafts.html"],
  "pictureQuery": "?theme=plain"
}
```

- `title`: the site's name. Default: the home page's title.
- `menus`: the menu bar. Default: one menu, Pages, that lists up to 24 pages.
- `skip`: source pages to leave out.
- `pictureQuery`: added to a page's address when its `data-html32="picture"` elements are drawn;
  `{era}` in it becomes the `--era` value.

## Hosting

On a host that serves only files, such as SourceForge or GitHub Pages, build with `--static-only`.
The picture/text switch then uses plain links, and each menu title opens a page that shows the menu
down (`m/<menu>.html`):

```bash
npx clio-html32 --src . --out ./retro --base /retro/ --static-only --check-links
```

On Cloudflare Workers, deploy the output as static assets with `clio.html32/worker` as the worker.
It adds what a file host cannot:

- Picks the era from the browser (Netscape 2 and 68K: System 6; Netscape 3: System 7; IE 4–5 and
  Netscape 4: Platinum; OmniWeb: NeXTSTEP). `?era=` switches it and a cookie keeps the choice.
- Opens menus with `?menu=`.
- Sends text mode to browsers that ask for Chinese.
- Wraps pages in a frameset for Netscape 3, which has no zero page margin.
- Gives System 6 the black-and-white copy of each content image and the other eras the colour copy.
  The build writes both.

The worker reads `art/eras.json`, which only a build without `--static-only` writes.

```jsonc
// wrangler.jsonc
{
  "name": "my-legacy-site",
  "main": "node_modules/clio.html32/worker/pages-worker.js",
  "compatibility_date": "2026-12-01",
  "assets": { "directory": "dist-html32", "binding": "ASSETS", "html_handling": "none", "run_worker_first": true }
}
```

## Limits

- Pages are laid out at 680 pixels for an 800×600 screen.
- With `--static-only` the site has one era: the one it was built with.
- Pictures drawn from `data-html32="picture"` elements keep the build era when the worker switches.
- `--preset classicmac` (picked automatically for that site) draws a hand-made home page and font
  guide for classicmac.top. Other sites get the generic conversion.

## Licence

MIT. See [LICENSE](LICENSE).
