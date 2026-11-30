---
version: 1
slug: "src-views-libraryview-vue"
primary_target: "src/views/LibraryView.vue"
related_targets: ["src/views/ReaderView.vue"]
---

## Scope

Mantou 饅頭 v0.1 的兩個畫面：書庫（LibraryView）與閱讀器（ReaderView）。Mode: Operate。主要裝置 Android 手機直式，其次桌機。

## Task

一位使用者（擁有者本人）晚上在家打開 App，一鍵回到上次那頁；偶爾匯入新的卷/話、改名、刪除。閱讀時介面退場。

## Direction contract

THESIS: 書庫是一整面單行本書背書架：每部作品是一排書背，卷數用大數字直立排開，正在看的那本被「抽出半本」露出封面。拒絕類別預設的「同尺寸封面格子 + 底部分頁列」。

OWN-WORLD: 暗室書櫃的近黑暖灰底（淺色模式是米白紙底）、骨白文字；書背色取自每本封面再壓成平塗印刷彩度，是畫面上唯一的大面積色彩；App 自己的「栞」芥末金只用在繼續閱讀、匯入、目前頁碼三處。書背上直排粗黑體書名、窄體大卷數數字（Archivo 窄寬），無漸層、無發光、無木紋。狀態用形狀：未讀＝素書背、閱讀中＝書背頂端露出一張栞、讀完＝書背底部蓋「完」印。

STORY: 使用者一眼看到正在看的那本被抽出來、旁邊寫「還有 37 頁」，按「繼續看」直接回到那頁；往下滑是各作品的書架，點書背會把那本抽出露出封面與進度，再點就開書。

FIRST VIEWPORT: 頂列左邊字標 Mantou、右邊「匯入」與設定。下方「正在看」：抽出的書（書背連著封面，封面約佔寬度 40%）＋作品名、卷名、還有幾頁、主要按鈕「繼續看」。再下方是書架區標題與排序切換（最近／名稱），接著每部作品一排橫向可捲動的書背。

FORM: 單行本書背書架；我的排序第 1 名（IMPECCABLE’S PICK，使用者選定）；seed key 5cdd9f4d。Signature move：點書背「抽出」——書背沿書架滑出並展開成封面（GSAP），閱讀器頂端保留該書書背色的細條。

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Kept from declined challengers

- 單色產品頁：強調色只出現在少數固定位置。
- 機票票夾：進度寫「還有幾頁」，不寫百分比。
- 光譜發射線：狀態用形狀不用顏色。
- Crouwel：書背與封面嚴格對齊同一網格與基線。
- 動物園導覽圖：平塗色，不用漸層與光暈。

## Unresolved

- 示範漫畫頁為自製合成圖，需標示「示範」。
