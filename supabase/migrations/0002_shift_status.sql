-- =============================================================
-- 0002: shift_requests のステータスを 5 値に拡張
--   pending / approved / rejected / cancel_pending / cancelled
-- =============================================================

-- check 制約を貼り直し
alter table public.shift_requests
  drop constraint if exists shift_requests_status_check;
alter table public.shift_requests
  add constraint shift_requests_status_check
  check (status in ('pending','approved','rejected','cancel_pending','cancelled'));

-- owner の更新ポリシー: 自分のレコードなら更新可（具体的な遷移制御はアプリ側で）
drop policy if exists "shift owner update pending" on public.shift_requests;
drop policy if exists "shift owner update" on public.shift_requests;
create policy "shift owner update"
  on public.shift_requests for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- delete は pending のみ（既存挙動を維持）
drop policy if exists "shift owner delete pending" on public.shift_requests;
create policy "shift owner delete pending"
  on public.shift_requests for delete
  using (auth.uid() = user_id and status = 'pending');
