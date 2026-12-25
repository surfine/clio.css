// 简体中文：只翻译说明文字。选择器、标记、token 名称和证据表各行保持英文原样。
import type { Text } from "./types.ts";

export const zhHans: Text = {
  title: "clio.css：用 CSS 画出 Classic Mac OS 和 NeXTSTEP（System 6、System 7、Drawing Board、Mac OS 9 Platinum、NeXTSTEP 3.3）",
  description:
    "用 CSS 画出 Classic Mac OS 和 NeXTSTEP：System 6、System 7、Drawing Board、Mac OS 9 Platinum 和 NeXTSTEP 3.3 的窗口、菜单和控件，数值取自当年系统的真实像素。MIT 许可。",
  pageTitle: (name) => `${name} — clio.css`,
  pageDescription: (name, summary) => `clio.css 的 ${name} 组件，可用于 System 6、System 7、Drawing Board、Mac OS 9 Platinum 和 NeXTSTEP 五个年代。${summary}`,
  ogAlt: "用 clio.css 画出的 System 6 窗口和 Mac OS 9 Platinum 窗口",
  skip: "跳到正文",
  menu: { home: "首页", readMe: "请先阅读", installer: "安装器", evidence: "证据规则", retro: "给 1990 年代的浏览器", find: "查找…", about: "关于 clio.css…" },
  groups: {
    windows: { menu: "窗口", title: "窗口与桌面" },
    controls: { menu: "控件", title: "控件" },
    lists: { menu: "列表", title: "列表与文字" },
  },
  contents: "目录",
  components: "组件",
  era: "年代：",
  eraSlide: "拖动滑块，从 System 6 变到 Platinum：",
  copy: "拷贝",
  copied: "已拷贝",
  copyHtml: "拷贝 HTML",
  example: "示例：",
  readMe: {
    title: "clio.css 请先阅读",
    lede: (
      <>
        clio.css 在普通的 HTML 元素上画出 Classic Mac OS 和 NeXTSTEP 的窗口、菜单和控件。它有五个年代：<strong>System 6</strong>、<strong>System 7</strong>、Mac OS 8.5
        里后来被撤下的 <strong>Drawing Board</strong> 主题、<strong>Mac OS 9 Platinum</strong> 和 <strong>NeXTSTEP 3.3</strong>。
      </>
    ),
    packageTitle: "包里有什么",
    packageItems: (n) => [
      <>{n.components} 个组件。每个组件有一页，上面有能操作的示例、它的标记、token 和证据。</>,
      <>
        {n.rows} 个数值，每个都注明来源：{n.measured} 个取自当年系统的真实像素，{n.inferred} 个是推断，{n.adapted} 个为网页做了调整，{n["third-party"]} 个来自第三方。
      </>,
      <>
        只用 CSS 和小幅 SVG。<code>clio.js</code> 可以不装；装了以后，按住控件、对话框里的 Return 和 Esc、滚动块大小固定的滚动条都会照当年的方式工作。
      </>,
      <>
        每个数值都是一个 <code>--clio-*</code> 自定义属性。用 <code>layer(clio)</code> 导入 clio.css，你自己的类名在每个年代都优先。
      </>,
      <>不含截图、图标和 Apple 字体。MIT 许可。</>,
    ],
    erasTitle: "年代",
    erasHead: ["年代", "data-era", "测量自", "年份"],
    erasDefault: "默认",
    erasOwnFile: "单独一个文件",
    measuredFrom: {
      system6: "System 6.0.8",
      nextstep: "NeXTStep 3.0，用来还原 NeXTSTEP 3.3 的外观",
      system7: "System 7.5.3",
      drawingboard: "装了 8.5b6 版 Drawing Board 主题的 Mac OS 8.5",
      platinum: "Mac OS 9.0",
    },
    erasNote: (
      <>
        把 <code>data-era</code> 写在 <code>{"<html>"}</code> 或任何元素上，它里面的内容就换成那个年代。NeXTSTEP 是单独的文件 <code>clio.nextstep.css</code>。
      </>
    ),
    systemCss: (
      <>
        原来用 system.css？它的标记不用改：<code>.window</code>、带 <code>button.close</code> 和 <code>button.resize</code> 的 <code>.title-bar</code>、
        <code>.details-bar</code>、<code>.window-pane</code>、<code>.btn</code>、<code>.btn-default</code>、<code>.standard-dialog</code>、<code>.modal-dialog</code>、
        <code>.alert-box</code>、<code>.field-row</code>，以及 <code>role="menu-bar"</code> 的菜单。
      </>
    ),
    agents: ({ root }) => (
      <>
        给 AI 代理：<a href={`${root}llms.txt`}>llms.txt</a>（摘要和链接）、<a href={`${root}llms-full.txt`}>llms-full.txt</a>（每个组件的标记和完整样式表）和{" "}
        <a href={`${root}components.json`}>components.json</a>（每个组件的选择器、token、标记和证据）。这三个文件是英文的。
      </>
    ),
  },
  installer: {
    title: "安装器",
    mode: "安装：",
    easy: "简易安装",
    custom: "自定安装",
    options: "自定安装",
    use: "用法：",
    uses: { html: "样式表链接", esm: "ES 模块，配合打包工具", preact: "Preact 组件", react: "React 组件" },
    sheet: "年代：",
    sheets: {
      all: "Mac OS 的四个年代",
      system6: "只要 System 6",
      system7: "只要 System 7",
      drawingboard: "只要 Drawing Board",
      platinum: "只要 Platinum",
      nextstep: "NeXTSTEP 3.3",
    },
    js: "clio.js：按住控件、对话框里的 Return 和 Esc、滚动条",
    easyNote: (
      <>
        简易安装只有一行，放进页面的 <code>{"<head>"}</code>。不设 <code>data-era</code> 时，页面画的是 System 6。
      </>
    ),
    filesNote: (
      <>
        <code>clio.system6.css</code>、<code>clio.system7.css</code>、<code>clio.drawingboard.css</code> 和 <code>clio.platinum.css</code> 各自只含一个年代。字体和图片从样式表旁边的{" "}
        <code>dist/fonts/</code> 和 <code>dist/art/</code> 加载，所以要把整个 <code>dist</code> 文件夹一起放上服务器。CDN 上已经是这样。
      </>
    ),
  },
  policy: {
    title: "证据规则",
    body: ({ repo }) => (
      <>
        <p>
          这些数值来自 <a href="https://github.com/surfine/AI-System-6">AI System 6</a>。它是一个写作桌面，重做了这几个年代的界面，并拿真实屏幕来核对：System 6.0.8、System
          7.5.3 和 Mac OS 8.5（装了 8.5b6 版 Drawing Board 主题）在 Infinite Mac 模拟器里测量，Mac OS 9.0 在 Infinite Mac 里测量，并参照 GUIdebook 的截图。每个数值带四种标签之一：
        </p>
        <ul>
          <li>
            <span class="status status-measured">实测</span> 从当年系统的真实像素读出。
          </li>
          <li>
            <span class="status status-inferred">推断</span> 根据文档或行为推出，还没有测量。
          </li>
          <li>
            <span class="status status-adapted">调整</span> 为网页特意做的改动：触控尺寸、键盘焦点、对比度。
          </li>
          <li>
            <span class="status status-third-party">第三方</span> 来自注明名称和许可的项目的图片或字体。
          </li>
        </ul>
        <p>
          clio.css 不含截图、图标、标志和 Apple 字体，截图只用作证据。System 7、Mac OS 9 和 Drawing Board 的小控件部件（方框、箭头、复选框、标签页两端）由脚本按实测像素或主题自带的资源逐像素重画，并在证据里注明；大幅纹理没有复制。完整的表在{" "}
          <a href={`${repo}/blob/main/EVIDENCE.md`}>EVIDENCE.md</a>（英文）。
        </p>
      </>
    ),
  },
  status: { measured: "实测", inferred: "推断", adapted: "调整", "third-party": "第三方" },
  about: {
    title: "关于 clio.css",
    version: (v) => `版本 ${v}`,
    body: ({ repo }) => (
      <>
        <p>
          作者：<a href="https://aaronlau.me/">Aaron Lau</a>。MIT 许可。<a href={repo}>源代码在 GitHub</a>。
        </p>
        <p>
          字体：Clio Sans '84、Clio Text '84 和 Clio Sans '97 是按实测点阵新做的字体。ChicagoFLF 的作者是 Robin Casady（公有领域）。Asap 的作者是 Omnibus-Type，Clio Sans NX 取自
          Liberation Sans 2，Clio Pixel 取自 TakWolf 的 Fusion Pixel Font，这三种都用 SIL Open Font License 1.1。详情见{" "}
          <a href={`${repo}/blob/main/THIRD-PARTY.md`}>THIRD-PARTY.md</a>（英文）。
        </p>
        <p>本项目与 Apple Inc. 没有关联，也未获其认可。Macintosh、Mac OS 和 Chicago 是 Apple Inc. 的商标，这里提到它们只为说明所还原的年代。</p>
      </>
    ),
    ok: "好",
  },
  info: {
    title: (name) => `${name} 简介`,
    selectors: "选择器",
    tokens: "Token",
    tokenHead: ["Token", "当前年代的值"],
    accessibility: "无障碍",
    aliasesLead: "也接受：",
    aliases: (kit, codes) => (
      <>
        {kit} 的标记（{codes}）
      </>
    ),
    evidence: (n) => `证据（${n}）`,
    caption: "每个数值的来源（英文）",
    head: ["年代", "数值", "状态", "来源"],
  },
  compare: "Mac OS 四个年代并排对照",
  find: {
    title: "查找",
    label: "查找：",
    hint: "输入组件、选择器、token 或数值。索引是英文的，请用英文查找。",
    none: "没有找到。",
    failed: "索引没有载入。",
    done: "完成",
    kinds: { component: "组件", token: "Token", evidence: "证据" },
  },
  untranslated: "〔未翻译〕",
  prose: {
    window: {
      summary: "文稿窗口：边框、带关闭框和缩放框的标题栏（Platinum 还有 WindowShade 框）、可选的详情栏和可滚动的窗格。System 7 给边框和标题栏加了颜色。",
      accessibility: "给每个框加 aria-label（Close、Zoom、Collapse）。标题是真正的标题元素，级别按你的页面来定（全屏应用的窗口用 h1）。按钮保留看得见的焦点环。在触屏上，每个框的可点范围是 45px，图案仍是 11px。",
      variants: [
        { name: "非活跃窗口", note: "后台窗口保留标题，但条纹和各个框都抹掉。" },
        { name: "带 WindowShade 框", note: "Platinum 把折叠框画在最右边。System 6 没有这个框，所以在那里它不显示。" },
        { name: "标题里带图标", note: "标题开头的 <img alt=\"\"> 画成 16px 见方，和 Mac OS 8 和 9 的 Finder 画文件夹窗口的图标一样。" },
      ],
    },
    menu: {
      summary: "屏幕顶部的菜单栏和它的下拉菜单：菜单项、键盘快捷键、勾号、分隔线、停用的项目和子菜单。",
      accessibility: "用 role=menubar、role=menu 和 role=menuitem，并在菜单标题上加 aria-haspopup 和 aria-expanded。标题的 aria-expanded=true、它的 <li> 带 open 类，或焦点在菜单里时，菜单都是打开的，所以不用脚本也能用键盘操作。用方向键在项目之间移动，要由你的脚本来做。",
    },
    button: {
      summary: "按钮、带外环的默认按钮、按下状态和停用状态。作用于 <button>、.btn 和 input 按钮。",
      accessibility: "指针悬停不会改变按钮的样子：只有按下指针、空格键或 Enter 才算按下。键盘焦点画一圈虚线框（System 6）或 2px 的 #6666cc 环（Platinum），和默认按钮的外环分开。",
    },
    checkbox: {
      summary: "画在原生 <input type=checkbox> 上的复选框，不需要额外的 label 标记。",
      accessibility: "它是原生 input，所以键盘、表单和屏幕阅读器的行为都由浏览器负责。在强制颜色模式下，控件改回系统自己的画法。",
    },
    radio: {
      summary: "画在原生 <input type=radio> 上的单选按钮。",
      accessibility: "原生 input。把同一组单选按钮放进带 legend 的 fieldset，并用同一个 name。",
    },
    "text-field": { summary: "单行输入框和 <textarea>。", accessibility: "键盘焦点除了显示插入点，还会在输入框外画一圈环。" },
    select: {
      summary: "把 <select> 画成那个年代的弹出式菜单；<select multiple> 或 size 大于 1 时画成列表框。",
      accessibility: "原生 <select>：键盘焦点一直在它身上，屏幕阅读器读的也是它。由 clio.js 画出展开的菜单时，菜单对辅助技术隐藏，方向键、Home、End、Return、空格键和 Esc 都能用。",
    },
    listbox: {
      summary: "可滚动的列表，可以选中一行或多行，和“打开”对话框里的一样。",
      accessibility: "用 role=listbox 和 role=option，并加 aria-selected。焦点的移动由你的脚本来做（roving tabindex）。",
    },
    scrollbar: {
      summary: "那个年代的滚动条，画在 clio.css 管的每个滚动区域上，也可以用 .clio-scroll 加到任何元素上，或用 <html class=\"clio-scrollbars\"> 加到整个页面上。",
      accessibility: "原生滚动不受影响：滚轮、键盘和触控照常滚动。",
    },
    dialog: {
      summary: "模态对话框的边框、带图标的警告框布局，以及带阴影的简单方框。",
      accessibility: "把这些类加在原生 <dialog> 上，并用 showModal() 打开，就有焦点限制和 Escape 键；用 aria-labelledby 给它命名。",
      variants: [{ name: "简单方框", note: "带阴影的方框，用于没有自己边框的信息。" }],
    },
    fieldset: { summary: "带 <legend> 的 <fieldset>，用来给控件分组。", accessibility: "fieldset 的 legend 会把这一组的名称告诉屏幕阅读器。" },
    progress: { summary: "把原生 <progress> 元素画成那个年代的进度条。", accessibility: "原生 <progress>。给它加上 label 或 aria-label。" },
    tabs: {
      summary: "面板上方的一排标签页。Platinum 原本就有；System 6 没有标签页控件，这里是调整出来的。",
      accessibility: "用 role=tablist、带 aria-selected 和 aria-controls 的 role=tab，以及 role=tabpanel。切换面板由你的脚本或框架来做；在 tablist 上加 data-clio-tabs，就交给 clio.js：点一下带 aria-controls 的标签页会显示它的面板，方向键、Home 和 End 在标签页之间移动。",
      variants: [{ name: "由 clio.js 切换面板", note: "在 tablist 上加 data-clio-tabs，clio.js 就会切换面板：每个标签页用 aria-controls 指明自己的面板。标签页由框架管理时，不要加。" }],
    },
    "control-strip": {
      summary: "System 7.5 到 Mac OS 9 的 Control Strip：带菜单三角的模块按钮、滚动箭头，以及把它收起来的拉柄。标记和 AI System 6 的一致。",
      accessibility: "在 .control-strip-modules 上用 role=toolbar，并加 aria-label。每个模块和箭头都是带 aria-label 的 <button>。会打开菜单的模块要带 aria-haspopup=\"menu\" 和 aria-expanded。没有内容可滚动时，停用滚动箭头。收起（.is-collapsed）和定位由你的脚本来做。",
      variants: [{ name: "收起", note: "加上 .is-collapsed 后只显示拉柄。" }],
    },
    desktop: {
      summary: "桌面图案和带名称标签的桌面图标。图标图片请自备，clio.css 不含 Apple 的图标。",
      accessibility: "把每个图标做成 <button>（或给它 role=button 和 tabindex=0），用它的名称当标签。",
    },
    disclosure: {
      summary: "显示或隐藏列表、对话框详情的三角。<details> 的 summary 也会用它。",
      accessibility: "用带 aria-expanded 和 aria-controls 的 <button>，或用 <details>/<summary>；后者键盘和屏幕阅读器本来就认识。",
    },
    "list-view": {
      summary: "Finder 的列表视图：栏标题（标出排序的那一栏），以及一行行的名称和详情。",
      accessibility: "它是真正的 <table>：给排序的栏标题加 aria-sort，表头保留 scope；显示三角按钮需要标签。如果行可以选中，<tr> 上的 aria-selected 要求表格带 role=\"grid\"（选择的移动由你的脚本负责）；大纲的层级由 --clio-level 画出，由 role=\"treegrid\" 和 aria-level 告诉读屏软件。",
      variants: [{ name: "选中一行的大纲", note: "名称放在 <span class=\"name\"> 里，这样选中的行只点亮名称，和 Finder 一样。在行上写 --clio-level，名称就往里缩；三角都留在同一列。" }],
    },
    slider: {
      summary: "把 <input type=range> 画成 Appearance 滑块，可以加刻度。",
      accessibility: "原生 range input。给它加标签；只看数字意思不清楚时，用 aria-valuetext 说明数值。",
    },
    "little-arrows": { summary: "数字或时钟栏旁边的一对上下箭头。", accessibility: "两个带标签的真正按钮。栏本身要保持可以编辑，并读出新的数值。" },
    "bevel-button": {
      summary: "方形的斜面按钮，放图标或短标签：可以是普通按钮、开关（aria-pressed）或菜单（menu 类）。",
      accessibility: "真正的按钮。只有图标的要加标签；菜单式的斜面按钮需要 aria-haspopup 和 aria-expanded。",
    },
    "chasing-arrows": {
      summary: "不定时长的进度指示器：两个箭头绕着圆圈互相追逐。",
      accessibility: "给它 role=status 和一个说明正在做什么的标签。在 prefers-reduced-motion 下它静止不动。",
    },
    "help-button": { summary: "对话框左下角带帮助图标的方形按钮。", accessibility: "aria-label=\"Help\"。它应该打开关于这个对话框的帮助。" },
    "image-well": { summary: "放图片或图标的凹槽。", accessibility: "用 alt 文字描述图片。能接受拖放的凹槽，需要另有用键盘完成的办法。" },
    balloon: {
      summary: "气球帮助：一个白色气球，尾巴指向它说明的东西。",
      accessibility: "role=tooltip，由它说明的元素用 aria-describedby 指向它。除了悬停，获得焦点时也要显示。",
    },
    "rounded-window": {
      summary: "桌面附件的窗口（rDocProc）：圆角加黑色标题栏，Classic 各个年代的计算器都这样画。",
      accessibility: "给关闭框加标签（aria-label=\"Close\"），标题保持为真正的标题元素。圆角是遮罩：内容要离它 6px。",
    },
    "side-utility-window": {
      summary: "标题栏竖在左侧的浮动窗口（kWindowFloatSide*）：关闭框在顶端，折叠框在底端。",
      accessibility: "标题不画出来，但留在标记里给辅助技术用；两个框都要加标签。",
    },
    placard: {
      summary: "窗口底部、水平滚动条旁边的一条带框小栏，用来显示状态或放一个小控件。",
      accessibility: "会变化的状态栏是实时区域（role=status）；能执行操作的写成 <button class=\"placard\">。",
    },
    "split-bar": {
      summary: "垂直滚动条上方把窗口分成几个窗格的分割条，以及两个窗格之间的分割线。",
      accessibility: "role=separator。如果你的脚本允许移动它，要让它能获得焦点，并支持 aria-valuenow 和方向键；clio.css 只负责画。",
    },
    browser: {
      summary: "NeXTSTEP 的分栏浏览器：几个列表并排，还能往下一层走的项目带箭头。只有 NeXTSTEP 有（clio.nextstep.css）。",
      accessibility: "每一栏是一个 listbox。用 aria-selected 标出选中的项目，给有下一层的项目加 aria-haspopup 或 branch 类。用方向键在各栏之间移动，要由你的脚本来做。",
    },
    "pull-down": {
      summary: "打开一列命令的按钮，它的标题不变。只有 NeXTSTEP 有。",
      accessibility: "一个 <button class=\"pull-down\" aria-haspopup=\"menu\" aria-expanded=\"false\">，打开一个 role=menu 的列表。",
    },
    dock: {
      summary: "屏幕右边一列 64px 的应用程序方块；停在上面但没有运行的应用程序显示三个点。只有 NeXTSTEP 有。",
      accessibility: "一列按钮，标签是应用程序的名称；在标签里说明它是否在运行。",
    },
    miniwindow: {
      summary: "NeXTSTEP 桌面上 64x64 的最小化窗口方块，带有黑色标题条和图标。只有 NeXTSTEP 有。",
      accessibility: "用 aria-label 标出最小化的文稿或窗口名称；如果点击可恢复窗口，请使用 <button> 或 role=button。",
    },
    "color-well": {
      summary: "带斜面边框的颜色井按钮，在凹槽中显示所选颜色并打开颜色面板。只有 NeXTSTEP 有。",
      accessibility: "真正的 <button class=\"color-well\" aria-label=\"...\">；处于取色激活状态时切换 aria-pressed=\"true\"。",
    },
    form: {
      summary: "NeXTSTEP 的 NSForm 表单矩阵：右对齐加粗标签搭配凹陷文本输入框。只有 NeXTSTEP 有。",
      accessibility: "在 .form 中用 <label for=\"...\"> 与对应的 <input id=\"...\"> 配对。",
    },
    shelf: {
      summary: "NeXTSTEP File Viewer 窗口顶部的凹陷托盘，用来固定常用文件夹和磁盘图标。只有 NeXTSTEP 有。",
      accessibility: "给托盘加上 aria-label（如 \"Shelf\"），内部使用 <button class=\"icon\"> 或 <figure class=\"icon\">。",
    },
    "nav-dialog": {
      summary: "Navigation Services 的打开和存储对话框（Mac OS 8.5–9）：位置弹出菜单和“快捷方式”“个人收藏”“最近使用”按钮、文件列表，以及帮助、取消和打开按钮。",
      accessibility: "用原生 <dialog class=\"window movable-modal nav-dialog\"> 并以 showModal() 打开，aria-labelledby 指向标题。为位置弹出菜单和每个只有图标的斜面按钮加上标签。",
      variants: [{ name: "存储", note: "存储对话框在列表下方加了“名称”栏。没有截图：它的布局沿用打开对话框。" }],
    },
    "standard-file": {
      summary: "Standard File 的打开和存储对话框（System 6 和 7）：文件列表上方的文件夹弹出菜单、磁盘名称、推出、桌面（System 6 叫驱动器）、取消，以及打开或存储；存储对话框多了提示文字和名称栏。",
      accessibility: "用原生 <dialog class=\"modal-dialog standard-file\"> 并以 showModal() 打开，加上 aria-label（Standard File 的对话框没有标题）。为文件夹弹出菜单和文件列表加上标签；对话框打不开的文件标上 aria-disabled=\"true\"，选中的标上 aria-selected=\"true\"。标记里把取消放在默认按钮前面：System 6 先显示默认按钮，System 7 先显示取消。",
      variants: [{ name: "存储", note: "较短的列表下方有提示文字和名称栏。“新建”（新建文件夹，System 7.5）和栏下方的选项可以省略。" }],
    },
    "combo-box": {
      summary: "Mac OS 8/9 Appearance Manager 的可编辑组合框：文本输入框右侧附带弹出箭头按钮。",
      accessibility: "使用 role=\"combobox\" 或为 <input> 加标签，并为右侧箭头 <button> 加上 aria-label 和 aria-expanded。",
    },
    typography: {
      summary: "字体、调色板，以及每一个可以覆盖的 --clio-* 自定义属性。",
      accessibility: "正文和控件文字与底色的对比度至少 4.5:1，NeXTSTEP 工作区里的图标名称例外（约 3:1）。停用的文字保留 Mac 当年的灰色，在 Drawing Board 里可低至 1.6:1；如果需要让人看清，就调整 --clio-disabled。",
    },
  },
};
