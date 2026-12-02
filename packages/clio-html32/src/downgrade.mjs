// Clean-room HTML5 -> HTML 3.2 downgrade helpers for arbitrary modern static pages.
// Runs before Playwright layout and nativeHTML emission.

export function downgradeHTML5(html) {
  let out = html;

  // 1. Extract simple JS redirects into <meta http-equiv="refresh"> before stripping <script>.
  const jsRedir = out.match(/<script\b[^>]*>[\s\S]*?(?:window|document)\.location(?:\.href)?\s*=\s*['"](https?:\/\/[^'"]+)['"][\s\S]*?<\/script>/i)
    || out.match(/<script\b[^>]*>[\s\S]*?window\.location\.replace\(\s*['"](https?:\/\/[^'"]+)['"]\s*\)[\s\S]*?<\/script>/i);
  if (jsRedir) {
    const meta = `<meta http-equiv="refresh" content="0;url=${jsRedir[1].replace(/"/g, "&quot;")}">`;
    out = /<head\b[^>]*>/i.test(out)
      ? out.replace(/<head\b[^>]*>/i, m => `${m}${meta}`)
      : meta + out;
  }

  // 2. Unwrap <noscript> before stripping <script> so lazy-loaded fallback <img> tags survive.
  out = out.replace(/<\/?noscript\b[^>]*>/gi, "");

  // 3. Strip scripts, stylesheets, and unsupported modern media/interactive tags (including <applet> which crashes MRJ).
  out = out
    .replace(/<(script|style|svg|canvas|video|audio|template|slot|dialog|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|svg|canvas|video|audio|template|slot|dialog|applet|source|link)\b[^>]*\/?>/gi, "")
    .replace(/<\/?(picture)\b[^>]*>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+(?:integrity|crossorigin|loading|decoding|srcset|sizes)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // 4. Downgrade HTML5 semantic block/inline tags to HTML 3.2-safe equivalents.
  out = out
    .replace(/<(\/?)(?:nav|section|article|aside|header|footer|main|figure|figcaption)\b([^>]*)>/gi, "<$1div$2>")
    .replace(/<(\/?)(?:mark|time|output)\b([^>]*)>/gi, "<$1span$2>");

  return out;
}

// Convert basic inline CSS attributes (color, text-align) to HTML 3.2 attributes/tags.
export function inlineStyleToHTML32(html) {
  return html.replace(/<([a-z0-9]+)\b([^>]*?)\sstyle="([^"]*)"([^>]*)>/gi, (m, tag, before, style, after) => {
    const color = style.match(/(?:^|;)\s*color\s*:\s*(#[0-9a-f]{3,6})\b/i)?.[1];
    const align = style.match(/(?:^|;)\s*text-align\s*:\s*(left|center|right)\b/i)?.[1];
    let attrs = before + after;
    if (align && !/\balign=/i.test(attrs) && /^(div|p|h[1-6]|td|th|table)$/i.test(tag)) {
      attrs += ` align="${align.toLowerCase()}"`;
    }
    const open = `<${tag}${attrs}>`;
    return color && !/^(img|br|hr|table|tr)$/i.test(tag) ? `${open}<font color="${color}">` : open;
  });
}
