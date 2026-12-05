---
name: "Mantou 饅頭"
description: "暗室裡的一整面單行本書背書架：自用、本機優先的漫畫閱讀器。"
colors:
  primary: "oklch(0.8 0.13 82)"
  primary-foreground: "oklch(0.2 0.02 70)"
  primary-foreground-light: "oklch(0.22 0.02 70)"
  primary-ink: "oklch(0.8 0.13 82)"
  primary-ink-light: "oklch(0.55 0.12 75)"
  spine-fallback: "oklch(0.36 0.01 70)"
  spine-bone: "oklch(0.95 0.012 85)"
  spine-sumi: "oklch(0.2 0.015 70)"
  background: "oklch(0.165 0.006 70)"
  background-light: "oklch(0.965 0.006 85)"
  foreground: "oklch(0.93 0.012 85)"
  foreground-light: "oklch(0.21 0.012 70)"
  card: "oklch(0.205 0.007 70)"
  card-light: "oklch(0.985 0.004 85)"
  popover: "oklch(0.215 0.007 70)"
  popover-light: "oklch(0.985 0.004 85)"
  secondary: "oklch(0.26 0.008 70)"
  secondary-light: "oklch(0.92 0.008 85)"
  muted: "oklch(0.24 0.007 70)"
  muted-light: "oklch(0.92 0.008 85)"
  muted-foreground: "oklch(0.72 0.012 80)"
  muted-foreground-light: "oklch(0.45 0.012 70)"
  accent: "oklch(0.28 0.01 70)"
  accent-light: "oklch(0.9 0.01 85)"
  border: "oklch(0.93 0.012 85 / 10%)"
  border-light: "oklch(0.21 0.012 70 / 12%)"
  ring: "oklch(0.8 0.13 82 / 70%)"
  ring-light: "oklch(0.62 0.13 78)"
  destructive: "oklch(0.68 0.19 25)"
  destructive-light: "oklch(0.55 0.2 27)"
  shelf: "oklch(0.215 0.007 70)"
  shelf-light: "oklch(0.9 0.01 80)"
  shelf-edge: "oklch(0.29 0.009 70)"
  shelf-edge-light: "oklch(0.82 0.012 75)"
  page: "oklch(0.11 0.004 70)"
  page-light: "oklch(0.94 0.006 85)"
typography:
  numeral-display:
    fontFamily: '"Archivo Variable", system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "44px"
    fontWeight: 750
    lineHeight: 1
    fontFeature: '"tnum", "lnum"'
    fontVariation: '"wdth" 62'
  numeral-spine:
    fontFamily: '"Archivo Variable", system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "30px"
    fontWeight: 750
    lineHeight: 0.85
    fontFeature: '"tnum", "lnum"'
    fontVariation: '"wdth" 62'
  numeral-folio:
    fontFamily: '"Archivo Variable", system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.4
    fontFeature: '"tnum", "lnum"'
    fontVariation: '"wdth" 62'
  wordmark:
    fontFamily: '"Archivo Variable", system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "26px"
    fontWeight: 780
    lineHeight: 1
    letterSpacing: "0.01em"
    fontVariation: '"wdth" 62'
  headline:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.375
  title:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.025em"
  spine-title:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.06em"
  body:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.43
  caption:
    fontFamily: 'system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif'
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.33
    fontFeature: '"tnum"'
rounded:
  tab: "2px"
  spine: "3px"
  book: "4px"
  md: "0.4rem"
  lg: "0.5rem"
  xl: "0.7rem"
  "2xl": "0.9rem"
  full: "9999px"
