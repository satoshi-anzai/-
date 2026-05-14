# 勤怠管理システム

Next.js (App Router) + Supabase + Tailwind CSS で作る、学習用の勤怠管理アプリ。
要件の詳細は [`CLAUDE.md`](./CLAUDE.md) を参照。

---

## セットアップ

### 1. Supabase プロジェクトを作る

1. <https://supabase.com/> でプロジェクトを作成。
2. **Project Settings → API** から下記をコピーする。
   - `Project URL`
   - `anon public` キー
   - `service_role` キー（サーバー専用、絶対にクライアントに置かない）

### 2. 環境変数

ルートに `.env.local` を作成し、以下を埋める（`.env.local.example` がテンプレ）。

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### 3. DB スキーマを流す

Supabase Studio の **SQL Editor** で `supabase/migrations/0001_init.sql` の中身を実行する。
これで以下が作成される：

- テーブル：`profiles`, `time_records`, `commute_routes`, `shift_requests`, `leave_requests`, `payslips`
- トリガー：サインアップ時に `profiles` を自動作成
- RLS：自分のデータのみ参照／更新、admin は全件可

### 4. 起動

```powershell
npm install
npm run dev
```

`http://localhost:3000` を開く。

### 5. 管理者ユーザーを作る

1. アプリで通常通り新規登録する。
2. Supabase Studio の **Table Editor** で対象ユーザーの `profiles.role` を `admin` に手動で書き換える。
3. 再ログインするとホームに「管理者機能」セクションが現れる。

---

## 画面構成

| URL                  | 役割     | 内容                                            |
| -------------------- | -------- | ----------------------------------------------- |
| `/login`             | 全員     | ログイン                                        |
| `/signup`            | 全員     | 新規登録                                        |
| `/`                  | 全員     | ホーム（メニュー）                              |
| `/clock`             | ユーザー | 打刻（出勤・退勤）                              |
| `/commute`           | ユーザー | 交通費の経路登録、今月の累計表示                |
| `/shift/request`     | ユーザー | シフト申請、申請履歴                            |
| `/shift/calendar`    | ユーザー | 承認済みシフトを月カレンダー表示                |
| `/leave`             | ユーザー | 有給申請、申請履歴                              |
| `/payslip`           | ユーザー | 給料明細表示、PDF ダウンロード                  |
| `/admin/shift`       | 管理者   | シフト申請の承認／却下                          |
| `/admin/leave`       | 管理者   | 有給申請の承認／却下                            |
| `/admin/payslip`     | 管理者   | 明細発行（交通費は自動計算）、支払い済への更新  |

---

## ステータス

- **シフト・有給**：`申請中` → `承認 / 却下`
- **給与明細**：`未払い` → `支払い済`

---

## ディレクトリ

```
app/
  (app)/                # ログイン後の画面（layout で max-width 制御）
    admin/              # 管理者画面（layout で role=admin チェック）
    clock/  commute/  leave/  payslip/  shift/
    layout.tsx
  login/  signup/  auth/signout/
  layout.tsx page.tsx globals.css
components/
  ui/                   # Button, Card, Input, StatusBadge
  PageHeader.tsx
lib/
  supabase/             # client / server / middleware / types
  date.ts
supabase/
  migrations/0001_init.sql
middleware.ts           # 未ログイン時に /login へリダイレクト
```

---

## 開発コマンド

```powershell
npm run dev        # 開発サーバー
npm run build      # 本番ビルド
npm run start      # 本番起動（要 build）
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

---

## レスポンシブ

PC / スマホどちらで開いても崩れないよう、`max-w-screen-md` のコンテナと Tailwind のモバイル → デスクトップ順のクラス指定で組んでいる。
DevTools のレスポンシブモードで以下 3 段を見ると確認しやすい：

- 狭い（≈375px）
- タブレット（≈768px）
- PC（≈1280px）
