# clio.html32

Converts a static site into HTML 3.2 and GIFs drawn with [clio.css](https://github.com/surfine/clio.css),
so Netscape 3/4 and Internet Explorer 3–5 on a real Classic Mac can read it. The output has no script
and no CSS. Window frames, title bars and menus are GIFs cut from clio.css; tables hold them together.

Each source page becomes two pages:

- `/<page>`: picture mode. Chinese, Japanese and Korean paragraphs are GIFs, so a Mac without those
  fonts can still read them. Links inside them are image maps.
- `/t/<page>`: text mode. The original text inside the same window, for Macs that have the fonts.

Pages over about 100 KB or 30 images are split into parts.

## Install

```bash
npm install clio.html32
npx playwright install chromium
```

It also needs `ffmpeg` and `ffprobe` on the PATH, and `iconv` for GB2312 and Big5 pages.

## Build

```bash
npx clio-html32 --src ./site --out ./dist-html32 --check-links
```

`--era` picks the look: `system6`, `system7` (default), `platinum`, `drawingboard` or `nextstep`.
`system6` also dithers content images to black and white.

Run `npx clio-html32 --help` for every option.

## Hosting

On a host that serves only files, such as SourceForge or GitHub Pages, build with `--static-only`.
Menus, window switching and the picture/text switch then use plain links:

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
- When the worker switches the era, content images keep the colours of the build era.
- `--preset classicmac` (picked automatically for that site) draws a hand-made home page and font
  guide for classicmac.top. Other sites get the generic conversion.

## Licence

MIT. See [LICENSE](LICENSE).