spacing:
  spine-gap: "3px"
  gutter: "20px"
  gutter-wide: "32px"
  shelf-headroom: "28px"
  shelf-stack: "36px"
  shelf-stack-wide: "48px"
  section: "40px"
  section-wide: "56px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "oklch(0.8 0.13 82 / 90%)"
  button-primary-lg:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "0 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "oklch(0.26 0.008 70 / 80%)"
  button-ghost-icon:
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    size: "44px"
  button-ghost-icon-hover:
    backgroundColor: "oklch(0.24 0.007 70 / 50%)"
  toggle-sort:
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "44px"
  toggle-sort-on:
    backgroundColor: "{colors.muted}"
  input:
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "4px 10px"
    height: "44px"
  book-spine:
    backgroundColor: "{colors.spine-fallback}"
    textColor: "{colors.spine-bone}"
    typography: "{typography.spine-title}"
    rounded: "{rounded.spine}"
    padding: "12px 0 8px"
    width: "46px"
    height: "216px"
  book-spine-pulled:
    width: "190px"
    height: "216px"
  shiori-tab:
    backgroundColor: "{colors.primary}"
    rounded: "{rounded.tab}"
    width: "7px"
    height: "20px"
  kan-seal:
    textColor: "{colors.spine-bone}"
    rounded: "{rounded.full}"
    size: "24px"
  shelf-board:
    backgroundColor: "{colors.shelf}"
    height: "6px"
  shelf-lip:
    backgroundColor: "{colors.shelf-edge}"
    height: "10px"
  now-reading-book:
    rounded: "{rounded.book}"
    width: "220px"
  reader-toolbar:
    backgroundColor: "oklch(0.165 0.006 70 / 92%)"
    textColor: "{colors.foreground}"
    height: "56px"
  reader-spine-strip:
    backgroundColor: "{colors.spine-fallback}"
    height: "3px"
  reader-folio-current:
    textColor: "{colors.primary-ink}"
    typography: "{typography.numeral-folio}"
    width: "40px"
  reader-folio-total:
    textColor: "{colors.muted-foreground}"
    typography: "{typography.numeral-folio}"
    width: "40px"
  slider-range:
    backgroundColor: "{colors.primary-ink}"
    rounded: "{rounded.full}"
    height: "6px"
  slider-thumb:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.full}"
    size: "20px"
---

# Design System: Mantou 饅頭

## Overview

**Creative North Star: "單行本書背書架（The Tankōbon Spine Shelf）"**

書庫是暗室裡的一整面書櫃。每部作品是一排單行本書背，書名直排、卷數用窄體大數字直立排開；正在看的那本被「抽出半本」，書背連著封面露出來，旁邊寫著還有幾頁。點一下書背，它就沿著書架滑出、展開成封面；再點一下就開書。進了閱讀器，書櫃整個退場，只剩漫畫頁，和工具列頂端一條這本書的書背色細線。

材質是平塗印刷：沒有漸層、沒有發光、沒有木紋，層板只是兩條純色色帶。畫面上唯一的大面積彩色是書背，而書背色取自每本書自己的封面，再壓成印刷彩度；App 自己只擁有一種顏色，就是書籤「栞」的芥末金，而且只准出現在四個地方。深色「暗室書櫃」（近黑暖灰底、骨白字）是預設主題；淺色是米白紙底，結構與規則完全相同。讀書狀態用形狀說，不用顏色或文字標籤：素書背是未讀，頂端露出一張栞是閱讀中，蓋了「完」印是讀完。

整體安靜、密度低、為單手直式手機而排。動作只有兩個招牌：「抽出」與「3D 翻頁」，都用 GSAP 做、都跟著手或點擊走，系統要求減少動態時一律改成直接到位。這個世界來自 direction contract（`.impeccable/surfaces/src-views-libraryview-vue.md`），FORM 為使用者選定的「單行本書背書架」，seed key `5cdd9f4d` 出自 concept-roll API 輸出（source: api，已驗證）。明確拒絕的類別預設：同尺寸封面格子加底部分頁列。

**Key Characteristics:**
- 書庫＝一排排書背站在層板上，卷數用 Archivo 窄寬 62% 的大數字。
- 書背色由封面推導，是唯一的大面積彩色；UI 表面全是暖灰中性色。
- 栞芥末金只用在繼續看、匯入、目前頁碼、栞書籤。
- 狀態用形狀：栞＝閱讀中、「完」印＝讀完、素書背＝未讀。
- 進度寫「還有 N 頁」，從不寫百分比。
- 只有「被抽出的書」會上浮並帶陰影，其餘一律平貼。
- 閱讀時介面退場；工具列連同書背色條一起收起。

## Colors

近黑暖灰（或米白紙）上的平塗印刷色：App 只有一種自己的顏色，其餘彩色都來自書本身。

Frontmatter 的命名直接對應 `src/style.css` 的 CSS 自訂屬性：沒有後綴的 key 是深色主題（預設，CSS 的 `.dark`），`-light` 後綴是淺色主題（CSS 的 `:root`）。所有值以 OKLCH 為準，這是專案的正規來源，不要另轉 hex 分裂來源。

