-- 以 openid 作为微信用户表主键（后端业务 ID）
alter table public.wechat_users drop constraint if exists wechat_users_pkey;

do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='wechat_users' and column_name='id'
      and data_type='uuid'
  ) then
    alter table public.wechat_users drop column id;
  end if;
end $$;

alter table public.wechat_users add primary key (openid);

comment on column public.wechat_users.openid is '微信 openid，作为后端用户业务主键';
comment on column public.wechat_users.user_id is 'Supabase Auth UUID，仅用于 JWT/RLS';
