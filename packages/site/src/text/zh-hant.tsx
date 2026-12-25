// 繁體中文（台灣用語）：只翻譯說明文字。選擇器、標記、token 名稱和證據表各列保持英文原樣。
import type { Text } from "./types.ts";

export const zhHant: Text = {
  title: "clio.css：用 CSS 畫出 Classic Mac OS 和 NeXTSTEP（System 6、System 7、Drawing Board、Mac OS 9 Platinum、NeXTSTEP 3.3）",
  description:
    "用 CSS 畫出 Classic Mac OS 和 NeXTSTEP：System 6、System 7、Drawing Board、Mac OS 9 Platinum 和 NeXTSTEP 3.3 的視窗、選單和控制項，數值取自當年系統的真實像素。MIT 授權。",
  pageTitle: (name) => `${name} — clio.css`,
  pageDescription: (name, summary) => `clio.css 的 ${name} 元件，可用於 System 6、System 7、Drawing Board、Mac OS 9 Platinum 和 NeXTSTEP 五個年代。${summary}`,
  ogAlt: "用 clio.css 畫出的 System 6 視窗和 Mac OS 9 Platinum 視窗",
  skip: "跳到正文",
  menu: { home: "首頁", readMe: "請先閱讀", installer: "安裝程式", evidence: "證據規則", retro: "給 1990 年代的瀏覽器", find: "尋找…", about: "關於 clio.css…" },
  groups: {
    windows: { menu: "視窗", title: "視窗與桌面" },
    controls: { menu: "控制項", title: "控制項" },
    lists: { menu: "列表", title: "列表與文字" },
  },
  contents: "目錄",
  components: "元件",
  era: "年代：",
  eraSlide: "拖動滑桿，從 System 6 變到 Platinum：",
  copy: "拷貝",
  copied: "已拷貝",
  copyHtml: "拷貝 HTML",
  example: "範例：",
  readMe: {
    title: "clio.css 請先閱讀",
    lede: (
      <>
        clio.css 在一般的 HTML 元素上畫出 Classic Mac OS 和 NeXTSTEP 的視窗、選單和控制項。它有五個年代：<strong>System 6</strong>、<strong>System 7</strong>、Mac OS 8.5
        裡後來被撤下的 <strong>Drawing Board</strong> 主題、<strong>Mac OS 9 Platinum</strong> 和 <strong>NeXTSTEP 3.3</strong>。
      </>
    ),
    packageTitle: "套件裡有什麼",
    packageItems: (n) => [
      <>{n.components} 個元件。每個元件有一頁，上面有可以操作的範例、它的標記、token 和證據。</>,
      <>
        {n.rows} 個數值，每個都註明來源：{n.measured} 個取自當年系統的真實像素，{n.inferred} 個是推斷，{n.adapted} 個為網頁做了調整，{n["third-party"]} 個來自第三方。
      </>,
      <>
        只用 CSS 和小幅 SVG。<code>clio.js</code> 可以不裝；裝了以後，按住控制項、對話框裡的 Return 和 Esc、捲動方塊大小固定的捲軸都會照當年的方式運作。
      </>,
      <>
        每個數值都是一個 <code>--clio-*</code> 自訂屬性。用 <code>layer(clio)</code> 匯入 clio.css，你自己的類別在每個年代都優先。
      </>,
      <>不含截圖、圖像和 Apple 字體。MIT 授權。</>,
    ],
    erasTitle: "年代",
    erasHead: ["年代", "data-era", "測量自", "年份"],
    erasDefault: "預設",
    erasOwnFile: "獨立一個檔案",
    measuredFrom: {
      system6: "System 6.0.8",
      nextstep: "NeXTStep 3.0，用來還原 NeXTSTEP 3.3 的外觀",
      system7: "System 7.5.3",
      drawingboard: "裝了 8.5b6 版 Drawing Board 主題的 Mac OS 8.5",
      platinum: "Mac OS 9.0",
    },
    erasNote: (
      <>
        把 <code>data-era</code> 寫在 <code>{"<html>"}</code> 或任何元素上，它裡面的內容就換成那個年代。NeXTSTEP 是獨立的檔案 <code>clio.nextstep.css</code>。
      </>
    ),
    systemCss: (
      <>
        原本用 system.css？它的標記不用改：<code>.window</code>、帶 <code>button.close</code> 和 <code>button.resize</code> 的 <code>.title-bar</code>、
        <code>.details-bar</code>、<code>.window-pane</code>、<code>.btn</code>、<code>.btn-default</code>、<code>.standard-dialog</code>、<code>.modal-dialog</code>、
        <code>.alert-box</code>、<code>.field-row</code>，以及 <code>role="menu-bar"</code> 的選單。
      </>
    ),
    agents: ({ root }) => (
      <>
        給 AI 代理：<a href={`${root}llms.txt`}>llms.txt</a>（摘要和連結）、<a href={`${root}llms-full.txt`}>llms-full.txt</a>（每個元件的標記和完整樣式表）和{" "}
        <a href={`${root}components.json`}>components.json</a>（每個元件的選擇器、token、標記和證據）。這三個檔案是英文的。
      </>
    ),
  },
  installer: {
    title: "安裝程式",
    mode: "安裝：",
    easy: "簡易安裝",
    custom: "自定安裝",
    options: "自定安裝",
    use: "用法：",
    uses: { html: "樣式表連結", esm: "ES 模組，搭配打包工具", preact: "Preact 元件", react: "React 元件" },
    sheet: "年代：",
    sheets: {
      all: "Mac OS 的四個年代",
      system6: "只要 System 6",
      system7: "只要 System 7",
      drawingboard: "只要 Drawing Board",
      platinum: "只要 Platinum",
      nextstep: "NeXTSTEP 3.3",
    },
    js: "clio.js：按住控制項、對話框裡的 Return 和 Esc、捲軸",
    easyNote: (
      <>
        簡易安裝只有一行，放進頁面的 <code>{"<head>"}</code>。不設 <code>data-era</code> 時，頁面畫的是 System 6。
      </>
    ),
    filesNote: (
      <>
        <code>clio.system6.css</code>、<code>clio.system7.css</code>、<code>clio.drawingboard.css</code> 和 <code>clio.platinum.css</code> 各自只含一個年代。字體和圖片從樣式表旁邊的{" "}
        <code>dist/fonts/</code> 和 <code>dist/art/</code> 載入，所以要把整個 <code>dist</code> 檔案夾一起放上伺服器。CDN 上已經是這樣。
      </>
    ),
  },
  policy: {
    title: "證據規則",
    body: ({ repo }) => (
      <>
        <p>
          這些數值來自 <a href="https://github.com/surfine/AI-System-6">AI System 6</a>。它是一個寫作桌面，重做了這幾個年代的介面，並拿真實螢幕來核對：System 6.0.8、System
          7.5.3 和 Mac OS 8.5（裝了 8.5b6 版 Drawing Board 主題）在 Infinite Mac 模擬器裡測量，Mac OS 9.0 在 Infinite Mac 裡測量，並參照 GUIdebook 的截圖。每個數值帶四種標籤之一：
        </p>
        <ul>
          <li>
            <span class="status status-measured">實測</span> 從當年系統的真實像素讀出。
          </li>
          <li>
            <span class="status status-inferred">推斷</span> 根據文件或行為推出，還沒有測量。
          </li>
          <li>
            <span class="status status-adapted">調整</span> 為網頁特意做的改動：觸控尺寸、鍵盤焦點、對比。
          </li>
          <li>
            <span class="status status-third-party">第三方</span> 來自註明名稱和授權的專案的圖片或字體。
          </li>
        </ul>
        <p>
          clio.css 不含截圖、圖像、標誌和 Apple 字體，截圖只當作證據。System 7、Mac OS 9 和 Drawing Board 的小型控制項零件（方塊、箭頭、核取方塊、標籤頁兩端）由腳本依實測像素或主題自帶的資源逐像素重畫，並在證據裡註明；大幅紋理沒有複製。完整的表在{" "}
          <a href={`${repo}/blob/main/EVIDENCE.md`}>EVIDENCE.md</a>（英文）。
        </p>
      </>
    ),
  },
  status: { measured: "實測", inferred: "推斷", adapted: "調整", "third-party": "第三方" },
  about: {
    title: "關於 clio.css",
    version: (v) => `版本 ${v}`,
    body: ({ repo }) => (
      <>
        <p>
          作者：<a href="https://aaronlau.me/">Aaron Lau</a>。MIT 授權。<a href={repo}>原始碼在 GitHub</a>。
        </p>
        <p>
          字體：Clio Sans '84、Clio Text '84 和 Clio Sans '97 是依實測點陣新做的字體。ChicagoFLF 的作者是 Robin Casady（公有領域）。Asap 的作者是 Omnibus-Type，Clio Sans NX 取自
          Liberation Sans 2，Clio Pixel 取自 TakWolf 的 Fusion Pixel Font，這三種都採用 SIL Open Font License 1.1。詳情見{" "}
          <a href={`${repo}/blob/main/THIRD-PARTY.md`}>THIRD-PARTY.md</a>（英文）。
        </p>
        <p>本專案與 Apple Inc. 沒有關聯，也未獲其認可。Macintosh、Mac OS 和 Chicago 是 Apple Inc. 的商標，這裡提到它們只為說明所還原的年代。</p>
      </>
    ),
    ok: "好",
  },
  info: {
    title: (name) => `${name} 簡介`,
    selectors: "選擇器",
    tokens: "Token",
    tokenHead: ["Token", "目前年代的值"],
    accessibility: "無障礙",
    aliasesLead: "也接受：",
    aliases: (kit, codes) => (
      <>
        {kit} 的標記（{codes}）
      </>
    ),
    evidence: (n) => `證據（${n}）`,
    caption: "每個數值的來源（英文）",
    head: ["年代", "數值", "狀態", "來源"],
  },
  compare: "Mac OS 四個年代並排對照",
  find: {
    title: "尋找",
    label: "尋找：",
    hint: "輸入元件、選擇器、token 或數值。索引是英文的，請用英文尋找。",
    none: "找不到。",
    failed: "索引沒有載入。",
    done: "完成",
    kinds: { component: "元件", token: "Token", evidence: "證據" },
  },
  untranslated: "〔未翻譯〕",
  prose: {
    window: {
      summary: "文件視窗：邊框、帶關閉方塊和縮放方塊的標題列（Platinum 還有 WindowShade 方塊）、可選的詳細資訊列和可捲動的窗格。System 7 替邊框和標題列加了顏色。",
      accessibility: "替每個方塊加 aria-label（Close、Zoom、Collapse）。標題是真正的標題元素，層級依你的頁面決定（全螢幕 App 的視窗用 h1）。按鈕保留看得見的焦點環。在觸控螢幕上，每個方塊的可點範圍是 45px，圖案仍是 11px。",
      variants: [
        { name: "非作用中的視窗", note: "背景視窗保留標題，但條紋和各個方塊都抹掉。" },
        { name: "帶 WindowShade 方塊", note: "Platinum 把收合方塊畫在最右邊。System 6 沒有這個方塊，所以在那裡它不顯示。" },
        { name: "標題裡帶圖示", note: "標題開頭的 <img alt=\"\"> 畫成 16px 見方，和 Mac OS 8 和 9 的 Finder 畫檔案夾視窗的圖示一樣。" },
      ],
    },
    menu: {
      summary: "螢幕頂端的選單列和它的下拉式選單：選單項目、鍵盤快速鍵、勾號、分隔線、停用的項目和子選單。",
      accessibility: "用 role=menubar、role=menu 和 role=menuitem，並在選單標題上加 aria-haspopup 和 aria-expanded。標題的 aria-expanded=true、它的 <li> 帶 open 類別，或焦點在選單裡時，選單都是打開的，所以不用腳本也能用鍵盤操作。用方向鍵在項目之間移動，要由你的腳本來做。",
    },
    button: {
      summary: "按鈕、帶外環的預設按鈕、按下狀態和停用狀態。作用於 <button>、.btn 和 input 按鈕。",
      accessibility: "指標停在按鈕上不會改變它的樣子：只有按下指標、空白鍵或 Enter 才算按下。鍵盤焦點畫一圈虛線框（System 6）或 2px 的 #6666cc 環（Platinum），和預設按鈕的外環分開。",
    },
    checkbox: {
      summary: "畫在原生 <input type=checkbox> 上的核取方塊，不需要額外的 label 標記。",
      accessibility: "它是原生 input，所以鍵盤、表單和螢幕閱讀器的行為都由瀏覽器負責。在強制顏色模式下，控制項改回系統自己的畫法。",
    },
    radio: {
      summary: "畫在原生 <input type=radio> 上的選項按鈕。",
      accessibility: "原生 input。把同一組選項按鈕放進帶 legend 的 fieldset，並用同一個 name。",
    },
    "text-field": { summary: "單行輸入欄位和 <textarea>。", accessibility: "鍵盤焦點除了顯示插入點，還會在欄位外畫一圈環。" },
    select: {
      summary: "把 <select> 畫成那個年代的彈出式選單；<select multiple> 或 size 大於 1 時畫成列表方塊。",
      accessibility: "原生 <select>：鍵盤焦點一直在它身上，螢幕閱讀器讀的也是它。由 clio.js 畫出展開的選單時，選單對輔助技術隱藏，方向鍵、Home、End、Return、空白鍵和 Esc 都能用。",
    },
    listbox: {
      summary: "可捲動的列表，可以選取一列或多列，和「打開」對話框裡的一樣。",
      accessibility: "用 role=listbox 和 role=option，並加 aria-selected。焦點的移動由你的腳本來做（roving tabindex）。",
    },
    scrollbar: {
      summary: "那個年代的捲軸，畫在 clio.css 管的每個捲動區域上，也可以用 .clio-scroll 加到任何元素上，或用 <html class=\"clio-scrollbars\"> 加到整個頁面上。",
      accessibility: "原生捲動不受影響：滾輪、鍵盤和觸控照常捲動。",
    },
    dialog: {
      summary: "強制回應對話框的邊框、帶圖像的提示框版面，以及帶陰影的簡單方框。",
      accessibility: "把這些類別加在原生 <dialog> 上，並用 showModal() 打開，就有焦點限制和 Escape 鍵；用 aria-labelledby 替它命名。",
      variants: [{ name: "簡單方框", note: "帶陰影的方框，用於沒有自己邊框的訊息。" }],
    },
    fieldset: { summary: "帶 <legend> 的 <fieldset>，用來替控制項分組。", accessibility: "fieldset 的 legend 會把這一組的名稱告訴螢幕閱讀器。" },
    progress: { summary: "把原生 <progress> 元素畫成那個年代的進度列。", accessibility: "原生 <progress>。替它加上 label 或 aria-label。" },
    tabs: {
      summary: "面板上方的一排標籤頁。Platinum 原本就有；System 6 沒有標籤頁控制項，這裡是調整出來的。",
      accessibility: "用 role=tablist、帶 aria-selected 和 aria-controls 的 role=tab，以及 role=tabpanel。切換面板由你的腳本或框架來做；在 tablist 上加 data-clio-tabs，就交給 clio.js：按一下帶 aria-controls 的標籤頁會顯示它的面板，方向鍵、Home 和 End 在標籤頁之間移動。",
      variants: [{ name: "由 clio.js 切換面板", note: "在 tablist 上加 data-clio-tabs，clio.js 就會切換面板：每個標籤頁用 aria-controls 指明自己的面板。標籤頁由框架管理時，不要加。" }],
    },
    "control-strip": {
      summary: "System 7.5 到 Mac OS 9 的 Control Strip：帶選單三角形的模組按鈕、捲動箭頭，以及把它收起來的拉柄。標記和 AI System 6 的一致。",
      accessibility: "在 .control-strip-modules 上用 role=toolbar，並加 aria-label。每個模組和箭頭都是帶 aria-label 的 <button>。會打開選單的模組要帶 aria-haspopup=\"menu\" 和 aria-expanded。沒有內容可捲動時，停用捲動箭頭。收起（.is-collapsed）和定位由你的腳本來做。",
      variants: [{ name: "收起", note: "加上 .is-collapsed 後只顯示拉柄。" }],
    },
    desktop: {
      summary: "桌面圖樣和帶名稱標籤的桌面圖像。圖像圖片請自備，clio.css 不含 Apple 的圖像。",
      accessibility: "把每個圖像做成 <button>（或給它 role=button 和 tabindex=0），用它的名稱當標籤。",
    },
    disclosure: {
      summary: "顯示或隱藏列表、對話框詳細資訊的三角形。<details> 的 summary 也會用它。",
      accessibility: "用帶 aria-expanded 和 aria-controls 的 <button>，或用 <details>/<summary>；後者鍵盤和螢幕閱讀器本來就認得。",
    },
    "list-view": {
      summary: "Finder 的列表顯示方式：欄標題（標出排序的那一欄），以及一列列的名稱和詳細資訊。",
      accessibility: "它是真正的 <table>：替排序的欄標題加 aria-sort，表頭保留 scope；顯示三角形按鈕需要標籤。如果列可以選取，<tr> 上的 aria-selected 要求表格帶 role=\"grid\"（選取的移動由你的腳本負責）；大綱的層級由 --clio-level 畫出，由 role=\"treegrid\" 和 aria-level 告訴螢幕閱讀器。",
      variants: [{ name: "選取一列的大綱", note: "名稱放在 <span class=\"name\"> 裡，這樣選取的列只點亮名稱，和 Finder 一樣。在列上寫 --clio-level，名稱就往內縮；三角形都留在同一欄。" }],
    },
    slider: {
      summary: "把 <input type=range> 畫成 Appearance 滑桿，可以加刻度。",
      accessibility: "原生 range input。替它加標籤；只看數字意思不清楚時，用 aria-valuetext 說明數值。",
    },
    "little-arrows": { summary: "數字或時鐘欄位旁邊的一對上下箭頭。", accessibility: "兩個帶標籤的真正按鈕。欄位本身要保持可以編輯，並讀出新的數值。" },
    "bevel-button": {
      summary: "方形的斜面按鈕，放圖像或短標籤：可以是一般按鈕、開關（aria-pressed）或選單（menu 類別）。",
      accessibility: "真正的按鈕。只有圖像的要加標籤；選單式的斜面按鈕需要 aria-haspopup 和 aria-expanded。",
    },
    "chasing-arrows": {
      summary: "不確定時間長短的進度指示器：兩個箭頭繞著圓圈互相追逐。",
      accessibility: "給它 role=status 和一個說明正在做什麼的標籤。在 prefers-reduced-motion 下它靜止不動。",
    },
    "help-button": { summary: "對話框左下角帶輔助說明圖像的方形按鈕。", accessibility: "aria-label=\"Help\"。它應該打開關於這個對話框的輔助說明。" },
    "image-well": { summary: "放圖片或圖像的凹槽。", accessibility: "用 alt 文字描述圖片。能接受拖放的凹槽，需要另有用鍵盤完成的方法。" },
    balloon: {
      summary: "氣球說明：一個白色氣球，尾巴指向它說明的東西。",
      accessibility: "role=tooltip，由它說明的元素用 aria-describedby 指向它。除了指標停留，取得焦點時也要顯示。",
    },
    "rounded-window": {
      summary: "桌面附屬程式的視窗（rDocProc）：圓角加黑色標題列，Classic 各個年代的計算機都這樣畫。",
      accessibility: "替關閉方塊加標籤（aria-label=\"Close\"），標題保持為真正的標題元素。圓角是遮罩：內容要離它 6px。",
    },
    "side-utility-window": {
      summary: "標題列豎在左側的浮動視窗（kWindowFloatSide*）：關閉方塊在頂端，收合方塊在底端。",
      accessibility: "標題不畫出來，但留在標記裡給輔助技術用；兩個方塊都要加標籤。",
    },
    placard: {
      summary: "視窗底部、水平捲軸旁邊的一條帶框小欄，用來顯示狀態或放一個小控制項。",
      accessibility: "會變化的狀態欄是即時區域（role=status）；能執行動作的寫成 <button class=\"placard\">。",
    },
    "split-bar": {
      summary: "垂直捲軸上方把視窗分成幾個窗格的分割列，以及兩個窗格之間的分割線。",
      accessibility: "role=separator。如果你的腳本允許移動它，要讓它能取得焦點，並支援 aria-valuenow 和方向鍵；clio.css 只負責畫。",
    },
    browser: {
      summary: "NeXTSTEP 的分欄瀏覽器：幾個列表並排，還能往下一層走的項目帶箭頭。只有 NeXTSTEP 有（clio.nextstep.css）。",
      accessibility: "每一欄是一個 listbox。用 aria-selected 標出選取的項目，替有下一層的項目加 aria-haspopup 或 branch 類別。用方向鍵在各欄之間移動，要由你的腳本來做。",
    },
    "pull-down": {
      summary: "打開一列指令的按鈕，它的標題不變。只有 NeXTSTEP 有。",
      accessibility: "一個 <button class=\"pull-down\" aria-haspopup=\"menu\" aria-expanded=\"false\">，打開一個 role=menu 的列表。",
    },
    dock: {
      summary: "螢幕右邊一排 64px 的應用程式方塊；停在上面但沒有執行的應用程式顯示三個點。只有 NeXTSTEP 有。",
      accessibility: "一列按鈕，標籤是應用程式的名稱；在標籤裡說明它是否正在執行。",
    },
    miniwindow: {
      summary: "NeXTSTEP 桌面上 64x64 的最小化視窗方塊，帶有黑色標題列和圖示。只有 NeXTSTEP 有。",
      accessibility: "用 aria-label 標出最小化的文件或視窗名稱；如果點擊可恢復視窗，請使用 <button> 或 role=button。",
    },
    "color-well": {
      summary: "帶斜面邊框的顏色井按鈕，在凹槽中顯示所選顏色並打開顏色面板。只有 NeXTSTEP 有。",
      accessibility: "真正的 <button class=\"color-well\" aria-label=\"...\">；處於取色啟用狀態時切換 aria-pressed=\"true\"。",
    },
    form: {
      summary: "NeXTSTEP 的 NSForm 表單矩陣：右對齊加粗標籤搭配凹陷文字輸入框。只有 NeXTSTEP 有。",
      accessibility: "在 .form 中用 <label for=\"...\"> 與對應的 <input id=\"...\"> 配對。",
    },
    shelf: {
      summary: "NeXTSTEP File Viewer 視窗頂部的凹陷托盤，用來固定常用資料夾與磁碟圖示。只有 NeXTSTEP 有。",
      accessibility: "給托盤加上 aria-label（如 \"Shelf\"），內部使用 <button class=\"icon\"> 或 <figure class=\"icon\">。",
    },
    "nav-dialog": {
      summary: "Navigation Services 的開啟和儲存對話框（Mac OS 8.5–9）：位置彈出選單和「捷徑」「個人喜好」「最近使用」按鈕、檔案列表，以及說明、取消和開啟按鈕。",
      accessibility: "用原生 <dialog class=\"window movable-modal nav-dialog\"> 並以 showModal() 開啟，aria-labelledby 指向標題。為位置彈出選單和每個只有圖示的斜面按鈕加上標籤。",
      variants: [{ name: "儲存", note: "儲存對話框在列表下方加了「名稱」欄位。沒有截圖：它的版面沿用開啟對話框。" }],
    },
    "standard-file": {
      summary: "Standard File 的開啟和儲存對話框（System 6 和 7）：檔案列表上方的資料夾彈出選單、磁碟名稱、退出、桌面（System 6 叫磁碟機）、取消，以及開啟或儲存；儲存對話框多了提示文字和名稱欄位。",
      accessibility: "用原生 <dialog class=\"modal-dialog standard-file\"> 並以 showModal() 開啟，加上 aria-label（Standard File 的對話框沒有標題）。為資料夾彈出選單和檔案列表加上標籤；對話框打不開的檔案標上 aria-disabled=\"true\"，選中的標上 aria-selected=\"true\"。標記裡把取消放在預設按鈕前面：System 6 先顯示預設按鈕，System 7 先顯示取消。",
      variants: [{ name: "儲存", note: "較短的列表下方有提示文字和名稱欄位。「新增」（新增資料夾，System 7.5）和欄位下方的選項可以省略。" }],
    },
    "combo-box": {
      summary: "Mac OS 8/9 Appearance Manager 的可編輯組合框：文字輸入框右側附帶彈出箭頭按鈕。",
      accessibility: "使用 role=\"combobox\" 或為 <input> 加標籤，並為右側箭頭 <button> 加上 aria-label 和 aria-expanded。",
    },
    typography: {
      summary: "字體、調色盤，以及每一個可以覆寫的 --clio-* 自訂屬性。",
      accessibility: "內文和控制項文字與底色的對比至少 4.5:1，NeXTSTEP 工作區裡的圖像名稱例外（約 3:1）。停用的文字保留 Mac 當年的灰色，在 Drawing Board 裡可低至 1.6:1；如果需要讓人看清，就調整 --clio-disabled。",
    },
  },
};