### Primary
- **栞芥末金 Shiori Mustard**（`primary`，兩個主題同值 oklch(0.8 0.13 82)）：書籤「栞」的顏色，也是 App 唯一的品牌色。只當面積色用：「繼續看」主要按鈕底、頂列與空書架的「匯入」按鈕底、匯入面板「選擇檔案」的圖示塊、書背頂端露出的栞。
- **栞墨 Shiori Ink**（`primary-ink`／`primary-ink-light`）：栞色當文字或線條時用的版本。淺色紙底上壓深成 oklch(0.55 0.12 75) 才看得清楚；深色底直接等於 `primary`。用在閱讀器目前頁碼、頁碼滑桿的軌道與把手、匯入進度條、拖放匯入的虛線外框。
- **栞上字 On Shiori**（`primary-foreground`／`primary-foreground-light`）：芥末金按鈕上的深墨色字與圖示。

### Secondary
- **書背印刷色 Spine Print**（由封面推導，不是固定 token，見 `src/lib/color.ts` 的 `spineColor()`）：把封面主色轉成 OKLCH，明度夾在 L 0.36–0.74、彩度壓到 C ≤ 0.13。色相落在 55–100°（黃、赭、芥末）時再把 C 壓到 ≤ 0.05、L 壓到 ≤ 0.55，變成橄欖、牛皮紙那種低彩度深色，書背永遠不會被看成栞。這是畫面上唯一的大面積彩色，也同步用在正在看那本的書背條與閱讀器的書背色細線。
- **無封面書背 Blank Spine**（`spine-fallback`）：封面還沒取到顏色時的暖灰書背。
- **書背骨白字 Spine Bone**（`spine-bone`）與 **書背墨字 Spine Sumi**（`spine-sumi`）：書背 L > 0.6 用墨字，否則用骨白字，書名、卷數與「完」印都跟著這個字色走。

### Neutral
- **暗室近黑 Darkroom**（`background`）／**米白紙 Paper**（`background-light`）：整個 App 的底。色相固定在 70–85° 的暖灰，彩度 ≤ 0.012。
- **骨白 Bone**（`foreground`）／**墨 Sumi**（`foreground-light`）：主要文字。
- **舊紙灰 Faded Paper**（`muted-foreground`／`muted-foreground-light`）：次要文字：卷名、「還有」「頁」這類單位字、「N 本」、狀態行、書架區名。
- **書櫃內壁 Cabinet**（`card`、`popover`、`secondary`、`muted`、`accent` 及其 `-light`）：面板、選單、次要按鈕、排序切換的選中底、滑桿未填軌道、匯入面板列的 hover 底。都是比底色略亮（淺色時略深）的同色相暖灰，彼此只差一點明度。
- **層板面 Shelf Board**（`shelf`／`shelf-light`）與 **層板緣 Shelf Lip**（`shelf-edge`／`shelf-edge-light`）：書架層板的上表面與前緣；`shelf-edge` 也兼任捲軸顏色與空書架的虛線書背輪廓。
- **閱讀器底 Reading Dark**（`page`／`page-light`）：閱讀器的底色，深色時比 App 底更黑，讓頁面浮出來。
- **髮線 Hairline**（`border`／`border-light`）：抽出資訊列的分隔線、面板邊。文字色加 10–12% 透明度，不另立顏色。
- **焦點環 Focus Ring**（`ring`／`ring-light`）：與栞同色相的焦點外框。
- **朱 Vermilion**（`destructive`／`destructive-light`）：只在刪除選單項與刪除確認裡出現。

### Named Rules
**The 栞 Reservation Rule.** `--primary`（與它的線條版 `--primary-ink`）只准出現在四件事上：繼續看、匯入、閱讀器目前頁碼（含頁碼滑桿）、栞書籤。其他按鈕、開關、標籤、連結、圖示一律不用；書架抽出資訊列裡的「繼續看／開始看」就是次要按鈕，不是芥末金。焦點環、文字游標、選取反白是互動當下才出現的系統回饋，沿用同色相，不算在四件事之外。

**The Ink-on-Paper Rule.** 栞色一旦當文字或線條，就改用 `--primary-ink`：淺色紙底是 oklch(0.55 0.12 75)，深色底等於 `--primary`。`--primary` 本身只當面積色（按鈕底、栞）。

**The Spine Never Wears Mustard Rule.** 書背色一律經過 `spineColor()`；色相 55–100° 的封面，書背 C ≤ 0.05、L ≤ 0.55。不要手動挑書背色，也不要繞過這個夾限。

