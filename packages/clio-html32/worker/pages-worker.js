// Edge routing for the static legacy site built by clio.html32.
//   /<page>     picture mode     /t/<page>   text mode
//   /f/<page>   Netscape 3 frameset whose frame loads /n/<page> (served here from /<page>)
// ?cjk=img|text records picture/text preference; ?menu=<key> opens a menu;
// ?win=main|nav|tips|news switches the active window on index.html;
// ?era=system6|system7|platinum|drawingboard|nextstep switches the look (from the User-Agent if unset).
// Pages carry markers (see src/chrome.mjs); for each request the worker rebuilds the menu bar and
// every window frame from art/eras.json around the same page body, and points content pictures at
// the copies made for that era (1-bit for System 6, colour for the others).
import { windowFrame, menuHTML, pageBody } from "../src/chrome.mjs";

const ERAS = ["system6", "system7", "platinum", "drawingboard", "nextstep"];
const YEAR = "path=/; expires=Fri, 31-Dec-2037 23:59:59 GMT";
let erasCache = null;
async function getEras(env, u) {
  if (erasCache) return erasCache;
  const r = await env.ASSETS.fetch(new Request(new URL("/art/eras.json", u)));
  if (r.ok) erasCache = await r.json();
  return erasCache;
}
function detectEraFromUA(ua) {
  if (/NeXT|OmniWeb|OPENSTEP/i.test(ua)) return "nextstep";
  if (/MacWeb|Mozilla\/[12]\.|68K/i.test(ua)) return "system6";
  if (/(MSIE [45]\.|Mozilla\/4\.|Classilla|iCab)/i.test(ua) && /Mac|PPC/i.test(ua)) return "platinum";
  return "system7";
}
// Pages are GB2312/Big5 bytes; latin1 keeps every byte as one char so markup can be edited safely.
function toLatin1(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return s;
}
function fromLatin1(s) {
  const res = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) res[i] = s.charCodeAt(i) & 0xff;
  return res;
}
const sp = (w, h) => `<img src="/art/sp.gif" width=${w} height=${h} alt="">`;

