-- 新年祝福目录表：关系 / 性别 / 祝福语
-- 关系选项表
create table if not exists public.relations (
  id bigserial primary key,
  name text not null unique,
  img text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 性别选项表
create table if not exists public.genders (
  id bigserial primary key,
  name text not null unique,
  img text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 祝福语表：gender_name/relation_name 为空表示通用祝福
create table if not exists public.blessings (
  id bigserial primary key,
  content text not null,
  gender_name text null,
  relation_name text null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists blessings_gender_relation_idx
  on public.blessings (gender_name, relation_name);

create index if not exists blessings_common_idx
  on public.blessings (sort_order)
  where gender_name is null and relation_name is null;

-- 开启 RLS
alter table public.relations enable row level security;
alter table public.genders enable row level security;
alter table public.blessings enable row level security;

-- 公开只读（目录数据）
create policy "relations_public_read"
  on public.relations for select
  to anon, authenticated
  using (true);

create policy "genders_public_read"
  on public.genders for select
  to anon, authenticated
  using (true);

create policy "blessings_public_read"
  on public.blessings for select
  to anon, authenticated
  using (true);

-- Data API 授权
grant select on public.relations to anon, authenticated;
grant select on public.genders to anon, authenticated;
grant select on public.blessings to anon, authenticated;