**The One Large Color Rule.** 大面積彩色只屬於書背與封面圖本身。介面表面、面板、層板全是暖灰中性色。

## Typography

**Display Font:** Archivo Variable，寬度軸 62%（窄體），後備為下列內文黑體
**Body Font:** system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", sans-serif
**Label/Mono Font:** 無獨立字體；表格數字用內文黑體加 `tabular-nums`

**Character:** 粗黑體直排書名配上窄而高的拉丁數字，就是單行本書背上的那種排法：中文負責站得穩，數字負責被一眼看到。Archivo 只拿來排數字和字標，不排中文句子。

### Hierarchy
- **Numeral Display**（750，44px，1）：正在看區「還有 **N** 頁」的 N，前後的「還有」「頁」用 14px 舊紙灰。
- **Wordmark**（780，26px，1，0.01em）：頂列字標「Mantou」，後面接 14px 500 的「饅頭」。
- **Numeral Spine**（750，30px，0.85）：書背底部的卷數；正在看那本的書背條用 20px。卷數取自書名，取不到就用排序位置。
- **Numeral Folio**（目前頁 700、總頁數 600，20px，1.4）：閱讀器頁碼列兩端的數字，各佔 40px 寬、置中。
- **Headline**（700，20px，640px 以上 24px，1.375）：正在看的作品名，最多兩行；空書架標題用 24px。
- **Title**（600，17px，0.025em）：書架上每部作品的名稱；閱讀器工具列書名用 15px 600，單行截斷。
- **Spine Title**（700，15px，1，0.06em，直排 `vertical-rl`）：書背書名，最高 132px，超過就省略。
- **Body**（400，16px，1.5）：說明文字，空書架說明限寬 28rem。
- **Label**（500，14px）：按鈕文字、書架區名「書架」、抽出資訊列的狀態行；排序切換用 12.8px。
- **Caption**（400，12px，tabular）：「看到第 4 頁，共 12 頁」這類補充行。

### Named Rules
**The Numerals Stand Tall Rule.** 要被一眼看到的數字（卷數、還有幾頁、目前頁碼、字標）一律用 `.font-numeral`：Archivo Variable、`font-stretch: 62%`、`tabular-nums lining-nums`。句子裡的數字（共 12 頁、3 本）留在內文黑體並加 `tabular-nums`。

**The Vertical Spine Rule.** 書背書名一律直排（`writing-mode: vertical-rl`）粗黑體，不把橫排文字旋轉 90° 充數。

## Layout

書庫是一欄由上而下的書櫃，內容容器最寬 72rem（1152px）置中。左右邊距手機 20px、640px 以上 32px；頂列 64px 高、sticky，左邊字標，右邊「匯入」與設定。

由上到下的順序固定：頂列 → 正在看 → 書架區標題列 → 一部作品一排書架。正在看是兩欄網格：手機上書佔 42%、資訊佔其餘，640px 以上書固定 220px；欄距 20px／32px，底部對齊。書架區標題列（「書架」＋排序切換「最近看的／名稱」）距上方 40px，640px 以上 56px。作品書架之間相隔 36px；1024px 以上改成兩欄，列距 48px、欄距 0，讓相鄰的層板連成同一條。

每排書架橫向捲動、隱藏捲軸，書背底部對齊層板（Crouwel 式同一基線：書背與抽出後的封面同高 216px）。軌道上方保留 28px，讓栞和抽出上浮的那本不被裁掉；書背之間只隔 3px，尾端補一段邊距寬的空白。抽出某本時，它會在 260ms 後平滑捲進可視範圍。

閱讀器是全螢幕固定層。單頁模式依圖片比例 contain 置中；直捲模式頁與頁無縫相接，最寬 900px。工具列內容最寬 1152px，頁碼列最寬 768px。所有固定列都吃 safe-area inset。點擊區：左右各 30% 翻頁，中間叫出或收起工具列。

## Elevation & Depth

預設全平：書背、層板、按鈕、面板都平貼在底上，用明度差分層，不用陰影。深度只來自一個實體動作：書被抽出來。被抽出的書背和正在看那本會上浮 8px，投下一道柔和、偏下方的陰影，像書離開了書架。頂列與閱讀器工具列是 92–95% 不透明的底色加輕微背景模糊，讓捲過去的內容不會跟文字打架，但不構成「玻璃」造型。

