# Mantou 饅頭：給 AI 助手的專案規則

自用漫畫閱讀器（網頁 + Android 手機 PWA），部署在 GitHub Pages。完整需求見 [docs/規格.md](docs/規格.md)，產品背景見 [PRODUCT.md](PRODUCT.md)。

## 溝通

- 一律用**繁體中文**回覆使用者。
- 文件、commit 訊息、程式註解盡量用繁體中文；第三方 skill、套件文件、程式碼識別字維持原語言。
- 使用者懂前端，**不懂後端、部署、原生 App**。碰到這些時：用生活化比喻解釋在做什麼、為什麼，給可以直接照做的步驟，並說明哪些步驟要使用者自己操作（例如登入、建帳號、輸入密碼）。
- **省時間優先**：先做出能用且正確的結果，不做用不到的功能、不過度設計。

## Git Flow

- 新功能從 `develop` 開 `feature/<名稱>`，修 bug 開 `bugfix/<名稱>`，緊急修正從 `main` 開 `hotfix/<名稱>`。
- 完成後 `git merge --no-ff` 合回 `develop`（hotfix 同時合回 `main` 和 `develop`），刪掉分支再推送。
- 發佈走 `release/<版本>`：更新 `package.json` 版本 → 合進 `main` 並打 tag `v<版本>` → 合回 `develop`。`main` 一更新，GitHub Actions 就自動部署到 GitHub Pages。
- commit 訊息：`<類型>: <繁體中文說明>`，類型用 `feat`、`fix`、`docs`、`style`、`refactor`、`test`、`chore`。
- 在 git worktree 裡工作時，`develop` 可能被主資料夾佔用而無法切換：改在 detached HEAD 上合併後 `git push origin HEAD:develop`，並提醒使用者在主資料夾 `git pull`。

## 技術

- Vue 3 + TypeScript + Vite + shadcn-vue（Tailwind CSS v4）+ GSAP + vite-plugin-pwa，套件管理用 **pnpm**。
- 路由用 hash 模式（`#/`），GitHub Pages 重新整理才不會 404。正式打包的 base 是 `/mantou/`。
- 資料存在瀏覽器 IndexedDB（Dexie）。**UI 不可以直接 import `src/storage/db.ts`**，一律透過 `src/storage/library.ts`；v0.2 要在那一層加 Supabase 同步。
- 漫畫圖檔永遠只存在使用者裝置上，不放進 repo（repo 是公開的）。示範漫畫是程式畫的合成圖（`src/lib/demo.ts`）。
- Google 雲端硬碟匯入在 `src/lib/drive/`。**Drive 的 access token 和到期時間只放記憶體**（`auth.ts` 的模組變數），不可以寫進 localStorage、IndexedDB 或任何儲存，也不可以印到 console。Client ID 是公開資訊可以進 repo；client secret、API key 一律不放。
- `requestAccessToken()`（`connectDrive()`）必須在點擊事件裡同步呼叫，前面不能有 `await`，不然彈窗會被擋；所以匯入面板一打開就預載 GIS 腳本。

## 指令

```bash
pnpm install     # 安裝套件
pnpm dev         # 開發伺服器 http://localhost:5173
pnpm test        # 單元測試（Vitest，只測核心邏輯）
pnpm typecheck   # 型別檢查
pnpm build       # 正式打包到 dist/
```

## 程式慣例

- GSAP 依 `.claude/skills/gsap-frameworks`：在 `onMounted` 之後建立動畫，卸載時 kill / revert；尊重 `prefers-reduced-motion`（`useSettings().animatePages`）。
- 介面文字繁體中文、口語、說清楚下一步；錯誤訊息要寫「發生什麼事 + 怎麼辦」。
- 觸控目標至少 44px；深色模式文字對比符合 WCAG AA。
- 視覺規範：`.impeccable/surfaces/` 的 direction contract 與 `DESIGN.md`（書背書架世界）。栞芥末金（`--primary`）只用在繼續閱讀、匯入、目前頁碼。

## Skills

- `.claude/skills/gsap-*`：GSAP 官方 skill（英文原文，MIT 授權）。
- `impeccable`：UI 設計與打磨。
- `/seo`：這是自用工具，設了 `noindex`，不做 SEO。
