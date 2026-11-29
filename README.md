# ORDUE

一個以「今天只做好一件重要的事」為核心的專注工作台。

## 線上版本

**GitHub Pages：<https://whpoonad-cell.github.io/ordue/>**

- Repository：<https://github.com/whpoonad-cell/ordue>
- 每次 push 到 `main`，GitHub Actions 會自動建置並部署。
- 部署工作流程：`.github/workflows/deploy.yml`

目前使用 **Supabase 雲端登入與跨裝置同步**，同時保留本機快取。資料會先寫入瀏覽器，再自動同步到 Supabase；換裝置登入同一個帳號即可取回工作區。23:59 自動寄信與關閉瀏覽器後的背景推送仍需要額外服務。

## 帳號與跨裝置同步

- 第一次進入時建立 Supabase 帳號（名字、Email、密碼）。
- 登入後，任務、活動、專注紀錄、設定與獎勵卡會同步到雲端。
- 在另一部手機或電腦以同一組 Email／密碼登入，會自動下載最新工作區。
- 同一個瀏覽器開啟時，本機變更會在約 1 秒內同步；其他裝置重新聚焦或每 15 秒會拉取最新資料。
- 目前採 last-write-wins；若兩部裝置同時離線編輯，最後同步的版本會覆蓋其他版本。
- 首次在同一個瀏覽器註冊時，現有本機工作區會自動上傳到新帳號。

## 功能

- **登入／註冊**：第一次進入需建立本機帳號（名字、Email、密碼）；之後從登入頁回到工作區。
- **Today**：今日完成率（依主題色變化）、有效專注、今日節奏、今日活動與每日一句。
- **Tasks**：快速新增、6 組主題分類色、日／週／月／年重複、重複截止日、右側完整任務抽屜、子任務與備註。頁面上不另設新增任務按鈕，也沒有優先級。
- **Focus**：全螢幕沉浸計時、達標憑證、連勝火苗、本週專注圖表、每日輪換的星期文案。
- **Calendar**：Outlook 式週視圖（30 分鐘細線、60 分鐘粗線）、點擊／拖曳多選時段、雙擊新增活動；月曆、手機月／週檢視、香港 1823 假期、週日與假期整欄灰色、分類色、活動結束刪除線。日曆內只新增活動，不新增任務。
- **Reports**：自動整理完成／進行中／逾期任務與有效專注；可複製或使用郵件開啟。
- **Notify**：站內提醒、裝置通知（網站開啟或背景分頁時）。
- **Settings**：沿用舊版工作區設定版型、6 組主題色（主色＋淺色底共 12 個色值）、模組自由開關與排序、專注目標、獎勵卡圖片上傳與 4:3 裁切、成員名單。
- **Onboarding**：建立帳號後設定名字、工作區、每日目標與第一件事。
- **Feature Tour**：首次進入工作區後，以浮動小視窗逐項導覽功能；可從右上角問號或 Settings 重播。

已移除 Notes（連同 AI）、Meetings、團隊認可與三種使用模式。

## 重複任務規則

- 週期：每天、每週、每月、每年。
- 選擇週期後必須設定「重複至」。
- 完成重複任務時，自動建立下一次：
  - 保留標題、類別、時間、指派成員與重複設定
  - 子任務重新開始、專注分鐘歸零
  - 超過重複截止日後停止建立
- 取消完成時，同步移除尚未開始的下一次任務。

## 任務分類色

- 6 組主題色，每組包含主色＋淺色底，共 12 個色值。
- 新分類會自動取得下一組未使用的主題色；同一分類在任務、月曆、週視圖、日期抽屜與 Focus 任務選擇器中保持一致。
- 主題色同時套用到品牌、Topbar、Today 完成率卡片與 Focus。
- Settings 保留自訂主色與淺色底欄位。

## 香港假期與週日

- 資料來源：<https://www.1823.gov.hk/common/ical/gc/tc.ics>
- 由本地預覽伺服器的 `/api/holidays` 代理避開瀏覽器 CORS。
- 若靜態部署沒有代理，會嘗試 CORS 代理，最後使用內建的 2026–2027 假期作為離線備援。
- 所有週日視為公眾假期：月曆的週日格子整格灰色，週視圖的週日欄位整欄灰色；實際公眾假期也以同樣方式標示。
- 假期會出現在月曆、週視圖表頭與日期抽屜。

## 獎勵卡圖片

- Settings → 目標與獎勵可上傳獎勵卡圖片。
- 上傳後在固定 4:3 框內拖曳位置、使用滑桿縮放。
- 按下「使用這張圖片」後會輸出裁切後的圖片並儲存。