### Shadow Vocabulary
- **抽出陰影 Pulled-out Lift**（`box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.7)`）：只給抽出的書背與正在看那本，固定搭配 `translateY(-8px)`，500ms `cubic-bezier(0.16, 1, 0.3, 1)`。
- **栞切口 Shiori Cut-out**（`box-shadow: 0 0 0 2px var(--background)`）：栞外圍一圈底色，讓栞看起來是插在書背和底之間的一張紙，而不是貼在上面。
- **捲頁明暗 Page-curl Shade**：都在 WebGL 裡算，只在翻頁動畫中存在。捲起來的紙正面越側越暗（正對時 1.0、側 90° 時 0.66）；紙背是米白（深色模式暗一點）透 16% 反過來的圖，側面同樣壓暗到 0.7；底下那頁從圓柱外緣往外投一道影子（寬＝半徑 × 2 + 8px，最深 0.45，平方衰減）；翻回來蓋住的那片紙沿邊緣在正面投一道窄影（寬＝半徑 × 0.9 + 6px，最深 0.38）。影子深度跟著紙拉起的程度（目前半徑 ÷ 最大半徑）變。
- **浮層 Overlay**：面板、選單、對話框沿用 shadcn 的陰影與 1px 髮線外框，只出現在浮層上。

### Named Rules
**The Lift Means Pulled Rule.** 只有「被抽出的書」可以上浮加陰影。卡片、按鈕、書架列、資訊列一律不加陰影。

## Shapes

書本類元件是印刷品的直角：書背 3px 圓角、正在看的書 4px、栞只有頂端 2px 圓角。層板是兩條完全直角的色帶。「完」印是 24px 的正圓，1.5px 框線與 11px 粗體字都用書背字色，像蓋上去的印章。抽出的封面左緣有一條 1px、40% 黑的摺線，接著書背。

介面控制項較圓：按鈕、輸入框、切換、圖示塊 0.5rem；匯入面板的列 0.7rem；底部面板頂端與拖放匯入外框 0.9rem；滑桿、進度軌道、「完」印為全圓。空書架用 `shelf-edge` 色的虛線框畫出三本不在的書背，旁邊立著一張栞。

### Named Rules
**The Print Not Plastic Rule.** 書本本身（書背、封面、栞、層板）的圓角不超過 4px；0.5rem 以上的圓角只屬於介面控制項。

## Components

### Buttons
安靜、厚實、拇指好按。
- **Shape:** 柔和圓角（0.5rem），1px 透明邊框。
- **Primary:** 栞芥末金底、深墨字，高 44px、左右 14px、14px 500 字、圖示 16px 間距 6px。大尺寸 48px 高、左右 20px、16px 字，用在「繼續看」與空書架的兩顆按鈕。只用於繼續看與匯入。
- **Hover / Focus:** hover 底色降到 90%；按下下沉 1px；focus-visible 換成焦點色邊框加 3px 半透明焦點環；停用時 50% 透明度。
- **Secondary:** 書櫃內壁色底、骨白字，hover 降到 80%。用於「先用示範漫畫試試」與書架抽出資訊列的「繼續看／開始看／從頭再看」。
- **Ghost Icon:** 44px 正方形（`size-11`）、無底色，hover 才出現 muted 底。用於設定、作品與單本的「⋯」選單、閱讀器的返回、全螢幕、閱讀設定。
- **Destructive:** 朱色 10% 底加朱色字，只在刪除確認裡。

### Toggles（排序與設定切換）
- **Style:** 透明底、骨白字，選中時鋪 muted 底；高度一律拉到 44px。
- **State:** 書庫排序「最近看的／名稱」是 12.8px 字、左右 14px 的單選切換；設定面板裡的主題、閱讀模式、翻頁方向用 outline 變體、平均分寬。

### Sheets & Dialogs
- **Corner Style:** 底部面板頂端 0.9rem（匯入面板在 640px 以上離底 24px 浮起、四角 0.9rem）；對話框 0.7rem。
- **Background:** popover 色，1px 髮線邊框或 10% 文字色外框。
- **Shadow Strategy:** 浮層陰影，見 Elevation。
- **Internal Padding:** 面板最寬 36rem，底部留 safe-area；匯入面板每一列 44px 圖示塊加兩行字，hover 鋪 accent 底。

