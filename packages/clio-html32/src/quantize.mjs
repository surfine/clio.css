// Colour reduction for GIFs, in place of ffmpeg's palettegen and paletteuse.
//   reduce(rgb, w, h, colours)            median cut, no dither (text and chrome that happen to pass 256 colours)
//   reduce(rgb, w, h, colours, "bayer")   median cut with a 4x4 ordered dither (photographs on 16- and 256-colour screens)
//   oneBit(rgb, w, h)                     black and white, Floyd-Steinberg (System 6)
// Each returns an RGB buffer of the same size holding only palette colours, ready for encodeGif.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function medianCut(rgb, n, colours) {
  // one entry per distinct colour, weighted by how many pixels have it
  const count = new Map();
  for (let i = 0; i < n; i++) { const k = (rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2]; count.set(k, (count.get(k) || 0) + 1); }
  if (count.size <= colours) return null;   // the picture already fits: keep its colours exactly
  let boxes = [[...count.entries()]];
  const range = box => {
    const lo = [255, 255, 255], hi = [0, 0, 0];
    for (const [k] of box) for (let c = 0; c < 3; c++) { const v = (k >> (16 - 8 * c)) & 255; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], ch = d[1] >= d[0] && d[1] >= d[2] ? 1 : d[0] >= d[2] ? 0 : 2;
    return { ch, size: d[ch] };
  };
  while (boxes.length < colours) {
    let best = -1, bestScore = 0, bestCh = 0;
    boxes.forEach((box, i) => {
      if (box.length < 2) return;
      const r = range(box), weight = box.reduce((a, e) => a + e[1], 0), score = r.size * Math.sqrt(weight);
      if (score > bestScore) { best = i; bestScore = score; bestCh = r.ch; }
    });
    if (best < 0) break;
    const box = boxes[best], sh = 16 - 8 * bestCh;
    box.sort((a, b) => ((a[0] >> sh) & 255) - ((b[0] >> sh) & 255));
    const total = box.reduce((a, e) => a + e[1], 0);
    let acc = 0, cut = 0;
    while (cut < box.length - 1 && acc + box[cut][1] <= total / 2) acc += box[cut++][1];
    cut = Math.max(1, cut);
    boxes.splice(best, 1, box.slice(0, cut), box.slice(cut));
  }
  return boxes.map(box => {
    let r = 0, g = 0, b = 0, t = 0, top = box[0];
    for (const e of box) { const [k, c] = e; r += ((k >> 16) & 255) * c; g += ((k >> 8) & 255) * c; b += (k & 255) * c; t += c; if (c > top[1]) top = e; }
    // a flat area (a white page, a black bezel) keeps its exact colour, so it is not dithered
    if (top[1] * 2 >= t) return [(top[0] >> 16) & 255, (top[0] >> 8) & 255, top[0] & 255];
    return [Math.round(r / t), Math.round(g / t), Math.round(b / t)];
  });
}

export function reduce(rgb, w, h, colours = 256, dither = "") {
  const n = w * h, pal = medianCut(rgb, n, colours);
  if (!pal) return Buffer.from(rgb);
  const out = Buffer.alloc(n * 3), near = new Map();
  const nearest = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    let k = near.get(key);
    if (k === undefined) {
      let d = Infinity;
      for (let i = 0; i < pal.length; i++) { const p = pal[i], e = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2; if (e < d) { d = e; k = i; } }
      near.set(key, k);
    }
    return pal[k];
  };
  // the dither's reach is about one palette step
  const spread = dither === "bayer" ? Math.min(48, 256 / Math.cbrt(pal.length)) : 0;
  const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
  const exact = new Set(pal.map(p => (p[0] << 16) | (p[1] << 8) | p[2]));
  for (let i = 0; i < n; i++) {
    const t = spread && !exact.has((rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2]) ? ((BAYER[(Math.floor(i / w) & 3) * 4 + (i % w & 3)] + 0.5) / 16 - 0.5) * spread : 0;
    const p = nearest(clamp(Math.round(rgb[i * 3] + t)), clamp(Math.round(rgb[i * 3 + 1] + t)), clamp(Math.round(rgb[i * 3 + 2] + t)));
    out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2];
  }
  return out;
}

export function oneBit(rgb, w, h) {
  const n = w * h, lum = new Float32Array(n), out = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) lum[i] = 0.299 * rgb[i * 3] + 0.587 * rgb[i * 3 + 1] + 0.114 * rgb[i * 3 + 2];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, v = lum[i] < 128 ? 0 : 255, e = lum[i] - v;
    out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = v;
    if (x + 1 < w) lum[i + 1] += e * 7 / 16;
    if (y + 1 < h) { if (x > 0) lum[i + w - 1] += e * 3 / 16; lum[i + w] += e * 5 / 16; if (x + 1 < w) lum[i + w + 1] += e / 16; }
  }
  return out;
}
