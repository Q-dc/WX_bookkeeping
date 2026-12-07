-- 记账应用：删除旧祝福表，重建多租户账本 schema + RLS + 分类种子

drop table if exists public.blessings cascade;
drop table if exists public.relations cascade;
drop table if exists public.genders cascade;
drop table if exists public.todos cascade;

-- 用户资料（绑定微信 openid）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  wechat_openid text not null unique,
  nickname text not null default '',
  avatar_url text not null default '',
  currency text not null default 'CNY',
  date_format text not null default 'yyyy-MM-dd',
  current_ledger_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 账本（按用户隔离）
create table if not exists public.ledgers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'book',
  color text not null default 'blue',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- 当前账本外键（延后添加，避免循环依赖）
do $$ begin
  alter table public.profiles
    drop constraint if exists profiles_current_ledger_id_fkey;
  alter table public.profiles
    add constraint profiles_current_ledger_id_fkey
    foreign key (current_ledger_id) references public.ledgers(id) on delete set null;
exception when others then null;
end $$;

-- 公共分类
create table if not exists public.categories (
  id text primary key,
  type text not null check (type in ('expense', 'income')),
  name text not null,
  icon text not null,
  color text not null,
  bg text not null,
  sort_order int not null default 0
);

-- 账单记录
create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ledger_id uuid not null references public.ledgers(id) on delete cascade,
  category_id text not null references public.categories(id),
  type text not null check (type in ('expense', 'income')),
  amount numeric(12,2) not null check (amount >= 0),
  note text not null default '',
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_ledgers_user on public.ledgers(user_id);
create index if not exists idx_records_user on public.records(user_id);
create index if not exists idx_records_ledger on public.records(ledger_id);
create index if not exists idx_records_recorded_at on public.records(recorded_at desc);

-- 开启 RLS
alter table public.profiles enable row level security;
alter table public.ledgers enable row level security;
alter table public.categories enable row level security;
alter table public.records enable row level security;

-- profiles 策略
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ledgers 策略
drop policy if exists ledgers_select_own on public.ledgers;
drop policy if exists ledgers_insert_own on public.ledgers;
drop policy if exists ledgers_update_own on public.ledgers;
drop policy if exists ledgers_delete_own on public.ledgers;
create policy ledgers_select_own on public.ledgers for select to authenticated using (user_id = auth.uid());
create policy ledgers_insert_own on public.ledgers for insert to authenticated with check (user_id = auth.uid());
create policy ledgers_update_own on public.ledgers for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ledgers_delete_own on public.ledgers for delete to authenticated using (user_id = auth.uid());

-- categories 公开可读
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select to anon, authenticated using (true);

-- records 策略
drop policy if exists records_select_own on public.records;
drop policy if exists records_insert_own on public.records;
drop policy if exists records_update_own on public.records;
drop policy if exists records_delete_own on public.records;
create policy records_select_own on public.records for select to authenticated using (user_id = auth.uid());
create policy records_insert_own on public.records for insert to authenticated with check (user_id = auth.uid());
create policy records_update_own on public.records for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy records_delete_own on public.records for delete to authenticated using (user_id = auth.uid());

-- 分类种子（与 Figma 设计一致）
insert into public.categories (id, type, name, icon, color, bg, sort_order) values
  ('e1', 'expense', '交通', 'car', '#3b82f6', '#eff6ff', 1),
  ('e2', 'expense', '居住', 'home', '#f59e0b', '#fffbeb', 2),
  ('e3', 'expense', '通讯', 'phone', '#10b981', '#ecfdf5', 3),
  ('e4', 'expense', '餐饮', 'utensils', '#f43f5e', '#fff1f2', 4),
  ('e5', 'expense', '购物', 'shopping', '#a855f7', '#faf5ff', 5),
  ('e6', 'expense', '娱乐', 'game', '#06b6d4', '#ecfeff', 6),
  ('e7', 'expense', '医疗', 'plus', '#ec4899', '#fdf2f8', 7),
  ('e8', 'expense', '咖啡', 'coffee', '#b45309', '#fef3c7', 8),
  ('e9', 'expense', '其他', 'more', '#78716c', '#f5f5f4', 9),
  ('i1', 'income', '工资', 'banknote', '#10b981', '#ecfdf5', 1),
  ('i2', 'income', '兼职', 'wallet', '#f59e0b', '#fffbeb', 2),
  ('i3', 'income', '理财', 'trend', '#3b82f6', '#eff6ff', 3),
  ('i4', 'income', '礼金', 'gift', '#f43f5e', '#fff1f2', 4),
  ('i5', 'income', '其他', 'more', '#78716c', '#f5f5f4', 5)
on conflict (id) do update set
  type = excluded.type,
  name = excluded.name,
  icon = excluded.icon,
  color = excluded.color,
  bg = excluded.bg,
  sort_order = excluded.sort_order;
