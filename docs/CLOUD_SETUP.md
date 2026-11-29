# ORDUE Cloud Setup

目前 ORDUE 已使用 Supabase 完成跨裝置登入與資料同步。這份文件保留設定與後續服務說明。

## 目前狀態

- **Supabase 專案**：已建立並連接。
- **登入**：Email + 密碼，已關閉 Email 確認步驟。
- **資料表**：`public.ordue_workspaces`，每位使用者一列，整包 `AppData` 存在 `data jsonb`。
- **安全**：已啟用 Row Level Security，每位使用者只能存取自己的資料列。
- **同步**：登入後自動載入；本機變更上傳；其他裝置聚焦或每 15 秒拉取。
- **GitHub Actions**：`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY` 已設為 repository secrets。

## 資料表

```sql
create table public.ordue_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
```

搭配 `ordue select/insert/update/delete own workspace` RLS policies，以及 `ordue_touch_updated_at` trigger。

## 仍待接上

### 23:59 工作彙報

需要 Resend 或 SMTP 憑證，再以 Supabase Cron / Edge Function 發送。

### 關閉瀏覽器後的通知

需要 VAPID 金鑰、`push_subscriptions` 資料表與 Edge Function；目前 PWA 與前端通知權限已完成。

## 環境變數

前端（GitHub Actions secrets 或 `.env.local`）：

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

絕對不要把 `service_role` 或 Supabase Personal Access Token 放進前端或 commit。
