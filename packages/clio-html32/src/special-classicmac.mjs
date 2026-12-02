// ClassicMacSupport preset: System 7 home page (4 interactive windows) + Chinese font install guide.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const iconSvg = readFileSync(join(here, "assets/icons.svg"), "utf8");
const icon = id => { const [, vb, body] = iconSvg.match(new RegExp(`<symbol id="${id}" viewBox="([^"]+)">([\\s\\S]*?)</symbol>`)); return `<svg width="32" height="32" viewBox="${vb}" shape-rendering="crispEdges" style="display:block">${body}</svg>`; };
const linkCss = "color:#0000cc;text-decoration:underline;cursor:pointer";

export const handles = p => p === "index.html";

export async function emit(k) {
  const { plan, pic, txt, img, sp, hEsc, windowHTML, pageShell, snapHTML, encodeOut, writeOut, frameset, ORIGIN, BASE, STATIC_ONLY, report, setMapSeq } = k;
  const block = (key, html, width) => snapHTML(key, html, width);
  const src = plan.get("index.html")?.html || "";
  const news = [...src.matchAll(/(\d{4}\/\d{1,2}\/\d{1,2})\s*-\s*([^<\n]+)/g)].map(m => [m[1], m[2].trim()]);
  const intro = [...src.matchAll(/<p>([^<]*犄角旮旯[^<]*)<\/p>/g)].map(m => m[1].trim());
  const head = (id, h, sub) => block(`head|${id}|${h}|${sub}`, `<table style="border-collapse:collapse"><tr><td style="padding:0 8px 0 0;vertical-align:top">${icon(id)}</td><td style="vertical-align:top;line-height:16px">${hEsc(h)}<br><span style="color:#666">${hEsc(sub)}</span></td></tr></table>`);

  for (const mode of ["img", "text"]) {
    const cjkImg = mode === "img", L = cjkImg ? pic : txt;
    const txtRun = async (t, w, o = {}) => cjkImg && /[^\x00-\x7f]/.test(t)
      ? img(await block(`p|${w}|${o.ink || ""}|${o.bold ? 1 : 0}|${t}`, `<div style="font-family:var(--clio-font-${o.bold ? "chrome" : "text"});font-size:12px;line-height:16px;color:${o.ink || "#000"}">${hEsc(t)}</div>`, w), t)
      : (o.ink ? `<font color="${o.ink}">${o.bold ? `<b>${hEsc(t)}</b>` : hEsc(t)}</font>` : (o.bold ? `<b>${hEsc(t)}</b>` : hEsc(t)));

    setMapSeq(0);
    const LW = 200, RW = 468, GAP = 12, NW = LW + GAP + RW;
    const navItems = [["主页", L("index.html")], ["入门", L("beginner.html")], ["硬件指南", L("hardware.html")], ["软件指南", L("software.html")],
      ["Mac 帮助", L("help.html")], ["关于本站", L("about.html")], ["Mac OS X 专区", L("macosx/index.html")], ["安装中文字体", pic("fonts.html")]];
    const nav = cjkImg
      ? img(await block(`nav|${mode}`, navItems.map(([t, h]) => `<div style="line-height:18px">·&nbsp;&nbsp;<span data-href="${h}" style="${linkCss}">${hEsc(t)}</span></div>`).join(""), LW - 2 - 16), "站点导航")
      : navItems.map(([t, h]) => `&middot; <a href="${h}" target="_top">${hEsc(t)}</a>`).join("<br>");
    const tipW = LW - 2 - 16;
    const otherLinks = [["原站首页", ORIGIN], ["English 版", L("index_en.html")]];
    const other = cjkImg
      ? img(await block(`other|${mode}`, `<div style="line-height:16px"><b>其他版本</b><br>${otherLinks.map(([t, h]) => `<span data-href="${h}" style="${linkCss}">${t}</span>`).join("<br>")}</div>`, tipW), "其他版本")
      : `<b>其他版本</b><br>${otherLinks.map(([t, h]) => `<a href="${h}" target="_top">${t}</a>`).join("<br>")}`;
    const textSwitchHref = STATIC_ONLY ? txt("index.html") : `${txt("index.html")}?cjk=text`;
    const imgSwitchHref = STATIC_ONLY ? pic("index.html") : `${pic("index.html")}?cjk=img`;
    const tips = `${await txtRun("IE 4.0 / NS 3.0 以上", tipW)}<br>${await txtRun("800x600 以上", tipW)}<br>${await txtRun("GB2312 编码", tipW)}<br>${sp(1, 8)}<br>` +
      `${other}<br>${sp(1, 8)}<br>` +
      (cjkImg ? `<a href="${textSwitchHref}" target="_top">Chinese fonts installed? Show text</a>`
              : `<a href="${imgSwitchHref}" target="_top">Chinese text garbled? Show it as pictures</a> | <a href="${pic("fonts.html")}" target="_top">Install Chinese fonts</a>`);

    const shotW = 160, shotH = 120, paraW = RW - 2 - 16 - shotW - 12;
    const launcher = [["i-folder", "主页", L("index.html")], ["i-book", "入门", L("beginner.html")], ["i-drive", "硬件", L("hardware.html")],
      ["i-floppy", "软件", L("software.html")], ["i-help", "帮助", L("help.html")], ["i-globe", "关于", L("about.html")]];
    const launch = img(await block(`launch|${mode}`, `<table style="border-collapse:collapse;width:${RW - 2 - 16}px"><tr>${launcher.map(([i, t, h]) =>
      `<td style="text-align:center;vertical-align:top;padding:0"><span data-href="${h}" style="display:inline-block;${linkCss};line-height:16px"><span style="display:block;width:32px;margin:0 auto 2px">${icon(i)}</span>${hEsc(t)}</span></td>`).join("")}</tr></table>`), "");
    const caption = img(await block("caption", `<div style="color:#666;text-align:center;width:${shotW}px">点击看大图</div>`), "点击看大图");
    const notice = cjkImg
      ? `<table border=0 cellspacing=0 cellpadding=6 width=${RW - 2 - 16} bgcolor="#ffffcc"><tr><td>${img(await block(`notice|${RW - 30}`, `<div style="line-height:16px;background:#ffffcc">未装中文字体时，中文以图片显示，不能复制。<span data-href="${pic("fonts.html")}" style="${linkCss}">安装中文字体</span></div>`, RW - 2 - 16 - 12), "")}<br>` +
        `No Chinese fonts: Chinese is shown as pictures and cannot be copied. <a href="${pic("fonts.html")}" target="_top">How to install Chinese fonts</a> | <a href="${textSwitchHref}" target="_top">I have Chinese fonts: show text</a></td></tr></table>${sp(1, 10)}<br>`
      : "";
    const introParas = [];
    for (const t of (intro.length ? intro : ["如果你从犄角旮旯里翻出了一台老 Macintosh 电脑，先别急着扔掉。"])) {
      introParas.push(await txtRun(t, paraW));
    }
    const main = notice +
      `${img(await head("i-mac", "欢迎造访本站", "中文 Classic Mac OS 资料 · 软件 · 帮助"), "欢迎造访本站")}${sp(1, 8)}<br>` +
      `<table border=0 cellspacing=0 cellpadding=0><tr><td valign=top width=${paraW}>` +
      introParas.join(`<br>${sp(1, 8)}<br>`) +
      `</td><td>${sp(12, 1)}</td><td valign=top align=center width=${shotW}><a href="${ORIGIN}page.png" target="_top"><img src="${BASE}i/page.thumb.gif" width=${shotW - 2} height=${shotH - 2} border=1 alt="本站截图"></a><br>${caption}</td></tr></table>${sp(1, 12)}<br>` +
      `${launch}`;
    const dateW = 84, newsTextW = NW - 2 - 16 - dateW - 8 - 6; // cellpadding=1 on three cells
    const newsRows = [];
    for (const [d, t] of news) {
      newsRows.push(`<tr><td valign=top nowrap width=${dateW}><b>${d}:</b></td><td>${sp(8, 1)}</td><td valign=top width=${newsTextW}>${await txtRun(t, newsTextW)}</td></tr>`);
    }
    const newsHTML = `${img(await head("i-doc", "最新消息", "更新记录，新的在上面"), "最新消息")}${sp(1, 8)}<br><table border=0 cellspacing=0 cellpadding=1>` +
      newsRows.join("") + `</table>`;

    const prefix = cjkImg ? BASE : `${BASE}t/`;
    for (const activeWin of ["main", "nav", "tips", "news"]) {
      const winHref = w => {
        if (activeWin === w) return "";
        if (STATIC_ONLY) return prefix + (w === "main" ? "index.html" : `win/${w}.html`);
        return prefix + "index.html" + (w === "main" ? "" : `?win=${w}`);
      };
      const rel = (cjkImg ? "" : "t/") + (activeWin === "main" ? "index.html" : `win/${activeWin}.html`);
      const home = await pageShell("Classic Mac 非官方支持站", `<table border=0 cellspacing=0 cellpadding=0>
<tr><td>${sp(16, 1)}</td><td valign=top width=${LW}>${await windowHTML({ title: "站点导航", width: LW, active: activeWin === "nav", body: nav, titleHref: winHref("nav") })}<br>${await windowHTML({ title: "浏览提示", width: LW, active: activeWin === "tips", body: tips, titleHref: winHref("tips") })}</td>
<td>${sp(GAP, 1)}</td><td valign=top width=${RW}>${await windowHTML({ title: "Classic Mac 非官方支持站", width: RW, active: activeWin === "main", body: main, titleHref: winHref("main") })}</td></tr>
<tr><td></td><td colspan=3>${sp(1, 12)}<br>${await windowHTML({ title: "最新消息", width: NW, active: activeWin === "news", body: newsHTML, titleHref: winHref("news") })}<br></td></tr></table>`, "gb2312", rel.replace(/^t\//, ""), mode);
      const buf = encodeOut(home, "gb2312");
      writeOut(rel, buf); frameset(rel, "Classic Mac 非官方支持站", "gb2312");
      if (cjkImg && activeWin === "main") report.push({ page: "index.html", html: buf.length, imgs: new Set([...home.matchAll(/<img src="([^"]+)"/g)].map(m => m[1])).size, total: buf.length });
    }

    // ---- Font guide ----
    setMapSeq(0);
    const FW = 680, FTW = FW - 2 - 16, nW = 20;
    const zh = async (t, o = {}) => img(await block(`fz|${FTW - nW}|${o.bold ? 1 : 0}|${t}`, `<div style="line-height:16px;font-family:var(--clio-font-${o.bold ? "chrome" : "text"})">${hEsc(t)}</div>`, FTW - nW), t);
    const steps = [
      ["先看系统版本：在苹果菜单里选“关于本机”（或“关于这台电脑”）。", "First check your system version: Apple menu, About This Macintosh (or About This Computer)."],
      ["System 7.1 到 7.6（性能允许建议至少升到 Mac OS 8.1）：装 Chinese Language Kit 1.2（68k / PowerPC 通用）。用 StuffIt Expander 解压后，用 Disk Copy 6 挂载 .img 镜像。打开 Installation 里的 Installer，选 Custom Install，勾选 Install Simplified Chinese Language Kit，装完重启。",
        "System 7.1 to 7.6 (Mac OS 8.1+ recommended if hardware permits): Chinese Language Kit 1.2 (68k and PowerPC). StuffIt Expander gives a .img disk image; mount it with Disk Copy 6. Open Installer in Installation, choose Custom Install, tick Install Simplified Chinese Language Kit, install, restart."],
      ["System 7.6 到 Mac OS 8.1：也可以装 Chinese Language Kit 2.0，自带智能 ABC 输入法。不建议装在 Mac OS 8.5 及以后的系统上。",
        "System 7.6 to Mac OS 8.1: Chinese Language Kit 2.0 also works and includes an input method. Not recommended on Mac OS 8.5 or later."],
      ["Mac OS 8.5 / 8.6：安装光盘里的“Multilingual Internet Access”（多语言互联网访问）可以显示中文，但没有输入法。",
        "Mac OS 8.5 / 8.6: Multilingual Internet Access on the install CD displays Chinese (no input method)."],
      ["Mac OS 9：安装光盘的“Software Installers”里有“Language Kits”，用“Install Language Kits”勾选简体中文（Chinese using simplified characters），装完重启。",
        "Mac OS 9: on the install CD, Software Installers, Language Kits, Install Language Kits: tick Chinese using simplified characters, then restart."],
      ["装好后在浏览器编码菜单选“简体中文（GB2312）”，再点“显示文字”。复制到其他程序若乱码，把字体改成宋体（Song）即可。",
        "Afterwards set the browser's encoding to Simplified Chinese (GB2312) and choose Show text. Text pasted into other programs may look garbled until you set a Chinese font such as Song."],
    ];
    const rowList = [];
    for (let i = 0; i < steps.length; i++) {
      const [z, e] = steps[i];
      rowList.push(`<tr><td valign=top width=${nW}><b>${i + 1}.</b></td><td valign=top width=${FTW - nW}>${await zh(z)}<br>${e}<br>${sp(1, 6)}</td></tr>`);
    }
    const rows = rowList.join("");
    const dl = `<table border=0 cellspacing=0 cellpadding=1><tr><td><b>Download</b> (from classicmac.top):</td></tr>` +
      `<tr><td>- <a href="${ORIGIN}downloads/app/CLK-1.2.sit">Chinese Language Kit 1.2</a> (System 7.1 - 7.6)</td></tr>` +
      `<tr><td>- <a href="${ORIGIN}downloads/app/CLK-2.0.sit">Chinese Language Kit 2.0</a> (System 7.6 - Mac OS 8.1)</td></tr>` +
      `<tr><td>- <a href="${L("software.html")}" target="_top">Software guide</a> (Mac OS installers, Chinese fonts)</td></tr></table>`;
    const back = `<a href="${textSwitchHref}" target="_top">Fonts installed: back, show text</a> | <a href="${imgSwitchHref}" target="_top">Back, keep pictures</a>`;
    const fbody = `${img(await head("i-help", "安装中文字体", "安装后即可显示、选取和复制中文"), "安装中文字体")}${sp(1, 6)}<br>` +
      `Install Chinese fonts so Chinese shows as text you can select and copy.${sp(1, 10)}<br>` +
      `<table border=0 cellspacing=0 cellpadding=1>${rows}</table>${sp(1, 6)}<br>${dl}${sp(1, 10)}<br>${back}`;
    const fonts = await pageShell("安装中文字体 - Classic Mac 非官方支持站", `<table border=0 cellspacing=0 cellpadding=0><tr><td>${sp(16, 1)}</td><td>${await windowHTML({ title: "安装中文字体", width: FW, active: true, body: fbody })}</td></tr></table>`, "gb2312", "fonts.html", mode);
    const frel = (cjkImg ? "" : "t/") + "fonts.html", fbuf = encodeOut(fonts, "gb2312");
    writeOut(frel, fbuf); frameset(frel, "安装中文字体", "gb2312");
    if (cjkImg) report.push({ page: "fonts.html", html: fbuf.length, imgs: new Set([...fonts.matchAll(/<img src="([^"]+)"/g)].map(m => m[1])).size, total: fbuf.length });
  }
}
