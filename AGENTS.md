# AGENTS.md — clio.css

For AI coding agents using or changing this repository.

## Using clio.css in a project

- Link `dist/clio.css` (System 6 default) and set `data-era="platinum"` on `<html>` or
  any element for Mac OS 9 Platinum. Copy markup from `dist/components.json`
  (`components[].html`); it is the same markup the docs render.
- Override styles through `--clio-*` custom properties rather than restating rules.
  To restyle with classes, `@import "clio.css" layer(clio);`: unlayered, a plain class loses
  to many `[data-era]` rules. New rules still aim for zero or one-class specificity.
- Push buttons have no hover effect, because the era had none; the state model is
  pressed-on-pointer-down only.

## Changing this repository

- Sources are the fragments in `packages/core/src/` and each component's
  `<name>.data.ts`. `dist/`, `docs/`, `components.json`, `llms.txt`, `llms-full.txt`,
  `EVIDENCE.md`, `dist/contract.js` and `dist/tokens/` are generated from them, so edit
  the sources; hand edits are lost on the next build.
- `packages/core/src/order.ts` sets cascade order by segment (`/* clio:segment */`). Add a
  rule to the segment it belongs beside; a rule that must sit between two other
  fragments' rules is a new segment and a new `order.ts` entry.
- Tooling and tests are TypeScript run directly by Node 24's type stripping, so avoid
  syntax Node cannot strip (`enum`, parameter properties) and import the `.ts` file.
- clio.js modules do nothing at load: each exports `install()`, and `runtime/clio.ts`
  calls them in a fixed order because listener order is observable.
- clio.css-preact and clio.css-react come from one JSX source in
  `packages/components/src/` that imports only `clio-jsx`. `test/components.test.ts`
  requires the same DOM as `components.json`, so a markup change goes into the data
  module and the component together.
- A change to the docs site's look is proved with `node tooling/site-shots.ts capture
  <dir>` before and after, then `compare` (Chromium and WebKit pixel-identical; Firefox
  repeats about 1,500 px of noise).
- After a change, `npm test` must pass. For chrome, also run `npm run fidelity` (needs
  the private references) or at least `npm run fidelity:public`, and don't let a
  specimen's share fall.
- Every new or changed value gets an evidence row in its `<name>.data.ts` with an honest
  status: `measured` only when read from real pixels of the era (name the capture),
  `inferred` when reasoned, `adapted` for web-only changes, `third-party` for licensed art
  or fonts. Readers rely on these rows to trust the values.
- No Apple fonts, logos or icon files, and no screenshots or crops of them, for licensing
  reasons. Control art may be a pixel-level reconstruction redrawn from measured pixels
  by a script in `tooling/` (see `tooling/s6-art.py`), with the source capture named in
  its evidence row. Large textures and illustrations are not reproduced: use the
  dominant measured colour and label it `adapted`. Third-party art needs an entry in
  `THIRD-PARTY.md`.
- Scope (2026-11-27): System 6, System 7, Drawing Board (Mac OS 8.5b6), Platinum (Mac OS 9)
  and NeXTSTEP 3.3 (shipped only as `dist/clio.nextstep.css`). No new era starts; the five
  take fixes and missing parts. Mac OS X eras belong to clio.wasm. Dewfall, AI System 6's
  own glass skin, is out of scope; AI System 6's own chrome (Control Strip, …) is in.
- Only 2.x is maintained, and fixes land on `main`.
- This repository is public. Commit code, generated output, evidence and docs written
  for readers; plans, handoffs, roadmaps, audits and notes about other projects stay
  local (`.gitignore` lists the paths).
- An era that changes `--clio-paper` re-declares every token built from it, because a
  token that reads another token is resolved where it is declared.
- The Clio fonts are generated from `fonts-src/*.txt` by `npm run build:font`; edit the
  source, not the WOFF2.

## Disclosure

A commit an AI agent writes or helps with ends with an `Assisted-by: <model> via <tool>`
trailer (for example `Assisted-by: Claude Opus 5.5 via Claude Code`), following Fedora's
AI-assisted contribution policy; the same line ends pull requests and issues an agent
prepares for other projects. That trailer is the whole disclosure: README, release notes
and PR descriptions don't present AI use as a reason to trust or distrust the work,
because the evidence rows and `npm run fidelity:public` are what readers check.

## Releasing (maintainer only)

`npm run verify` is the local release gate; it writes its summary to
`.verify/summary.md`, which goes into that version's CHANGELOG entry. Publishing is the
maintainer's step: agents don't set `CLIO_OWNER_RELEASE` or run `npm publish`,
`npm version`, `git tag` or a release `git push`.
