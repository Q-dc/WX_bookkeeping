-- 微信用户登记表（openid 绑定、登录记录）
create table if not exists public.wechat_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  openid text not null unique, -- 微信 openid
  unionid text, -- 开放平台 unionid（可选）
  nickname text not null default '', -- 昵称
  avatar_url text not null default '', -- 头像
  appid text not null default '', -- 小程序 AppID
  last_login_at timestamptz not null default now(), -- 最近登录
  login_count int not null default 1, -- 登录次数
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wechat_users_openid on public.wechat_users(openid);
create index if not exists idx_wechat_users_user_id on public.wechat_users(user_id);

alter table public.wechat_users enable row level security;

drop policy if exists wechat_users_select_own on public.wechat_users;
create policy wechat_users_select_own on public.wechat_users
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists wechat_users_update_own on public.wechat_users;
create policy wechat_users_update_own on public.wechat_users
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

comment on table public.wechat_users is '微信用户表：记录 openid/unionid/昵称头像与登录次数';
