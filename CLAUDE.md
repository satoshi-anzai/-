# 勤怠管理システム

AI 学習目的で構築する勤怠管理アプリ。ユーザーが打刻・シフト/有給申請・給与確認を行い、管理者が承認・支払いを管理する。主眼はシステム機能の開発。UI は **PC ／スマホどちらで開いてもレイアウトが崩れない**こと（レスポンシブ）を満たせばよい。

---

## 技術スタック

| 領域           | 採用技術                                          |
| -------------- | ------------------------------------------------- |
| フレームワーク | **Next.js**（App Router、TypeScript）             |
| スタイリング   | **Tailwind CSS**（モバイルファースト）            |
| DB / 認証      | **Supabase**（PostgreSQL + Supabase Auth + RLS）  |
| PDF 生成       | **クライアント側**（`jspdf` + `html2canvas` または `html2pdf.js`） |
| デプロイ       | Vercel（想定）                                    |

---

## 画面要件

### ユーザー画面

| #   | 機能           | 内容                                                                                       |
| --- | -------------- | ------------------------------------------------------------------------------------------ |
| ①   | 打刻           | 出勤・退勤時刻を記録。ボタンタップで現在時刻を保存。                                       |
| ②   | 交通費登録     | 経路と往復金額を登録／設定。**打刻回数 × 往復金額** で月ごとに自動積み上げ。               |
| ③   | シフト申請     | 希望日と時間帯を入力 → ステータス「申請中」で送信。管理者の承認後に確定。                  |
| ④   | シフトカレンダー | 確定シフトを月単位カレンダーで一覧表示。タップで詳細表示。                                 |
| ⑤   | 有給申請       | 取得希望日と理由を入力 → ステータス「申請中」で送信。                                      |
| ⑥   | 給料明細       | 「基本給 + 交通費 − 控除」を画面表示し、**PDF ダウンロード**可能。                         |

### 管理者画面

| #   | 機能             | 内容                                                          |
| --- | ---------------- | ------------------------------------------------------------- |
| ①   | シフト承認       | ユーザー③の申請一覧から承認 / 却下。                          |
| ②   | 有給承認         | ユーザー⑤の申請一覧から承認 / 却下。                          |
| ③   | 給与明細支払い   | 各ユーザーの明細を「未払い → 支払い済」に更新。               |

### ステータス遷移

- **シフト・有給**：`申請中` → `承認` / `却下`（承認は「確定」と表記する画面もあり）
- **給与明細**：`未払い` → `支払い済`

---

## レスポンシブ要件

PC とスマホのどちらで開いてもレイアウトが崩れない、を満たせばよい。デザインに凝る必要はなく、以下の最低ラインを守る。

- **コンテナ幅は可変**：固定幅（`w-[600px]` のような px 固定）を使わず、`w-full` + `max-w-*` で広いときは中央寄せ、狭いときはフィットさせる。
- **横スクロールを発生させない**：`body` で `overflow-x-hidden`。要素が画面幅を超えないよう、テーブル等はラッパに `overflow-x-auto` を付ける。
- **Tailwind のブレークポイント運用**：素のクラスを狭い画面用、`md:` `lg:` で広い画面用に書く（モバイル → デスクトップへ広げる順）。
- **テーブル系の長い列**：必要に応じて `overflow-x-auto` で内側スクロールにする、または狭い時はカード表示に切り替える。
- **viewport meta**：`app/layout.tsx` の `metadata.viewport` で `width=device-width, initial-scale=1` を明示。
- **動作確認**：Chrome DevTools のレスポンシブモードで「狭い幅（≈375px）」「タブレット（≈768px）」「PC（≈1280px）」の 3 段で崩れないことを目視確認。

---

## データモデル（Supabase スキーマ案）

```
profiles         (id, email, name, role: 'user' | 'admin', base_salary, created_at)
time_records     (id, user_id, clock_in, clock_out, date, created_at)
commute_routes   (id, user_id, name, round_trip_fare, is_active)
shift_requests   (id, user_id, date, start_time, end_time, status: 'pending'|'approved'|'rejected', created_at)
leave_requests   (id, user_id, date, reason, status: 'pending'|'approved'|'rejected', created_at)
payslips         (id, user_id, year_month, base_salary, commute_total, deduction, net_amount,
                  status: 'unpaid'|'paid', paid_at, created_at)
```

- `role = 'admin'` のレコードのみ管理者画面にアクセス可能。
- **Row Level Security (RLS)** を全テーブルで有効化。ユーザーは自分の行のみ参照／更新、admin は全行参照／更新。

---

## ディレクトリ構成（想定）

```
app/
  (user)/
    clock/          # ①打刻
    commute/        # ②交通費
    shift/
      request/      # ③シフト申請
      calendar/     # ④シフトカレンダー
    leave/          # ⑤有給申請
    payslip/        # ⑥給料明細（PDF 出力）
  (admin)/
    shift/          # ①シフト承認
    leave/          # ②有給承認
    payslip/        # ③支払い管理
  api/
  layout.tsx
  page.tsx          # ログイン or ホーム振り分け
components/
  ui/               # Button, Card, Input など共通 UI（モバイルファースト前提）
  calendar/
  payslip/
lib/
  supabase/         # supabase client (browser / server)
  pdf/              # jsPDF ラッパ
```

---

## 開発ルール

- **言語**: TypeScript（`any` 禁止、`strict` 有効）。
- **コンポーネント**: Server Components をデフォルトとし、ユーザー操作のある画面のみ `"use client"`。
- **環境変数**: `.env.local` に Supabase の URL / anon key / service role key（サーバーのみ）。コミット禁止。
- **コミット前**: `npm run lint` と `npm run build` が通ること。
- **コメント**: 「なぜ」を書く。「何を」はコードで表現する。
