# 轻记账

按 Figma 记账设计重建的 uni-app 微信小程序，后端使用 Supabase，微信登录后按用户隔离账本与账单。

## 功能

- 微信一键登录（openid 绑定 Supabase 用户）
- 多账本切换 / 新建
- 记一笔（收入/支出 + 分类 + 备注）
- 账单列表、本月汇总、分类统计
- 设置：清空数据、退出登录

## 本地配置

1. 复制 `.env.example` 为 `.env`，填入 `VUE_APP_SUPABASE_URL` / `VUE_APP_SUPABASE_ANON_KEY`（项目：`WX_newyear_hd`）
2. 在 [Supabase Dashboard → Edge Functions → Secrets](https://supabase.com/dashboard/project/vajzrsqungphzoyuobzi/functions) 配置：
   - `WECHAT_APPID` = 小程序 AppID（`wx3af20cecd46583a2`）
   - `WECHAT_SECRET` = 小程序 AppSecret
3. HBuilderX 运行到微信开发者工具

## 后端结构

| 表 | 说明 |
| --- | --- |
| `profiles` | 微信用户资料，含 `wechat_openid`、当前账本 |
| `ledgers` | 用户账本 |
| `categories` | 公共收支分类 |
| `records` | 账单记录（RLS：仅本人可读写） |

Edge Function：`wechat-login`（`code` → openid → 创建/绑定用户 → 签发 session）