### Inputs / Fields
- **Style:** 1px 輸入框邊線、透明底（深色時 30% 輸入色）、0.5rem 圓角、左右 10px，用在改名對話框時拉高到 44px。
- **Focus:** 邊線換成焦點色，加 3px 半透明焦點環；文字游標是栞色。
- **Error / Disabled:** 錯誤時邊線與外環變朱色；停用 50% 透明度。

### Navigation
- **書庫頂列:** 64px sticky，95% 底色加輕微模糊。左邊 Archivo 字標「Mantou」加舊紙灰「饅頭」，右邊芥末金「匯入」與 ghost 設定鍵。沒有底部分頁列。
- **閱讀器工具列:** 上方 56px 一列（返回、書名、全螢幕、閱讀設定），下方 64px 頁碼列，皆 92% 底色加輕微模糊。點畫面中間、按 Esc 叫出或收起；開始翻頁後自動收起；收起時以 300ms `cubic-bezier(0.16, 1, 0.3, 1)` 滑出畫面並淡出。

### 書背 Book Spine
畫面的主角。46×216px、3px 圓角的純色條，底色＝書背印刷色。上段是直排 15px 粗體書名，下段是 30px Archivo 卷數，字色依書背明度自動用骨白或墨。狀態只用形狀：
- **未讀:** 素書背，沒有任何附加物。
- **閱讀中:** 一張 7×20px 的栞從書背頂端露出（距左 9px、高出書背 12px），頂端 2px 圓角、外圍 2px 底色切口；讀得越多，栞再多露出最多 6px。
- **讀完:** 書背下段、卷數上方蓋一枚 24px 的「完」印。
- **Hover:** 未抽出的書背微微上提 6px（300ms）。

### 層板 Shelf Rail
每排書背下方兩條全寬色帶：上面 6px 的 `shelf` 板面，前面 10px 的 `shelf-edge` 板緣。沒有木紋、沒有陰影、沒有圓角；空書架也用同一組層板。

### 抽出 Pull-out
招牌動作。點書背，按鈕寬度用 GSAP 從 46px 補間到 190px（書背 46＋封面 144），0.55s `expo.out`，封面從書背後面一點一點露出；收回 0.35s `power3.out`。抽出的書同時上浮 8px、帶上抽出陰影，和正在看那本一致。抽出後層板下方出現資訊列：書名、狀態行（「還有 N 頁・共 M 頁」「未讀・共 M 頁」「讀完・共 M 頁」）、次要按鈕與「⋯」。再點同一本就開書。減少動態時寬度直接到位。

### 拖曳整理 Drag to Shelve
按住書背（手機長按 0.38 秒，會輕震一下）把書從書架上拿起來：手上那本是書背的複本，帶抽出陰影、傾斜 4°、放大 4%；原位留下 20% 透明度的影子。拖到別排時，那排鋪上 `accent` 底（0.7rem 圓角），排尾空出一個 46×216 的虛線書背位置（`foreground` 35%），作品名旁的「N 本」換成「放開就移到這裡」。按住作品名則是整部一起拿：手上是一張浮層樣式的小籤「作品名・N 本」，整排變淡，目標排顯示「放開就合併到這裡」。放開後複本縮小淡出（0.2s），沒放在別排就飛回原位（0.32s `power3.out`）；通知附「復原」，停 6 秒。減少動態時不做補間。

### 正在看 Now Reading
「抽出半本」的那一本：2:3 的書，左邊 14% 是書背條（底部有卷數），其餘是封面；整本上浮 8px（hover 12px）帶抽出陰影，栞從書背條頂端正中露出，跟書架上的一樣。右側依序是作品名、卷名、「還有 N 頁」、「看到第 N 頁，共 M 頁」、芥末金「繼續看」大按鈕（手機上滿寬）。