function rebuild(html, cfg, { path, win, menuKey, subst, fallback }) {
  let out = html;
  if (cfg.images && cfg.images !== "i") out = out.replace(/(<img [^>]*?src=")\/i\//g, `$1/${cfg.images}/`);
  out = out.replace(/<body bgcolor="[^"]*"(?:\s+background="[^"]*")?/i,
    `<body bgcolor="${cfg.deskBg}"${cfg.deskTile ? ` background="${cfg.deskTile}"` : ""}`);
  out = out.replace(/<!--W k=(\w+)(?: h=(\S+))? a=(\d) w=(\d+)-->([\s\S]*?)<!--\/W-->/g, (all, key, titleHref, a, w, block) => {
    const parts = cfg.titles?.[key], body = block.match(/<!--B-->([\s\S]*)<!--\/B-->/);
    if (!parts || !body) return all;
    const alt = (block.match(/<img [^>]*alt="([^"]*)"/) || [])[1] || "";
    return windowFrame(cfg.frame, { key, width: +w, active: a === "1", head: parts.head, foot: parts.foot, body: body[1],
      titleHref: titleHref || "", alt: alt.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&amp;/g, "&"), sp });
  });
  const L = out.indexOf("<!--L-->"), Le = out.indexOf("<!--/L-->"), P = out.indexOf("<!--P-->"), Pe = out.indexOf("<!--/P-->");
  if (L < 0 || Le < 0 || P < 0 || Pe < 0) return out;
  const inner = out.slice(P + 8, Pe);
  const open = menuKey && cfg.menus?.[menuKey];
  const menu = open
    ? menuHTML(cfg, { layout: cfg.layout, bar: open.bar, drop: open.drop, href: subst, sp, fallback })
    : menuHTML(cfg, { layout: cfg.layout, bar: { ...cfg.closedBar, areas: cfg.closedBar.boxes.map(b => ({ ...b, href: `${path}?${win ? `win=${win}&` : ""}menu=${b.key}` })) }, sp });
  return out.slice(0, L) + pageBody(cfg.layout, menu, inner, sp) + out.slice(Le + 9);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), h = req.headers, ua = h.get("user-agent") || "";
    let path = u.pathname === "/" ? "/index.html" : u.pathname;
    const isPage = /\.html?$/i.test(path) && path !== "/blank.html";
    const asset = p => env.ASSETS.fetch(new Request(new URL(p, u), req));

    const inFrame = path.startsWith("/n/");
    if (inFrame) path = path.slice(2);
    if (!isPage || /^\/(f|g|i|i1|ic|art)\//.test(path)) return asset(path);

    const cookieHeader = h.get("cookie") || "";
    const q = u.searchParams.get("cjk");
    const cjkCookie = cookieHeader.match(/(?:^|;\s*)cjk=(img|text)/)?.[1];
    const choice = q === "img" || q === "text" ? q : cjkCookie;
    const zh = /\bzh\b/i.test(h.get("accept-language") || "") || /\[zh/i.test(ua);

    const qEra = u.searchParams.get("era");
    const eraCookie = cookieHeader.match(/(?:^|;\s*)era=(system6|system7|platinum|drawingboard|nextstep)/)?.[1];
    const era = ERAS.includes(qEra) ? qEra : (eraCookie || detectEraFromUA(ua));

    const cookies = [];
    if (q === "img" || q === "text") cookies.push(`cjk=${q}; ${YEAR}`);
    if (ERAS.includes(qEra)) cookies.push(`era=${qEra}; ${YEAR}`);

    if (!inFrame && !path.startsWith("/t/") && (choice === "text" || (!choice && zh))) {
      const headers = new Headers({ Location: "/t" + path + u.search });
      for (const c of cookies) headers.append("Set-Cookie", c);
      return new Response(null, { status: 302, headers });
    }

    const isNS3 = /^Mozilla\/[23]\./.test(ua) && !/MSIE/.test(ua);
    const needFrameset = !inFrame && isNS3;
    if (needFrameset && u.search) {
      const frameHTML = `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.0 Frameset//EN"><html><head><title>${(await getEras(env, u))?.title || "Classic Mac"}</title></head>` +
        `<frameset rows="100%,*" border=0 frameborder=0 framespacing=0><frame src="/n${path}${u.search}" marginwidth=1 marginheight=1 scrolling=auto noresize><frame src="/blank.html" scrolling=no noresize></frameset></html>`;
      const headers = new Headers({ "Content-Type": "text/html; charset=iso-8859-1", "Cache-Control": "no-cache", Vary: "User-Agent, Accept-Language, Cookie" });
      for (const c of cookies) headers.append("Set-Cookie", c);
      return new Response(frameHTML, { status: 200, headers });
    }

    const rawWin = u.searchParams.get("win");
    const win = rawWin === "nav" || rawWin === "tips" || rawWin === "news" ? rawWin : "";
    let assetPath = path;
    if (win && (path === "/index.html" || path === "/t/index.html")) {
      assetPath = (path.startsWith("/t/") ? "/t" : "") + `/win/${win}.html`;
    }

    const res = await asset(needFrameset ? "/f" + assetPath : assetPath);
    let body = res.body;
    const data = !needFrameset && res.ok ? await getEras(env, u) : null;
    const cfg = data?.eras?.[era];
    if (cfg) {
      const menuKey = u.searchParams.get("menu");
      const rawPage = path.replace(/^\/t\//, "/");
      const keep = win ? `win=${win}` : "";
      const subst = href => {
        if (href === "__CLOSE_MENU__") return path + (keep ? `?${keep}` : "");
        if (href === "__IMG_MODE__") return `${rawPage}?cjk=img`;
        if (href === "__TEXT_MODE__") return `/t${rawPage}?cjk=text`;
        if (href === "__ORIGIN_PAGE__") return `${(data.origin || "http://classicmac.top/").replace(/\/$/, "")}${rawPage}`;
        if (href.startsWith("__ERA_")) return `${path}?era=${href.slice(6, -2)}${keep ? `&${keep}` : ""}`;
        if (href.startsWith("?menu=")) return `${path}?${keep ? `${keep}&` : ""}${href.slice(1)}`;
        return href;
      };
      const html = rebuild(toLatin1(new Uint8Array(await res.arrayBuffer())), cfg, { path, win, menuKey, subst, fallback: isNS3 });
      body = fromLatin1(html);
    }

    const out = new Response(body, res);
    for (const c of cookies) out.headers.append("Set-Cookie", c);
    out.headers.set("Cache-Control", "no-cache");
    out.headers.set("Vary", "User-Agent, Accept-Language, Cookie");
    return out;
  },
};
