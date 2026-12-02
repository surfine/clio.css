// HTML 3.2 window frames, menu bars and page layout, shared by the build and the edge worker.
// Every era is described by measurements taken from clio.css (see build.mjs, measureFrame):
//   frame = { border, borderColor: {a, i}, bandL: {a: [colours], i}, bandR, shadow: {a, i}, paper }
//   head / foot = GIFs cut from the window above and below its pane
// No rowspan and no height="100%": Netscape 3/4 and IE 5 ignore both on table cells.

export const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function imgMap(b, { alt = "", name = "m", href = h => h } = {}) {
  const im = `<img src="${b.url}" width=${b.w} height=${b.h} alt="${esc(alt)}" border=0`;
  if (!b.areas?.length) return im + ">";
  const areas = b.areas.map(a => `<area shape=rect coords="${a.x},${a.y},${a.x + a.w},${a.y + a.h}" href="${esc(href(a.href))}" alt="${esc(a.alt)}" target="_top">`).join("");
  return `<map name="${name}">${areas}</map>${im} usemap="#${name}">`;
}

const runs = cols => cols.reduce((out, c) => {
  if (out.length && out[out.length - 1].c === c) out[out.length - 1].n++;
  else out.push({ c, n: 1 });
  return out;
}, []);

// The body keeps the same width in every era (content GIFs are cut once): frame bands take the
// place of side padding, 8px above and below.
function pane(cw, inner, body, sp) {
  const pad = Math.max(0, Math.floor((cw - inner) / 2)), w = cw - 2 * pad;
  const side = pad ? `<td width=${pad}>${sp(pad, 1)}</td>` : "", gap = `<tr><td colspan=${pad ? 3 : 1}>${sp(1, 8)}</td></tr>`;
  return `<table border=0 cellspacing=0 cellpadding=0 width=${cw}>${gap}` +
    `<tr>${side}<td width=${w} valign=top><!--B-->${body}<!--/B--></td>${side}</tr>${gap}</table>`;
}

// One window. The markers let the worker rebuild the frame for another era around the same body.
export function windowFrame(fr, { key, width, active, head, foot, body, titleHref = "", alt = "", sp }) {
  const s = active ? "a" : "i", b = fr.border, bc = fr.borderColor[s], sh = fr.shadow[s];
  const L = runs(fr.bandL[s]), R = runs(fr.bandR[s]);
  const lw = fr.bandL[s].length, rw = fr.bandR[s].length;
  const IW = width - 2 * b, CW = IW - lw - rw, span = L.length + 1 + R.length, cols = span + (b ? 2 : 0);
  const B = b ? `<td bgcolor="${bc}" width=${b}>${sp(b, 1)}</td>` : "";
  const S = sh ? `<td bgcolor="${sh}" width=1>${sp(1, 1)}</td>` : "";
  const band = rs => rs.map(r => `<td bgcolor="${r.c}" width=${r.n}>${sp(r.n, 1)}</td>`).join("");
  const line = last => b ? `<tr><td bgcolor="${bc}" colspan=${cols}>${sp(width, b)}</td>${sh ? (last ? S : `<td width=1>${sp(1, 1)}</td>`) : ""}</tr>` : "";
  const headImg = imgMap(head, { alt });
  const strip = (img, first) => `<tr>${B}<td colspan=${span} width=${IW}>${img}</td>${B}${sh ? (first && !b ? `<td width=1>${sp(1, 1)}</td>` : S) : ""}</tr>`;
  const shadowRow = sh
    ? `<tr><td colspan=${cols + 1}><table border=0 cellspacing=0 cellpadding=0><tr><td width=1>${sp(1, 1)}</td><td bgcolor="${sh}">${sp(width, 1)}</td></tr></table></td></tr>`
    : "";
  return `<!--W k=${key}${titleHref ? ` h=${titleHref}` : ""} a=${active ? 1 : 0} w=${width}-->` +
    `<table border=0 cellspacing=0 cellpadding=0 width=${width + (sh ? 1 : 0)}>` +
    line(false) +
    strip(titleHref ? `<a href="${esc(titleHref)}" target="_top">${headImg}</a>` : headImg, true) +
    `<tr>${B}${band(L)}<td width=${CW} bgcolor="${fr.paper}">${pane(CW, width - 18, body, sp)}</td>${band(R)}${B}${S}</tr>` +
    (foot ? strip(imgMap(foot), false) : "") +
    line(true) + shadowRow + `</table><!--/W-->`;
}

// Menu bar, closed or with one menu open. layout "bar": a strip across the top (Mac OS);
// "column": NeXTSTEP's main menu, a panel at the top left with submenus to its right.
export function menuHTML(m, { layout, bar, drop = null, href = h => h, sp, fallback = false }) {
  const barImg = imgMap(bar, { alt: "Menu", name: "mb", href });
  const dropImg = drop ? imgMap(drop, { alt: "", name: "md", href }) : "";
  if (layout === "column") {
    if (!drop) return barImg;
    if (fallback) return `<table border=0 cellspacing=0 cellpadding=0><tr><td valign=top>${barImg}</td><td>${sp(Math.max(1, drop.offsetX - bar.w), 1)}</td><td valign=top>${dropImg}</td></tr></table>`;
    return `${barImg}<div style="position:absolute;left:${drop.offsetX}px;top:${drop.offsetY}px;z-index:99">${dropImg}</div>`;
  }
  const strip = `<table border=0 cellspacing=0 cellpadding=0 width="100%"><tr><td bgcolor="${m.barFill}">${barImg}</td></tr><tr><td bgcolor="${m.barLine}">${sp(1, 1)}</td></tr></table>`;
  if (!drop) return strip;
  if (fallback) return strip + `<table border=0 cellspacing=0 cellpadding=0><tr>${drop.offsetX > 0 ? `<td>${sp(drop.offsetX, 1)}</td>` : ""}<td valign=top>${dropImg}</td></tr></table>`;
  return strip + `<div style="position:absolute;left:${drop.offsetX}px;top:${drop.offsetY}px;z-index:99">${dropImg}</div>`;
}

// Everything between <body> and </body>.
export function pageBody(layout, menu, inner, sp) {
  return layout === "column"
    ? `<!--L--><table border=0 cellspacing=0 cellpadding=0><tr><td valign=top><!--M-->${menu}<!--/M--></td><td valign=top><br><!--P-->${inner}<!--/P--></td></tr></table><!--/L-->`
    : `<!--L--><!--M-->${menu}<!--/M-->\n<br><!--P-->${inner}<!--/P--><!--/L-->`;
}
