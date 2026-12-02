// A small GIF87a encoder for pictures with at most 256 exact colours (clio.css renders its pixel
// fonts and chrome without anti-aliasing, so a title bar has a handful of colours).
// The colour table is only as large as the picture needs (2, 4, 8 … entries), which ffmpeg's
// encoder does not do: it always writes 256 entries (768 bytes) even for a two-colour title.
// Returns null when the picture has more than 256 colours.
export function encodeGif(rgb, w, h) {
  const index = new Map(), pal = [], pix = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const key = (rgb[i * 3] << 16) | (rgb[i * 3 + 1] << 8) | rgb[i * 3 + 2];
    let k = index.get(key);
    if (k === undefined) { if (pal.length === 256) return null; k = pal.length; index.set(key, k); pal.push(key); }
    pix[i] = k;
  }
  let bits = 1; while ((1 << bits) < pal.length) bits++;
  const size = 1 << bits, minCode = Math.max(2, bits);
  const out = [];
  const u16 = v => out.push(v & 255, v >> 8);
  out.push(...Buffer.from("GIF87a")); u16(w); u16(h);
  out.push(0x80 | (bits - 1), 0, 0);                          // global table of 2^bits entries
  for (let i = 0; i < size; i++) { const c = pal[i] ?? 0; out.push(c >> 16, (c >> 8) & 255, c & 255); }
  out.push(0x2c); u16(0); u16(0); u16(w); u16(h); out.push(0);  // image descriptor, no local table
  out.push(minCode);
  // LZW with variable code width, packed LSB first, in sub-blocks of up to 255 bytes.
  const clear = 1 << minCode, eoi = clear + 1, data = [];
  let width = minCode + 1, next = eoi + 1, acc = 0, nacc = 0;
  const emit = code => { acc |= code << nacc; nacc += width; while (nacc >= 8) { data.push(acc & 255); acc >>>= 8; nacc -= 8; } };
  let dict = new Map();
  emit(clear);
  let prefix = pix[0];
  for (let i = 1; i < pix.length; i++) {
    const c = pix[i], key = prefix * 4096 + c, hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << width) && width < 12) width++; }
    else { emit(clear); dict = new Map(); width = minCode + 1; next = eoi + 1; }
    prefix = c;
  }
  emit(prefix); emit(eoi);
  if (nacc > 0) data.push(acc & 255);
  for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); out.push(n, ...data.slice(i, i + n)); }
  out.push(0, 0x3b);
  return Buffer.from(out);
}
