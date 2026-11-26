# ORDUE Cloud Setup

這份文件說明從 local-first 版本升級為跨裝置工作區所需的最小雲端設定。

## 建議架構

- **Supabase**：Email 登入、Postgres、Row Level Security、Realtime、Edge Functions、Cron。
- **Resend**：每日 23:59 工作彙報郵件（需驗證寄件網域）。
- **Web Push**：VAPID 金鑰；由 Supabase Edge Function 依裝置訂閱發送。
- **Vercel / Netlify / Cloudflare Pages**：部署 `dist`，提供穩定 HTTPS 與 serverless 代理 `/api/holidays`。

## 需要的資料

請準備：

1. `SUPABASE_URL`
2. `SUPABASE_ANON_KEY`
3. `SUPABASE_SERVICE_ROLE_KEY`（只放在 server／Edge Function，不可進前端）
4. `RESEND_API_KEY`
5. 已驗證的寄件地址，例如 `reports@your-domain.com`
6. 部署網域（Web Push 必須 HTTPS）

VAPID 公私鑰可由部署端產生，不需要外部帳戶：

```bash
npx web-push generate-vapid-keys
```

## 資料表草案

```sql
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  email text,
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

create policy "owner can read own workspace"
on public.workspaces for select
using (auth.uid() = owner_id);

create policy "owner can update own workspace"
on public.workspaces for update
using (auth.uid() = owner_id);
```

建議把 `AppData` 整包存成 `data jsonb`，以 `updated_at` 做 last-write-wins；若要多人即時協作，再拆成任務／活動資料表並使用 Supabase Realtime。

## 23:59 彙報

1. 建立 Edge Function `send-daily-report`。
2. 查詢訂閱使用者的 `email` 與當日 `data`。
3. 產生工作彙報文字，呼叫 Resend API。
4. 使用 Supabase Cron 於 `Asia/Hong_Kong` 每日 23:59 呼叫：

```sql
select cron.schedule(
  'ordue-daily-report',
  '59 23 * * *',
  $$select net.http_post(
    url := 'https://<project>.supabase.co/functions/v1/send-daily-report',
    headers := '{"Authorization":"Bearer <service-role-key>"}'::jsonb
  )$$
);
```

## Web Push

1. 前端在 Notify 頁請求 `Notification.requestPermission()`，取得 `PushSubscription`。
2. 將 subscription 存到 `push_subscriptions` 表（包含 user_id）。
3. Edge Function 使用 `web-push` 與 VAPID 私鑰發送。
4. Service Worker 的 `push` event 顯示通知。
5. 任務提醒／每日摘要由 Cron 或資料庫 Webhook 觸發。

目前專案已包含 `public/sw.js` 與前端裝置通知權限流程；只缺後端訂閱儲存與 push 發送。

## 登入流程

目前已有本機登入／註冊界面：帳號、Email、密碼雜湊與登入狀態都存在此瀏覽器。這能滿足第一次進入的註冊流程，但不同裝置仍是各自的本機帳號。

接上 Supabase 後建議改為：

1. Email Magic Link 或 Email + Password 註冊。
2. 登入後以 `auth.uid()` 載入／建立 `workspaces`。
3. Onboarding 姓名、Email、工作區名稱寫入 workspace。
4. 首次載入後顯示 Feature Tour。

## 部署

1. 設定環境變數：
   - 前端：`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`
   - Edge Functions／Server：`SUPABASE_SERVICE_ROLE_KEY`、`RESEND_API_KEY`、`ORDUE_FROM_EMAIL`、`VAPID_PUBLIC_KEY`、`VAPID_PRIVATE_KEY`
2. 前端建置：`npm run build`。
3. 將 `dist/` 部署到 HTTPS 網域。
4. 在 Supabase 設定 Site URL 與 Redirect URLs。
5. 在 Notify 頁允許裝置通知，建立 push subscription。

## 目前已完成的前置工作

- 收集使用者 Email（Onboarding 與 Member 資料）。
- 自動工作彙報頁面與 mailto 寄出。
- 瀏覽器通知權限、`public/sw.js`、網站開啟／背景分頁時的裝置通知。
- 香港假期代理與離線備援。
- Feature Tour 與完整前端模組化。

## 尚未完成

- 真正的雲端登入／資料同步。
- 排程寄信與郵件供應商。
- 完全關閉瀏覽器後的 Web Push。
- 永久 HTTPS 部署與網域。
