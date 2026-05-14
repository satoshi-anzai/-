-- =============================================================
-- 勤怠管理システム 初期スキーマ
-- 実行方法:
--   Supabase Studio の SQL Editor にこのファイルの中身を貼って実行する。
-- =============================================================

-- 共通: updated_at 自動更新用関数（将来必要になった場合に備えて）
create extension if not exists "pgcrypto";

-- -------------------------------------------------------------
-- profiles : auth.users と 1:1 のメタ情報
-- -------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  name         text,
  role         text not null default 'user' check (role in ('user','admin')),
  base_salary  integer not null default 0,
  created_at   timestamptz not null default now()
);

-- auth.users に新規登録されたとき profiles を自動作成
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------------------------------------------------------------
-- time_records : 打刻（1 日 1 レコード、出勤・退勤を 1 行に保存）
-- -------------------------------------------------------------
create table if not exists public.time_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  date        date not null,
  clock_in    timestamptz,
  clock_out   timestamptz,
  created_at  timestamptz not null default now(),
  unique (user_id, date)
);
create index if not exists time_records_user_date_idx on public.time_records (user_id, date);

-- -------------------------------------------------------------
-- commute_routes : 交通費（経路・往復金額）
-- -------------------------------------------------------------
create table if not exists public.commute_routes (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  name             text not null,
  round_trip_fare  integer not null check (round_trip_fare >= 0),
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);

-- -------------------------------------------------------------
-- shift_requests : シフト申請
-- -------------------------------------------------------------
create table if not exists public.shift_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  date        date not null,
  start_time  time not null,
  end_time    time not null,
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now()
);
create index if not exists shift_requests_user_idx on public.shift_requests (user_id, date);
create index if not exists shift_requests_status_idx on public.shift_requests (status);

-- -------------------------------------------------------------
-- leave_requests : 有給申請
-- -------------------------------------------------------------
create table if not exists public.leave_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  date        date not null,
  reason      text not null,
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now()
);
create index if not exists leave_requests_user_idx on public.leave_requests (user_id, date);
create index if not exists leave_requests_status_idx on public.leave_requests (status);

-- -------------------------------------------------------------
-- payslips : 給与明細
-- -------------------------------------------------------------
create table if not exists public.payslips (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  year_month      text not null,  -- 'YYYY-MM'
  base_salary     integer not null default 0,
  commute_total   integer not null default 0,
  deduction       integer not null default 0,
  net_amount      integer not null default 0,
  status          text not null default 'unpaid' check (status in ('unpaid','paid')),
  paid_at         timestamptz,
  created_at      timestamptz not null default now(),
  unique (user_id, year_month)
);
create index if not exists payslips_status_idx on public.payslips (status);

-- =============================================================
-- Row Level Security
-- =============================================================
alter table public.profiles         enable row level security;
alter table public.time_records     enable row level security;
alter table public.commute_routes   enable row level security;
alter table public.shift_requests   enable row level security;
alter table public.leave_requests   enable row level security;
alter table public.payslips         enable row level security;

-- 共通: admin 判定関数（自分の profiles.role を見る）
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---- profiles ----
drop policy if exists "profiles read self or admin" on public.profiles;
create policy "profiles read self or admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles update self" on public.profiles;
create policy "profiles update self"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles admin update all" on public.profiles;
create policy "profiles admin update all"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- ---- time_records ----
drop policy if exists "time_records owner or admin select" on public.time_records;
create policy "time_records owner or admin select"
  on public.time_records for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "time_records owner insert" on public.time_records;
create policy "time_records owner insert"
  on public.time_records for insert
  with check (auth.uid() = user_id);

drop policy if exists "time_records owner update" on public.time_records;
create policy "time_records owner update"
  on public.time_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---- commute_routes ----
drop policy if exists "commute owner all" on public.commute_routes;
create policy "commute owner all"
  on public.commute_routes for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- ---- shift_requests ----
drop policy if exists "shift owner select" on public.shift_requests;
create policy "shift owner select"
  on public.shift_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "shift owner insert" on public.shift_requests;
create policy "shift owner insert"
  on public.shift_requests for insert
  with check (auth.uid() = user_id);

drop policy if exists "shift owner update pending" on public.shift_requests;
create policy "shift owner update pending"
  on public.shift_requests for update
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id);

drop policy if exists "shift admin update" on public.shift_requests;
create policy "shift admin update"
  on public.shift_requests for update
  using (public.is_admin())
  with check (public.is_admin());

-- ---- leave_requests ----
drop policy if exists "leave owner select" on public.leave_requests;
create policy "leave owner select"
  on public.leave_requests for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "leave owner insert" on public.leave_requests;
create policy "leave owner insert"
  on public.leave_requests for insert
  with check (auth.uid() = user_id);

drop policy if exists "leave owner update pending" on public.leave_requests;
create policy "leave owner update pending"
  on public.leave_requests for update
  using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id);

drop policy if exists "leave admin update" on public.leave_requests;
create policy "leave admin update"
  on public.leave_requests for update
  using (public.is_admin())
  with check (public.is_admin());

-- ---- payslips ----
drop policy if exists "payslips owner select" on public.payslips;
create policy "payslips owner select"
  on public.payslips for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "payslips admin insert" on public.payslips;
create policy "payslips admin insert"
  on public.payslips for insert
  with check (public.is_admin());

drop policy if exists "payslips admin update" on public.payslips;
create policy "payslips admin update"
  on public.payslips for update
  using (public.is_admin())
  with check (public.is_admin());
