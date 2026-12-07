/**
 * 微信手机号登录
 * 业务唯一用户 ID = phone（wechat_users 主键 / profiles.phone 唯一）
 * Secrets：WECHAT_APPID、WECHAT_SECRET
 */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { code, phoneCode = "", nickname = "", avatarUrl = "" } = await req.json();
    if (!code) return json({ error: "缺少微信 code" }, 400);
    if (!phoneCode) return json({ error: "缺少手机号授权 code" }, 400);

    const appId = Deno.env.get("WECHAT_APPID") || "";
    const appSecret = Deno.env.get("WECHAT_SECRET") || "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

    if (!appId || !appSecret) {
      return json({ error: "未配置 WECHAT_APPID / WECHAT_SECRET" }, 500);
    }
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "未配置 Supabase 服务密钥" }, 500);
    }

    const wxUrl =
      `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}` +
      `&secret=${appSecret}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
    const wxRes = await fetch(wxUrl);
    const wxData = await wxRes.json();
    if (wxData.errcode || !wxData.openid) {
      return json({ error: "微信登录失败", detail: wxData }, 401);
    }
    const openid = wxData.openid as string;
    const unionid = (wxData.unionid as string | undefined) || null;

    const accessToken = await getAccessToken(appId, appSecret);
    const phoneRes = await fetch(
      `https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${accessToken}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: phoneCode }),
      },
    );
    const phoneData = await phoneRes.json();
    if (phoneData.errcode && phoneData.errcode !== 0) {
      return json({ error: "获取手机号失败", detail: phoneData }, 401);
    }
    const phone =
      phoneData?.phone_info?.purePhoneNumber ||
      phoneData?.phone_info?.phoneNumber ||
      "";
    if (!phone) {
      return json({ error: "未解析到手机号", detail: phoneData }, 401);
    }

    const email = `${phone}@phone.wechat.local`;
    const password = await sha256(`${phone}:${serviceRoleKey}`);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    let { data: existingWx } = await admin
      .from("wechat_users")
      .select("phone, openid, user_id, login_count, nickname, avatar_url")
      .eq("phone", phone)
      .maybeSingle();

    if (!existingWx) {
      const { data: byOpenid } = await admin
        .from("wechat_users")
        .select("phone, openid, user_id, login_count, nickname, avatar_url")
        .eq("openid", openid)
        .maybeSingle();
      existingWx = byOpenid;
    }

    let userId = existingWx?.user_id as string | undefined;

    if (!userId) {
      const { data: byPhoneProfile } = await admin
        .from("profiles")
        .select("id")
        .eq("phone", phone)
        .maybeSingle();
      userId = byPhoneProfile?.id as string | undefined;
    }

    if (!userId) {
      const { data: byOpenidProfile } = await admin
        .from("profiles")
        .select("id")
        .eq("wechat_openid", openid)
        .maybeSingle();
      userId = byOpenidProfile?.id as string | undefined;
    }

    if (!userId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        phone,
        user_metadata: {
          phone,
          wechat_openid: openid,
          nickname: nickname || "微信用户",
          avatar_url: avatarUrl || "",
        },
        app_metadata: { provider: "wechat", phone, wechat_openid: openid },
      });

      if (createErr) {
        const { data: signInTry, error: signInErr } = await admin.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr || !signInTry.user) {
          return json({ error: "创建用户失败", detail: createErr.message }, 500);
        }
        userId = signInTry.user.id;
      } else {
        userId = created.user!.id;
      }

      const { data: ledger, error: ledgerErr } = await admin
        .from("ledgers")
        .insert({
          user_id: userId,
          name: "默认账本",
          icon: "book",
          color: "blue",
          is_default: true,
        })
        .select("id")
        .single();

      if (ledgerErr) {
        return json({ error: "创建默认账本失败", detail: ledgerErr.message }, 500);
      }

      const { error: profileErr } = await admin.from("profiles").upsert({
        id: userId,
        phone,
        wechat_openid: openid,
        nickname: nickname || "微信用户",
        avatar_url: avatarUrl || "",
        current_ledger_id: ledger.id,
      });

      if (profileErr) {
        return json({ error: "创建用户资料失败", detail: profileErr.message }, 500);
      }
    }

    const nowIso = new Date().toISOString();
    const nextCount = (existingWx?.login_count || 0) + 1;
    const finalNickname = nickname || existingWx?.nickname || "微信用户";
    const finalAvatar = avatarUrl || existingWx?.avatar_url || "";

    if (existingWx && existingWx.phone && existingWx.phone !== phone && existingWx.openid === openid) {
      await admin.from("wechat_users").delete().eq("openid", openid);
      existingWx = null;
    }

    const { data: wxUser, error: wxErr } = await admin
      .from("wechat_users")
      .upsert(
        {
          phone,
          openid,
          user_id: userId!,
          unionid,
          appid: appId,
          nickname: finalNickname,
          avatar_url: finalAvatar,
          last_login_at: nowIso,
          login_count: existingWx ? nextCount : 1,
          updated_at: nowIso,
        },
        { onConflict: "phone" },
      )
      .select("phone, openid, user_id, nickname, avatar_url, last_login_at, login_count")
      .single();

    if (wxErr) {
      return json({ error: "写入微信用户失败", detail: wxErr.message }, 500);
    }

    await admin
      .from("profiles")
      .update({
        phone,
        wechat_openid: openid,
        nickname: finalNickname,
        avatar_url: finalAvatar,
        updated_at: nowIso,
      })
      .eq("id", userId!);

    await admin.auth.admin.updateUserById(userId!, {
      password,
      email,
      phone,
      user_metadata: {
        phone,
        wechat_openid: openid,
        nickname: finalNickname,
        avatar_url: finalAvatar,
      },
      app_metadata: { provider: "wechat", phone, wechat_openid: openid },
    });

    const { data: sessionData, error: sessionErr } = await admin.auth.signInWithPassword({
      email,
      password,
    });

    if (sessionErr || !sessionData.session) {
      return json({ error: "签发会话失败", detail: sessionErr?.message }, 500);
    }

    const { data: profileRow } = await admin
      .from("profiles")
      .select("id, phone, nickname, avatar_url, currency, date_format, current_ledger_id, wechat_openid")
      .eq("id", userId!)
      .single();

    return json({
      session: sessionData.session,
      user: sessionData.user,
      profile: {
        ...profileRow,
        id: phone,
        phone,
        auth_id: userId,
        openid,
        wechat_openid: openid,
      },
      wechat_user: {
        ...wxUser,
        id: phone,
        phone,
      },
    });
  } catch (e) {
    return json({ error: "服务异常", detail: String(e) }, 500);
  }
});

async function getAccessToken(appId: string, appSecret: string) {
  const url =
    `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential` +
    `&appid=${appId}&secret=${appSecret}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.access_token) {
    throw new Error(`获取 access_token 失败: ${JSON.stringify(data)}`);
  }
  return data.access_token as string;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256(text: string) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
