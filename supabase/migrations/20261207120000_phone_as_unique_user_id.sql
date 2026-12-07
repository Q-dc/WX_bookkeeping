-- 手机号作为唯一业务用户 ID
alter table public.profiles add column if not exists phone text;

update public.profiles p
set phone = w.phone
from public.wechat_users w
where w.user_id = p.id
  and (p.phone is null or p.phone = '');

update public.profiles
set phone = 'pending:' || id::text
where phone is null or phone = '';

alter table public.profiles alter column phone set not null;
create unique index if not exists uq_profiles_phone on public.profiles(phone);
comment on column public.profiles.phone is '手机号，业务唯一用户 ID';

-- wechat_users 主键改为 phone
alter table public.wechat_users drop constraint if exists wechat_users_pkey;
alter table public.wechat_users add primary key (phone);

create unique index if not exists uq_wechat_users_openid on public.wechat_users(openid);

comment on table public.wechat_users is '微信用户表：phone 为唯一业务用户 ID';
comment on column public.wechat_users.phone is '手机号，唯一用户 ID（主键）';
comment on column public.wechat_users.openid is '微信 openid，仅用于身份绑定';
comment on column public.wechat_users.user_id is 'Supabase Auth UUID，仅用于 JWT/RLS';
