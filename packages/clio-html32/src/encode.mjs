// Text encoders for the pages' own charsets, in place of iconv. Node decodes GBK and Big5 but
// encodes only UTF-8, so each table is the decoder run backwards over every two-byte code.
// A character the charset does not have is written as a numeric reference (&#N;).

const tables = {};
function table(enc) {
  if (tables[enc]) return tables[enc];
  const dec = new TextDecoder(enc === "big5" ? "big5" : "gbk"), map = new Map(), pair = new Uint8Array(2);
  // Big5 proper starts at lead byte 0xA1; the leads below it are Hong Kong's extension, which an
  // old Mac's Chinese Language Kit does not have. GBK uses every lead from 0x81.
  for (let lead = enc === "big5" ? 0xa1 : 0x81; lead <= 0xfe; lead++) {
    for (let trail = 0x40; trail <= 0xfe; trail++) {
      if (trail === 0x7f || (enc === "big5" && trail > 0x7e && trail < 0xa1)) continue;
      pair[0] = lead; pair[1] = trail;
      const ch = dec.decode(pair);
      if (ch.length === 1 && ch !== "�" && ch.charCodeAt(0) > 127 && !map.has(ch)) map.set(ch, (lead << 8) | trail);
    }
  }
  return (tables[enc] = map);
}

/** `enc` is "us-ascii", "gb2312" (written as GBK, which contains it) or "big5". */
export function encodeText(s, enc) {
  if (enc === "us-ascii") return Buffer.from(s.replace(/[^\x00-\x7f]/gu, c => `&#${c.codePointAt(0)};`), "latin1");
  const map = table(enc), out = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 128) { out.push(cp); continue; }
    const code = map.get(ch);
    if (code === undefined) out.push(...Buffer.from(`&#${cp};`, "latin1"));
    else out.push(code >> 8, code & 255);
  }
  return Buffer.from(out);
}