### 閱讀器 Reader
- **書背色細線:** 工具列頂端一條 3px 的書背色。這是對 contract（「閱讀器頂端保留書背色細條」）的調整：細線跟著工具列一起收起，讓閱讀時畫面完全沒有介面，符合 PRODUCT.md 原則 1「漫畫優先」。
- **3D 捲頁（對齊 Google Play 圖書「3D 翻頁效果」）:** 正在翻的那頁用 WebGL 畫成一張 56×84 格的網格，沿一根斜放的圓柱捲起來（`src/lib/pageCurl.ts`），底下那頁維持一般 `<img>`。圓柱半徑＝頁寬 × 0.1（16–72px），剛拉起時跟著縮小，讓手指抓住的那一點剛好落在手指下。右往左（日漫，預設）時書背在右、從左緣捲起，左往右時相反。手指拖動時進度＝拖動距離 ÷ 頁寬 90%，捲軸大約跟著手指走；手指往上斜拉時下面的角先捲（傾斜 tan 最多 0.45），剛開始和快翻完時傾斜自動收掉。點兩側或按鍵翻頁時從下角斜斜捲起（傾斜 0.32），0.62s `power2.inOut`。放開時進度超過 0.38 或速度超過 0.45px/ms 就翻完，反向甩超過 0.3px/ms 就退回；收尾時間依剩餘距離與速度算，夾在 0.14–0.62s，完成用 `power2.out`、退回用 `power3.out`。翻完時整頁連書背那一邊都離開畫面；桌機寬螢幕上翻過去的紙會先平躺在書背外側的空白處再滑走。前後頁的圖預先縮到畫面大小放進顯示卡。可在設定關閉；減少動態、或瀏覽器不支援 WebGL 時一律直接換頁。
- **頁碼滑桿:** 6px 軌道，已讀段與 20px 把手的 3px 框是栞墨色，把手內是底色；兩端是目前頁（栞墨、700）與總頁數（舊紙灰、600）。右往左閱讀時整列左右鏡像、滑桿 inverted：第 1 頁在右邊，目前頁碼也在右邊。
- **放大:** 雙擊放大 2.5 倍、捏合與滾輪最多 5 倍，0.32s `power3.out`；放大時拖動只平移、不翻頁。

### 空書架 Empty Shelf
一組虛線書背輪廓站在同一組層板上，其中一本頂端插著栞；下方是「書架還是空的」、一句說明檔案只存在這台裝置，以及「匯入漫畫」（芥末金）與「先用示範漫畫試試」（次要）兩顆 48px 按鈕。

## Do's and Don'ts

### Do:
- **Do** 把 `--primary` 留給繼續看、匯入、目前頁碼、栞這四件事；當文字或線條時改用 `--primary-ink`（淺色 oklch(0.55 0.12 75)，深色等於 `--primary`）。
- **Do** 書背色一律走 `spineColor()`：OKLCH 夾在 L 0.36–0.74、C ≤ 0.13，色相 55–100° 再壓到 C ≤ 0.05、L ≤ 0.55。
- **Do** 用形狀表達讀書狀態：栞（7×20px，外圍 2px `--background` 切口）＝閱讀中、24px「完」印＝讀完、素書背＝未讀。
- **Do** 進度寫成「還有 N 頁」，N 用 Archivo 窄寬大數字。
- **Do** 層板一律是 6px `--shelf` 板面在上、10px `--shelf-edge` 板緣在前。
- **Do** 抽出用 GSAP 寬度補間 46px → 190px（0.55s `expo.out`，收回 0.35s `power3.out`），抽出的書上浮 8px 並帶抽出陰影，與正在看那本相同。
- **Do** 觸控目標至少 44px：按鈕預設 `h-11`、圖示按鈕 `size-11`、切換拉到 `h-11`。
- **Do** 右往左閱讀時翻頁以右緣為軸、滑桿 inverted、頁碼列左右鏡像。
- **Do** 所有動畫都檢查 `useSettings().animatePages` 或 `prefersReducedMotion`，減少動態時直接到位；GSAP 在 `onMounted` 之後建立、卸載時 kill。

### Don't:
- **Don't** 在標題上方疊小字 eyebrow／kicker；「書架」只是和排序切換同列的區塊名稱，不是標題前綴。
- **Don't** 用漸層、發光、木紋或紙紋材質；一切都是平塗印刷色。
- **Don't** 做同尺寸封面格子或底部分頁列；作品永遠是站在層板上的一排書背。
- **Don't** 用百分比或進度條表示閱讀進度。
- **Don't** 用彩色徽章或「閱讀中」這類文字標籤表示書的狀態。
- **Don't** 把芥末金用在開關、次要按鈕、連結、標籤或裝飾上，也不要讓書背色落進高彩度的黃赭色相。
- **Don't** 讓任何介面在閱讀時常駐；書背色細線也跟著工具列收起。
- **Don't** 給書背、層板、按鈕或資訊列加陰影；陰影只屬於被抽出的書和浮層。
