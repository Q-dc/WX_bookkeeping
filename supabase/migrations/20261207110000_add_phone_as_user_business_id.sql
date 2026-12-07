-- 手机号作为业务用户 ID
alter table public.wechat_users add column if not exists phone text;

update public.wechat_users
set phone = coalesce(nullif(phone, ''), 'openid:' || openid)
where phone is null or phone = '';

alter table public.wechat_users alter column phone set not null;

create unique index if not exists uq_wechat_users_phone on public.wechat_users(phone);

comment on column public.wechat_users.phone is '微信授权手机号，作为后端业务用户 ID';
comment on column public.wechat_users.openid is '微信 openid，用于绑定小程序身份';