## 安裝到手機

ORDUE 已支援 PWA，可安裝到主畫面並以全螢幕 App 模式開啟。

### Android / Chrome

1. 用 Chrome 開啟 <https://whpoonad-cell.github.io/ordue/>。
2. 點右上角三點選單。
3. 選「安裝應用程式」或「加到主畫面」。
4. 也可以到 Settings → 品牌與外觀 →「安裝到手機主畫面」按「安裝 ORDUE」。

### iPhone / Safari

1. 用 Safari 開啟同一個網址。
2. 點分享按鈕。
3. 選「加到主畫面」。

PWA 需要的 `manifest.webmanifest`、192/512 圖示、Apple touch icon 與 Service Worker 都已包含在建置中。

## 本機執行

```bash
npm install
npm run dev
```

或建置後預覽（含假期代理）：

```bash
npm run typecheck
npm run build
node tools/serve.mjs
```

- 開發伺服器：`http://127.0.0.1:5173`
- 靜態預覽：`http://127.0.0.1:4173`

## 建置部署

```bash
npm run build
```

將 `dist/` 部署到任何靜態網站。`ordue-static-dist.zip` 是目前的建置壓縮檔。

### GitHub Pages

```bash
git push origin main
```

GitHub Actions 會自動執行：

1. `npm ci`
2. `npm run build`（`VITE_BASE_PATH=/<repo>/`）
3. 產生 `404.html` 與 `.nojekyll`
4. 上傳並部署到 GitHub Pages

`vite.config.ts` 使用 `VITE_BASE_PATH` 支援 repository 子路徑；`BrowserRouter` 會自動使用相同的 basename。若部署在靜態主機，`/api/holidays` 不會存在，系統會自動使用 CORS 代理與內建備援。

## 每日 23:59 自動工作彙報

排程已建立在 GitHub Actions：

- 每天香港時間 23:40 啟動 workflow，腳本等到 23:59 才讀取雲端資料並寄出。
- 收件人為該工作區擁有者的登入 Email。
- 彙報內容包含：今日完成、今天截止、逾期任務、今日活動與有效專注分鐘。
- 使用 Resend 寄信。
- 需要的 GitHub secrets：
  - `SUPABASE_SERVICE_ROLE_KEY`（已設定）
  - `RESEND_API_KEY`（已設定）
  - `ORDUE_FROM_EMAIL`（可選，預設 `ORDUE <onboarding@resend.dev>`）
- 可從 Actions →「Send ORDUE daily reports」→ Run workflow 手動乾跑或立即寄送。

已於 2026-11-29 完成實際寄送測試；Resend 預設使用 `onboarding@resend.dev` 寄件人。若之後要寄給多位使用者或使用自己的網域，需在 Resend 驗證寄件網域並設定 `ORDUE_FROM_EMAIL`。

### Resend 設定

1. 使用你註冊 ORDUE 的 Email 建立 Resend 帳號。
2. 驗證 Email。
3. 建立 API Key（Sending access）。
4. 把 API Key 加入 GitHub repository secret：`RESEND_API_KEY`。
5. 若只有自己的收件 Email，可直接使用 `onboarding@resend.dev` 作為寄件人；若要多位使用者或自己的網域，需在 Resend 驗證寄件網域並設定 `ORDUE_FROM_EMAIL`。

## Cloud / 跨裝置

已啟用：

- **Supabase Auth**：Email + 密碼登入、跨裝置工作區同步、Row Level Security。
- 工作區資料表：`public.ordue_workspaces`，每位使用者一列，`data jsonb` 儲存完整工作區。
- 登入後自動拉取雲端資料；本機變更 debounce 後上傳，其他裝置聚焦時與每 15 秒輪詢更新。
- GitHub Actions secrets：`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`。

仍需外部服務：

1. **自訂寄件網域**（可選）：目前使用 Resend 測試寄件人，只能寄給 Resend 帳號本人的 Email；要寄給其他使用者需驗證網域。
2. **VAPID / Web Push Function**：瀏覽器完全關閉時仍能收到裝置推播。

詳細資料庫、Edge Function 與 Web Push 設定見 [docs/CLOUD_SETUP.md](docs/CLOUD_SETUP.md)。

## 目前限制

- 跨裝置同步已可用，但採 last-write-wins，沒有衝突合併。
- 裝置通知需要使用者允許；網站完全關閉後不會有背景推送。
- 23:59 彙報已啟用；測試寄件人目前只能寄給 Resend 帳號本人的 Email。
