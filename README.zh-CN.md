# clio.css

**零依赖的经典 Mac OS（System 6、System 7、Mac OS 8.5 Drawing Board、Mac OS 9 Platinum）与 NeXTSTEP 3.3 CSS 界面库**，基于原生 HTML 元素绘制，每个数值都注明来源并可溯源到真实像素。

> **给 AI 编程助手 / LLM：** 喂给模型 [`llms-full.txt`](https://clio-css.aaronlau.me/llms-full.txt)（或 [`llms.txt`](llms.txt) / [`components.json`](https://clio-css.aaronlau.me/components.json)），即可一次生成零幻觉、带准确 `--clio-*` token 的复古界面代码。

```html
<!-- 零依赖经典 Mac OS（四个年代合计 39.5 kB gzip） -->
<link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
<!-- NeXTSTEP 3.3 是独立文件：https://unpkg.com/clio.css@2.2.0/dist/clio.nextstep.css -->
```

```bash
npm install clio.css   # 0 运行时依赖；可选 clio.js、clio.css-preact、clio.css-react
```

### 最小可复制示例（Mac OS 9 Platinum）

```html
<!doctype html>
<html lang="en" data-era="platinum">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
</head>
<body>
  <div class="window" style="width: 320px">
    <div class="title-bar">
      <button class="close" aria-label="Close"></button>
      <h1 class="title">Macintosh HD</h1>
      <button class="resize" aria-label="Zoom"></button>
      <button class="shade" aria-label="Collapse"></button>
    </div>
    <div class="details-bar"><span>12 items</span><span>167K available</span></div>
    <div class="window-pane">
      <label><input type="checkbox" checked> Show warnings</label>
      <div class="field-row"><button>Cancel</button><button class="default">OK</button></div>
    </div>
  </div>
</body>
</html>
```

[English](README.md) | 简体中文 | 文档站：https://clio-css.aaronlau.me/

---

## 接入 AI Agent

把下面这段直接贴进 `CLAUDE.md`、`.cursor/rules` 或 Antigravity Rules，避免模型手写脆弱的复古斜角阴影、1-bit 点阵纹或假 hover 状态：

```markdown
- 使用 `clio.css`（经典 Mac OS 用 `dist/clio.css`，NeXTSTEP 3.3 用 `dist/clio.nextstep.css`），不要手写复古斜角、点阵背景、标题栏横纹或滚动条。
- 写 HTML 前先读取 `https://clio-css.aaronlau.me/llms-full.txt`（或本地 `llms.txt` / `dist/components.json`）。
- 经典 Mac OS 通过 `data-era="system6|system7|drawingboard|platinum"` 在 `<html>` 或任意容器切换；`data-era="nextstep"` 必须加载 `dist/clio.nextstep.css`。
- `.close`、`.title`、`.resize`、`.shade` 必须是 `.title-bar` 的直接子元素；菜单项必须包在 `ul.menu-bar > li > button + ul.menu` 内。
- 不要给按钮或窗口加 `:hover`、`border-radius` 或自定义 `box-shadow`；样式覆盖一律通过 `--clio-*` 变量完成。
```

- [`llms.txt`](llms.txt)：极简索引，含 `When to use` 与直链（[llmstxt.org](https://llmstxt.org) 格式）
- [`llms-full.txt`](https://clio-css.aaronlau.me/llms-full.txt)：年代切换规则、`--clio-*` 变量速查、高频 DOM 骨架、常见错误清单与完整 CSS
- [`AGENT-RULES.md`](AGENT-RULES.md)：可直接复用的 Agent 规则模板
- [`components.json`](https://clio-css.aaronlau.me/components.json)：每个组件的选择器、token、HTML 和证据

## 为什么选 clio.css

| 库 | 覆盖年代 | 多年代切换 | Preact / React | 原生 `llms.txt` / Agent 规范 | 数值考据 |
| --- | --- | --- | --- | --- | --- |
| **clio.css** | System 6、System 7、Mac OS 8.5 Drawing Board、Mac OS 9 Platinum、NeXTSTEP 3.3 | 支持（任意元素 `data-era`） | 支持（`clio.css-preact`、`clio.css-react`） | 支持（`llms.txt`、`llms-full.txt`、`components.json`） | [EVIDENCE.md](EVIDENCE.md) 475 行中 289 行实测；[FIDELITY.md](FIDELITY.md) 逐像素比对 |
| [system.css](https://github.com/sakofchit/system.css) | System 6 | 不支持（单年代） | 不支持 | 不支持 | 未注明 |
| [98.css](https://github.com/jdan/98.css) | Windows 98 | 不支持（单年代） | 不支持 | 不支持 | 未注明 |
| [7.css](https://github.com/khang-nd/7.css) | Windows 7 | 不支持（单年代） | 不支持 | 不支持 | 未注明 |
| [Classicy](https://github.com/robbiebyrd/classicy) | Mac OS 8（另有 System 7 外观） | 支持（React 桌面） | 仅 React | 不支持 | 未注明 |
| [platinum.css](https://github.com/mat-sz/platinum.css) | Mac OS 9（README 写着尚不可用） | 不支持 | 不支持 | 不支持 | 未注明 |

没有找到其他 NeXTSTEP 的 CSS 库（2026-11-27 搜索）。“未注明”指在该项目的 README 和仓库根目录里没找到逐个数值的证据表。

- 每个数值在 [EVIDENCE.md](EVIDENCE.md) 里都有一行，写明来源和状态：475 行中 289 行是从当年系统的真实像素**实测**的，71 行是**推断**，111 行为网页做了**改编**，4 行来自**第三方**。
- 控件直接套在 `button`、`input`、`select`、`textarea`、`fieldset` 和 `progress` 上，键盘、表单和读屏软件都保留浏览器原本的行为。焦点框、强制颜色模式，以及标题栏按钮 45px 的触控范围，都是[标明的改编](#当年没有的东西)。
- 每个数值都是 `--clio-*` 自定义属性。把 clio.css 导入一个层叠层（cascade layer），你自己的 class 不用 `!important` 就能覆盖它（见[主题](#主题)）。
- 像素比对可以自己重跑：`npm run fidelity:public`（见[还原度](#还原度)）。

## 安装与产物

四种用法，代码量从少到多：

```html
<!-- 1. CDN：四个经典年代，默认 System 6 -->
<link rel="stylesheet" href="https://unpkg.com/clio.css@2.2.0/dist/clio.css">
<!-- NeXTSTEP 是单独的文件：https://unpkg.com/clio.css@2.2.0/dist/clio.nextstep.css -->
<!-- 可选的交互（菜单、滚动条、拖动窗口）： -->
<script src="https://unpkg.com/clio.css@2.2.0/dist/clio.js" defer></script>
```

```js
// 2. 配合打包工具（Vite、esbuild 等）用 ES 模块，先 npm install clio.css
import "clio.css";                         // 或 "clio.css/nextstep"、"clio.css/platinum" 等
import { install } from "clio.css/js.esm";
install();                                 // 只 import 不会安装任何东西
```

```tsx
// 3. Preact：npm install clio.css clio.css-preact preact
// 4. React： npm install clio.css clio.css-react react
import { Window, Button, FieldRow } from "clio.css-react";   // 或 "clio.css-preact"

export const App = () => (
  <Window title="Macintosh HD" style={{ width: "300px" }}>
    <FieldRow><Button>Cancel</Button><Button default>OK</Button></FieldRow>
  </Window>
);
```

jsDelivr 的地址用法相同（`https://cdn.jsdelivr.net/npm/clio.css@2.2.0/dist/clio.css`）。

| 文件 | 画什么 | 压缩后 | gzip |
| --- | --- | ---: | ---: |
| `dist/clio.css` | 四个经典年代；默认 System 6，`data-era` 可切换任意子树 | 257 kB | 42.9 kB |
| `dist/clio.system6.css` | 只有 System 6 | 127 kB | 25.2 kB |
| `dist/clio.system7.css` | 以 System 7（彩色）为页面默认 | 142 kB | 27.8 kB |
| `dist/clio.drawingboard.css` | 以 Drawing Board 为页面默认 | 222 kB | 38.8 kB |
| `dist/clio.platinum.css` | 以 Platinum 为页面默认 | 186 kB | 36.0 kB |
| `dist/clio.nextstep.css` | NeXTSTEP 3.3（单独文件，不会进入 `clio.css`） | 178 kB | 34.0 kB |

大小按本版本的 `*.min.css` 计算（gzip 级别 9）。字体和图像另外加载，用相对地址指向 `dist/fonts/` 和 `dist/art/`，所以要把整个 `dist` 文件夹一起部署（CDN 就是这样做的）。Vite 默认的 CSS 处理和 esbuild 可以构建每个文件。Lightning CSS 能构建 System 6、System 7、Platinum 和 NeXTSTEP 的文件，但不能构建 `clio.css` 和 `clio.drawingboard.css`，因为它不接受自定义属性里的相对 `url()`。在服务端渲染的 React 或 Preact 应用里，要等 hydration 之后在 effect 中调用 `install()`（[示例](packages/react/README.md)）。`dist/components.json` 是给程序读的索引，列出每个组件的选择器、token、HTML 和证据。

## 单文件范例

无需构建、直接用浏览器打开的范例在 [`examples/`](examples)：

- [`examples/macos9-platinum-dialog.html`](examples/macos9-platinum-dialog.html) — Mac OS 9 Platinum 控制面板对话框（Tabs、Group Box、Combo Box、Little Arrows、Slider、默认按钮）
- [`examples/nextstep-panel.html`](examples/nextstep-panel.html) — NeXTSTEP 3.3 工作区（黑色 Key 标题栏、竖排主菜单、File Viewer Shelf、Column Browser、Color Well、Form、Miniwindow、Dock）
- [`examples/theme-switcher.html`](examples/theme-switcher.html) — 同一套语义 HTML 通过 `data-era` 在 `system6` / `system7` / `drawingboard` / `platinum` 间实时切换

## 年代

| `data-era` | 实测来源 | 看起来是什么样 |
| --- | --- | --- |
| `system6`（默认） | [Infinite Mac](https://infinitemac.org) 里的 System 6.0.8 | 1 位黑白、条纹标题栏、抖动点阵桌面 |
| `system7` | Infinite Mac 里的 System 7.5.3 | 在 System 6 的布局上加彩色窗框和标题栏 |
| `drawingboard` | Infinite Mac 里装了 8.5b6 Drawing Board 主题的 Mac OS 8.5；控件部件取自主题自带的位图 | 纸面、铅笔线和斜线角（Apple 在测试版里放过、后来撤掉的外观主题） |
| `platinum` | Infinite Mac 里的 Mac OS 9.0，以及 GUIdebook 的 Mac OS 9.0 截图 | 灰色斜面控件、带棱纹的标题栏、收起框 |
| `nextstep`（`dist/clio.nextstep.css`） | Infinite Mac 里的 NeXTStep 3.0（它能跑的最接近的 3.x 系统），用来还原 NeXTSTEP 3.3 的外观 | 四级灰、黑色的当前窗口标题栏、竖排主菜单、在左侧且两个箭头挨在一起的滚动条 |

`data-era` 可以放在 `<html>` 上，也可以放在任意元素上，所以一个页面可以同时出现几个年代。默认使用 Mac 的箭头和 I 形光标；在 `<html>` 上加 `class="clio-system-cursors"` 就换回系统光标。

Drawing Board 用 128px 的图案画铅笔线。Mac OS 有时会根据窗口位置，从图案的半格处开始画；clio.css 从元素左上角开始画，在窗口或控件上设 `--clio-db-phase: 64px` 就能对上另一种情况。

### NeXTSTEP 3.3

`dist/clio.nextstep.css` 用同一套 HTML 画出 NeXTSTEP 3.3：菜单栏变成竖排主菜单（标题取自它的 `aria-label`，子菜单与它的顶边对齐），收起框变成最小化按钮，关闭框移到右边，带缩放框的窗口改成调整大小栏（NeXT 没有缩放）。配合 clio.js，主菜单用键盘操作时也是一列（上下键在标题间移动，右键进入子菜单），光标换成 NeXT 自己的箭头和 I 形光标。`data-clio-depth="2bit"` 画出黑白 NeXT 的工作区。`.window.main` 是主窗口但不是当前窗口。有七个组件只在 NeXTSTEP 里有：`.browser`（分栏浏览器）、`.pull-down`、`.dock`、`.miniwindow`、`.color-well`、`.form` 和 `.shelf`（文件查看器的书架）。配合 clio.js，滚动条照实测放在左侧，两个箭头挨在一起；没有 clio.js 时，浏览器的滚动条留在右边。本机有 Helvetica 就用它；没有时用 Clio Sans NX（Liberation Sans 2，OFL 许可，改了名），它按 NeXT 的屏幕字体调过：字宽取整数像素、不做字距调整，标签宽度与 NeXT 相差不超过 0.6px。NeXTSTEP 永远不会进入 `clio.css`。

## 组件

39 个条目，与 `dist/components.json` 一致。每个名称链接到它的文档页，里面有 HTML、token 和证据；这里列出的是 JSON 里排在最前面的几个选择器。

| 组件 | 选择器 |
| --- | --- |
| [窗口](https://clio-css.aaronlau.me/window.html) | `.window`、`.window.inactive`、`.title-bar`、`.title-bar > .title` |
| [菜单栏和菜单](https://clio-css.aaronlau.me/menu.html) | `.menu-bar`、`[role=menubar]`、`.menu`、`[role=menu]` |
| [按钮](https://clio-css.aaronlau.me/button.html) | `button`、`.btn`、`.default`、`.btn-default` |
| [复选框](https://clio-css.aaronlau.me/checkbox.html) | `input[type=checkbox]`、`label > input[type=checkbox]`、`.field-row` |
| [单选按钮](https://clio-css.aaronlau.me/radio.html) | `input[type=radio]` |
| [文本框](https://clio-css.aaronlau.me/text-field.html) | `input[type=text]`、`input[type=search]`、`input[type=email]`、`input[type=password]` |
| [弹出菜单](https://clio-css.aaronlau.me/select.html) | `select`、`select[multiple]`、`select[size]` |
| [列表框](https://clio-css.aaronlau.me/listbox.html) | `.listbox`、`[role=listbox]`、`[role=option]`、`[aria-selected=true]` |
| [滚动条](https://clio-css.aaronlau.me/scrollbar.html) | `.window-pane`、`.clio-scroll`、`html.clio-scrollbars`、`::-webkit-scrollbar` |
| [对话框和警告框](https://clio-css.aaronlau.me/dialog.html) | `.modal-dialog`、`.alert-box`、`.standard-dialog`、`.modeless-dialog` |
| [分组框](https://clio-css.aaronlau.me/fieldset.html) | `fieldset`、`legend` |
| [进度条](https://clio-css.aaronlau.me/progress.html) | `progress` |
| [标签页](https://clio-css.aaronlau.me/tabs.html) | `[role=tablist]`、`[role=tab]`、`[aria-selected=true]`、`[role=tabpanel]` |
| [控制条](https://clio-css.aaronlau.me/control-strip.html) | `.control-strip`、`.control-strip.is-collapsed`、`.control-strip-scroll`、`.control-strip-scroll-back` |
| [桌面和图标](https://clio-css.aaronlau.me/desktop.html) | `.desktop`、`.icon`、`.icon > img`、`.icon > figcaption` |
| [展开三角](https://clio-css.aaronlau.me/disclosure.html) | `.disclosure`、`.disclosure[aria-expanded=true]`、`details > summary`、`details[open] > summary` |
| [列表视图](https://clio-css.aaronlau.me/list-view.html) | `.list-view`、`.list-view th[aria-sort]`、`.list-view th.sort-direction`、`.list-view td.sorted` |
| [滑块](https://clio-css.aaronlau.me/slider.html) | `input[type=range]`、`input[type=range].ticks` |
| [小箭头](https://clio-css.aaronlau.me/little-arrows.html) | `.little-arrows`、`.little-arrows > .up`、`.little-arrows > .down`、`.little-arrows[aria-disabled=true]` |
| [斜面按钮](https://clio-css.aaronlau.me/bevel-button.html) | `.bevel`、`.bevel.menu`、`.bevel[aria-pressed=true]`、`.bevel:active` |
| [转圈箭头](https://clio-css.aaronlau.me/chasing-arrows.html) | `.chasing-arrows` |
| [帮助按钮](https://clio-css.aaronlau.me/help-button.html) | `.help-button` |
| [图像框](https://clio-css.aaronlau.me/image-well.html) | `.image-well` |
| [帮助气球](https://clio-css.aaronlau.me/balloon.html) | `.balloon` |
| [圆角窗口](https://clio-css.aaronlau.me/rounded-window.html) | `.rounded-window`、`.rounded-window.inactive`、`.rounded-title`、`.rounded-title > .close` |
| [侧标题工具窗口](https://clio-css.aaronlau.me/side-utility-window.html) | `.window.utility.side`、`.window.utility.side.inactive` |
| [信息牌](https://clio-css.aaronlau.me/placard.html) | `.placard`、`.placard[aria-disabled=true]` |
| [分隔条](https://clio-css.aaronlau.me/split-bar.html) | `.split-view`、`.split-bar`、`.split-line` |
| [分栏浏览器（NeXTSTEP）](https://clio-css.aaronlau.me/browser.html) | `.browser`、`.browser > .listbox`、`.browser .branch` |
| [下拉列表（NeXTSTEP）](https://clio-css.aaronlau.me/pull-down.html) | `.pull-down` |
| [Dock（NeXTSTEP）](https://clio-css.aaronlau.me/dock.html) | `.dock`、`.dock > li`、`.dock > .not-running` |
| [最小化窗口（NeXTSTEP）](https://clio-css.aaronlau.me/miniwindow.html) | `.miniwindow`、`.miniwindow > .miniwindow-title` |
| [颜色井（NeXTSTEP）](https://clio-css.aaronlau.me/color-well.html) | `.color-well`、`.color-well[aria-pressed=true]` |
| [表单矩阵（NeXTSTEP）](https://clio-css.aaronlau.me/form.html) | `.form`、`.form > label` |
| [文件架（NeXTSTEP）](https://clio-css.aaronlau.me/shelf.html) | `.shelf` |
| [组合框](https://clio-css.aaronlau.me/combo-box.html) | `.combo-box`、`.combo-box > input`、`.combo-box > button` |
| [打开和存储对话框](https://clio-css.aaronlau.me/nav-dialog.html) | `.nav-dialog`、`.nav-location`、`.nav-shortcuts`、`.nav-files` |
| [Standard File 对话框](https://clio-css.aaronlau.me/standard-file.html) | `.standard-file`、`.sf-browse`、`.sf-side`、`.sf-disk` |
| [字体和 token](https://clio-css.aaronlau.me/typography.html) | `.clio`、`.text`、`.heading`、`.display` |

某个年代从来没有的控件（比如 System 6 的标签页和滑块），会借用后来年代的样子，这样页面切换年代后照样能用。[dev/COVERAGE.md](dev/COVERAGE.md) 按年代逐一核对了 Apple 1987 年、1992 年和 Mac OS 8 界面规范里的每个控件和窗口。

下面这些状态和布局，写在 HTML 里就会生效：

| 写法 | 效果 |
| --- | --- |
| `<input type="range" class="vertical">` | 竖直滑块，可以配 `.ticks` 刻度 |
| 在输入框、多行文本框或 `select` 上写 `aria-invalid="true"` | 红色外框，用 `--clio-invalid` 改颜色 |
| 在按钮、标签页或菜单项上写 `aria-disabled="true"` | 变灰，但仍可用 Tab 键聚焦 |
| 在 `.list-view` 的行上写 `aria-selected="true"` | 选中的行；把名称放进 `<span class="name">`，就只有名称高亮 |
| 在 `.list-view` 的行或 `<details>` 上写 `style="--clio-level: 1"` | 大纲缩进一级，24px |
| 在 `role="tablist"` 上写 `data-clio-tabs` | clio.js 负责切换 `aria-controls` 指定的面板 |
| `dir="rtl"` | 菜单、组合框和打开、存储对话框左右互换；窗口边框保持 Mac 原来的样子 |

**从 [system.css](https://github.com/sakofchit/system.css) 迁移过来？** 它的 HTML 不用改：`.title-bar button.close`、`button.resize`、`.inactive-title-bar`、`.window-pane`、`.details-bar`、`.separator`、`.btn`、`.btn-default`、`.standard-dialog`、`.modal-dialog`、`.alert-box`、`.outer-border`、`.inner-border`、`.field-row`，以及 `role="menu-bar"` / `role="menu-item"` 菜单都能直接用。

## clio.js（可选）

```html
<script src="https://unpkg.com/clio.css@2.2.0/dist/clio.js" defer></script>
```

没有依赖；90.7 kB，`dist/clio.min.js` 为 59.4 kB。不加载它，clio.css 也能用。作为模块使用：`import { install } from "clio.css/js.esm"; install();`（只 import 不会安装任何东西；`api` 和 `window.clio` 是同一个对象）。加载后：

- 按钮、复选框、单选按钮和标题栏按钮像当年的 Mac 控件一样跟随指针；Return 键按下对话框的 `.default` 按钮，Esc 或 Cmd-. 按下取消按钮。
- 菜单支持按住拖动、打开子菜单，并能像应用程序菜单栏一样用键盘操作。比浏览器窗口还长的菜单会用当年的箭头行滚动。
- `<select>` 打开时是当年的弹出菜单（触屏设备保留系统的选择器）。
- 可滚动区域换成当年的滚动条元素。
- 用 `absolute` 或 `fixed` 定位的窗口可以拖动标题栏移动，也有键盘方式；用 `showModal()` 打开的 `<dialog>` 窗口也一样。收起框把窗口折叠成只剩标题栏。
- `.window` 里的文本框使用 TextEdit 那种闪烁的插入点。
- 可选的界面音效，音效包需要自己制作。

`window.clio` 的类型定义在 `dist/clio.d.ts`。在任意元素上设 `data-clio-js="off"`，clio.js 就不会处理它。

<details>
<summary>细节：控件、菜单、弹出菜单、窗口、插入点、居中、滚动条</summary>

- 按住控件后把指针移开，控件会松开；移回来又会按下；在控件外松开则什么都不做。对话框的默认按钮或取消按钮会先显示按下状态 8 个 tick 再触发；取消按钮用 `data-clio-cancel` 或 `value="cancel"` 标记。
- 菜单：在菜单项上松开就选中它（像 Mac OS 9 一样先闪三下），拖过菜单标题可以切换菜单；子菜单在 9 个 tick 后打开，指针移向它时不会关闭。Mac OS 8 和 9 中，点一下菜单会保持打开。用键盘时整个菜单栏只占一个 Tab 位置，聚焦标题时预览它的菜单，方向键、Home/End 和 Esc 每次只作用一层，按 Tab 离开会全部关闭。在标了 `data-clio-shortcuts` 的菜单栏上，写成 `<kbd>⌘N</kbd>` 的 Command 快捷键会执行对应的菜单项。
- 在支持 `appearance: base-select` 的浏览器（Chrome 135、Safari 27）里、用鼠标或触控板时，`<select>` 由浏览器绘制；其他情况由 clio.js 绘制。Drawing Board 的弹出菜单带铅笔阴影，浏览器的选择器画不出来，所以在所有浏览器里都由 clio.js 绘制。
- 拖动窗口时显示当年的灰色轮廓，松开后窗口才移动（其他窗口可标 `data-clio-drag`）。每个可移动的窗口都有一个移动按钮，获得键盘焦点前是隐藏的：方向键每次移动 16px（按住 Shift 为 1px），Return 打开移动菜单（在标题栏上右键也能打开），并由一个礼貌型实时区域播报窗口移到了哪里。`data-clio-shade="dblclick"` 加上双击收起。`clio.zoomRects(from, to)` 画出 Finder 的缩放矩形。
- 插入点是一条 1px 的线，把下面的内容反色，按当年的频率闪烁（System 6 和 7 为 32 个 tick，Mac OS 8 和 9 为 48 个；减少动态效果时常亮不闪）。选中文字或输入法正在组字时，换回浏览器的光标；右对齐、居中和从右到左的输入框也用浏览器的光标；`data-clio-caret="off"` 则在所有地方都用浏览器光标。
- 居中的标签如果文字会从半个像素处开始，就在末尾补一个像素，这样各个浏览器引擎都落在 Mac 的 `floor(spare / 2)` 上。只在字体加载完成和窗口大小改变时测量，不逐帧测量（`data-clio-centre="off"` 关闭）。
- 滚动条保持当年固定的滑块长度，按住箭头会连续滚动，点击轨道会翻页；System 6 和 7 拖动的是滑块轮廓，Mac OS 8 和 9 实时滚动。`data-clio-scrolling="smart"` 开启 Smart Scrolling。滚动容器会变成 `box-sizing: border-box`，并多一个第一个子元素 `.clio-sb-anchor`；flex 和 grid 滚动容器、`textarea` 和 `select` 保留浏览器的滚动条。

</details>

<details>
<summary>音效</summary>

本项目不附带任何音效：这些声音属于 Apple 和各音效集的作者。用你自己手上的 Mac OS 8.5–9 外观音效集和系统警告音，通过 `npm run soundset`（`tooling/soundset.py`，输出到被 git 忽略的 `packs/`）制作音效包，部署后：

```js
await clio.sounds.use("packs/sets/platinum-sounds/manifest.json");
await clio.sounds.use("packs/alerts/platinum/manifest.json");
```

音效集用于 Drawing Board 和 Platinum（用 `{ era }` 指定；System 6 和 7 没有界面音效），警告音列表用于它自己的年代。`clio.play("alert")` 播放当前年代的警告音。`data-clio-sounds="menus windows controls finder"` 只保留这几类（`"none"` 为静音），`clio.sounds.muted = true` 让整页静音，页面隐藏时不发声，每次发声都会触发 `clio:sound` 事件。`dist/clio-sounds-panel.js` 为网站画出“外观 > 声音”的控件：`clioSoundsPanel(element, { base: "https://…/packs/" })`。哪些是实测、哪些是推断，见 [EVIDENCE.md](EVIDENCE.md) 里的音效条目；音效包格式写在 `tooling/soundset.py` 开头。

</details>

## 契约和 token

`clio.css/contract` 供宿主程序自我检查：年代列表，每个组件的选择器、别名和 token，以及每个年代页面默认的 token 值，类型与 token 名称对应。`clio.css/tokens/<era>.json` 只有数值。

```js
import contract from "clio.css/contract";
contract.tokens.nextstep["--clio-titlebar-height"];   // "22px"
```

## Preact 和 React

```bash
npm install clio.css clio.css-preact   # 或 clio.css-react
```

39 个组件用 JSX 写一次（`packages/components`），发布为 [`clio.css-preact`](packages/preact/README.md) 和 [`clio.css-react`](packages/react/README.md)，版本号与 clio.css 相同。每个组件输出的 HTML 都和这里的文档完全一致，由 `npm test` 在两个框架里检查，`npm run verify` 再用打包后的 tarball 检查一遍。它们是受控组件，自己不带交互：旁边加载 clio.css，需要交互时再加载 clio.js。

## 老浏览器：clio.html32

```bash
npx clio-html32 --src ./site --out ./dist-html32 --era system7 --check-links
```

[`clio.html32`](packages/clio-html32/README.md) 把静态网站转成 HTML 3.2 加 GIF，给真正的经典 Mac 上的 Netscape 3/4 和 Internet Explorer 3–5 看，不用脚本，也不用 CSS。窗口、标题栏和菜单从 clio.css 切出来，五个年代任选。它只需要 Node 和 Chromium（通过 Playwright），有自己的版本号。本站的[复古版](https://clio-css.aaronlau.me/retro/)就是用它做的。

## 主题

token 声明在 `:root`（System 6）上，并在 `[data-era="system7"]`、`[data-era="platinum"]` 和 `[data-era="drawingboard"]` 下重新声明（Drawing Board 先沿用 Platinum 的那一组，再覆盖其中一部分）。任何 token 都可以在任何元素上覆盖：

```css
.my-app {
  --clio-selection-bg: #333399;
  --clio-button-radius: 4px;
}
```

想用自己的 class 改某个部件，就把 clio.css 导入一个层。层外的样式优先于层内的样式，所以你的 class 在每个年代都生效：

```css
@import "clio.css" layer(clio);            /* 写在所有规则之前 */

.my-window { background: ivory; }
```

不用层的话，单个 class 在 System 6 和 7 里几乎都能覆盖，但会输给 Drawing Board、Platinum 和 NeXTSTEP 里许多由 `data-era` 限定的规则。层也有另一面：没有放进层的重置样式（`* { padding: 0 }`）同样会盖过 clio.css，所以要把重置放进更靠前的层。用 Tailwind 4 时，先写明顺序：`@layer theme, base, clio, components, utilities;`。

完整列表见文档的[字体和 token](https://clio-css.aaronlau.me/typography.html)，以及 `dist/components.json` 中每个组件的 `tokens`。

### 中文、日文和韩文

在 `<html>` 或任意元素上设置 `lang`（`zh-Hant`/`zh-TW`、`zh-Hans`/`zh`、`ja`、`ko`），界面和文字就会使用该语言的字体：先用本机装了的当年点阵字体（Taipei、Beijing、Osaka、Seoul），没有就用按该字体字符集裁剪的 Fusion Pixel 12px（覆盖 Big5 93.7%、GB 2312 99.1%、JIS X 0208 99.5%、KS X 1001 97.4%），最后是当年的轮廓字体。每种语言的字体文件（176–322 kB）只在页面里出现该语言的文字时才加载。行高、行距和基线都不变：装了中文语言套件的 KanjiTalk 7.5.3 和 Mac OS 9.0，就是按西文的几何尺寸画中日韩文字的。用 `--clio-font-cjk` 可以换掉整组字体。

## 视觉预览与徽章

[![npm](https://img.shields.io/npm/v/clio.css)](https://www.npmjs.com/package/clio.css)
[![licence](https://img.shields.io/npm/l/clio.css)](LICENSE)
[![clio.min.css gzip](https://img.shields.io/badge/clio.min.css-42.9%20kB%20gzip-blue)](#安装与产物)
[![dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)

<img src="assets/eras@2x.png" width="760" alt="clio.css 在 System 6、System 7、Drawing Board、Platinum 和 NeXTSTEP 中画出的同一个窗口和警告框">

同一段 HTML 在五个年代里的样子，由 clio.css 在 Chromium 中渲染（[`tooling/readme-eras.ts`](tooling/readme-eras.ts)；1x 版本：[`assets/eras.png`](assets/eras.png)）。

## 字体

clio.css 不附带任何 Apple 字体文件。Clio 字体是像素复刻：从运行中的系统逐个字形读出来，再做成新的字体文件。字形是 Apple 的，所以字体用了别的名字。许可证和法律说明见 [THIRD-PARTY.md](THIRD-PARTY.md#fonts)。

| 字体 | 是什么 | 用在哪里 | 许可证 |
| --- | --- | --- | --- |
| Clio Sans '84 | System 6.0.8 的 Chicago 12 | System 6 和 7 的界面 | MIT（clio.css） |
| Clio Text '84（12 和 9） | System 6.0.8 的 Geneva 12 和 9 | System 6 和 7 的正文 | MIT（clio.css） |
| Clio Sans '97（+ Title、Exact、Display） | Mac OS 9.0 的 Charcoal 12；Display 按 72 点的 Charcoal 描出 | Drawing Board 和 Platinum 的界面 | MIT（clio.css） |
| Virtue 3.2.1 | Marty P. Pfeiffer 改作的 Charcoal，© [Scooter Graphics](https://www.scootergraphics.com/) | `data-clio-font="virtue"` | 经作者许可原样附带，仅限 clio.css 使用 |
| Fusion Pixel Font 12px | TakWolf 的像素字体，按语言裁剪 | 中日韩文字的替代字体 | SIL OFL 1.1 |
| ChicagoFLF | Robin Casady 复刻的 Chicago 轮廓字体 | System 6 和 7 的 `.display` 文字 | 公有领域 |
| Asap | Omnibus-Type 的无衬线轮廓字体 | Platinum 和 Drawing Board 的后备字体 | SIL OFL 1.1 |
| Clio Sans NX | Liberation Sans 2（Red Hat），子集化并改名 | NeXTSTEP 中 Helvetica 的后备字体 | SIL OFL 1.1 |

本机装了 Charcoal 时，Drawing Board 和 Platinum 会优先用它。`data-clio-font="truth"` 使用 Truth FB，需要你自己安装或加载。窗口标题和按钮文字用 **Exact** 变体，它的抗锯齿灰阶对应真实屏幕上显示的颜色；如果你改了它们的颜色，请把 `--clio-font-window-title` 或 `--clio-font-button` 设成不含 Exact 的字体组。

## 还原度

`npm run fidelity` 在 Chromium 中以 1x 渲染样本，与各年代的截图逐像素比较。以下数据摘自 [FIDELITY.md](FIDELITY.md)（2026-12-22 的运行结果）：

| 年代 | 参照 | 100.0% 相同的样本 |
| --- | --- | ---: |
| System 6 | Infinite Mac 里的 System 6.0.8（1 位） | 26/26 |
| System 7 | Infinite Mac 里的 System 7.5.3 | 30/30 |
| Drawing Board | Infinite Mac 里的 Mac OS 8.5 + 8.5b6 主题 | 59/61 |
| Platinum | Infinite Mac 里的 Mac OS 9.0 | 61/61 |
| Platinum | GUIdebook 的 Mac OS 9.0 截图 | 7/7 |
| NeXTSTEP | Infinite Mac 里的 NeXTStep 3.0 | 41/41 |

Drawing Board 中两个不到 100% 的样本是打开的弹出菜单（97.3%），它的文字是叠在纸面上抗锯齿的。NeXTSTEP 用 3.0 测量，因为 Infinite Mac 没有 3.3。同一个文件里还有 WebKit、Firefox、2x 和 3x 的结果（共比较 231 个样本）。其中五个 `nx-ais6-*` 样本比较的是 AI System 6 自己画的图块，检查的是两者是否一致，不是还原度，所以上表没有计入。那次运行没有比较三个中日韩样本：运行的机器上没有它们的截图。

### 你自己能检查什么

截图是 Apple 的像素，所以不放在这个仓库里。仓库里提交的是 [`test/fidelity-digests.json`](test/fidelity-digests.json)：每个样本参照截图的 SHA-256（比较时转成 1 位的就先转成 1 位，遮罩掉的像素不计入）。234 个样本中有 225 个可以公开检查：

```bash
git clone https://github.com/surfine/clio.css && cd clio.css
npm ci && npx playwright install chromium
npm run fidelity:public    # 渲染每个样本，与它的摘要比较
```

摘要只能证明“完全相同”或“不完全相同”，给不出中间值，所以只覆盖完整运行中 100% 相同的样本。它覆盖不到的 9 个（摘要文件里写了各自的原因）是：两个 Drawing Board 弹出菜单（97.3%）、三个中日韩样本（生成摘要的机器上没有它们的截图），以及四个 `nx-ais6-*` 样本（比较的是 AI System 6 自己画的图块，检查一致性而不是还原度）。百分比、差异图、2x/3x 运行和参照截图本身，需要 `npm run fidelity` 和作者私有的 AI System 6 代码。

像素比为整数（2x、3x）时，图像按最近邻放大，每个 Mac 像素变成一个实心方块；像素比为小数时保留浏览器的平滑处理。

### 当年没有的东西

当年系统里没有的东西，做的是改编而不是模仿，并在 EVIDENCE.md 中标为**改编**：键盘焦点框；`pointer: coarse` 下更大的控件（标题栏按钮的点击范围是 45px，图像仍是 11px）；停用状态用纯灰而不是抖动点阵；强制颜色模式下用系统控件；无效输入框的外框；NeXTSTEP 以外的竖直滑块；从右到左排列的菜单；打印时保留每个控件的状态。转圈箭头、菜单闪烁、缩放矩形和插入点闪烁都遵循 `prefers-reduced-motion`。

在 iPhone 上，点进字号小于 16px 的输入框时，Safari 会放大页面，而这些年代的文字是 12px。如果页面不该放大，请给输入框设更大的 `--clio-font-size`。

## 版本和维护

**只维护 2.x**（自 2026-11-27 起）。2.0 的 CSS 规则与 1.1.1 完全相同（`npm run verify` 对照 1.1.1 的 tarball 检查），所以从 1.x 升级渲染结果不变；1.x 曾在 2026-11-18 宣布为经典长期版本，今后不再发布。2.x 从 2.0.1 起至少维护 12 个月。

在 2.x 内保持兼容的有：`components.json` 中的选择器和别名；每个 `--clio-*` 名称及其含义（数值可能因测量更正而改变，会连同证据行记在 CHANGELOG 中）；每个组件的 HTML；`dist/` 文件路径和 `exports` 键，它们的规则只会以记录在案的修复方式改变；`clio.css/contract` 和 `clio.css/tokens/<era>.json` 的结构；`window.clio` 的键和类型。不承诺的有：更准确的测量所更正的数值、clio.js 的内部实现、文档网站和工具。组件包承诺它们输出的 DOM（就是 `components.json` 中的 HTML），其他方面只遵循语义化版本：组件名和 props 可能在次版本中改变，并在 CHANGELOG 中注明。每个不是直接测量得到的数值，都在 [EVIDENCE.md](EVIDENCE.md) 中标为推断或改编，并写明原因。

## 浏览器支持

当前版本的 Chrome、Edge、Safari 和 Firefox。用到了 `:where()`、`:has()` 和自定义属性。样式表画的滚动条部件需要 `::-webkit-scrollbar`（Chromium 和 Safari）；Firefox 只有当年的颜色，加载 clio.js 后才有完整的滚动条。

## 参与贡献

```bash
npm install
npm run build      # 从 packages/core/src 生成 dist/、docs/、llms.txt、EVIDENCE.md
npm test           # 构建 + 静态检查
npm run fidelity:public   # 与已提交的摘要做像素比对
npm run verify     # 发布前检查：全新克隆、打包、基准、文档、链接
npm run fidelity   # 完整像素比对（需要作者的 AI System 6 代码）
```

用 AI 工具做的提交，会在 `Assisted-by:` 尾注里写明，格式与 Fedora 的 AI 政策相同。每个新增或修改的数值都需要一行证据，并如实标明状态，见 [AGENTS.md](AGENTS.md)。范围是固定的：经典 Mac OS 和 NeXTSTEP，不加新年代（Mac OS X 是另一个项目 clio.wasm）。各年代是怎么测量的：[dev/LESSONS.md](dev/LESSONS.md)。`node tooling/readme-eras.ts` 会重新生成 README 的配图。

## 许可证

MIT，见 [LICENSE](LICENSE)。附带的字体、图像及其许可证列在 [THIRD-PARTY.md](THIRD-PARTY.md) 中。

clio.css 与 Apple Inc. 没有关联，也未获其认可。Macintosh、Mac OS、Chicago、Geneva 和 Charcoal 是 Apple Inc. 的商标，这里提到它们只是为了说明复刻的是哪些年代。
