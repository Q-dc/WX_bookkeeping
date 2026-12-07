/**
 * 微信手机号登录：getPhoneNumber + uni.login
 * 业务用户 ID = 手机号
 */
import { supabase, FUNCTIONS_URL } from '@/utils/supabase.js'

const SESSION_KEY = 'ledger_session'
const PROFILE_KEY = 'ledger_profile'
const PHONE_KEY = 'ledger_phone'

/**
 * 强制把本地 access_token 写进客户端请求头与 auth storage
 * @param {object} session
 */
function forceAuthHeader(session) {
	if (!session?.access_token) return
	const packed = {
		...session,
		expires_at:
			session.expires_at ||
			Math.floor(Date.now() / 1000) + (session.expires_in || 3600)
	}
	uni.setStorageSync('supabase.auth.token', JSON.stringify(packed))
	if (supabase.headers) {
		supabase.headers.Authorization = `Bearer ${session.access_token}`
	}
}

/**
 * 注入 session（uni 适配器无 setSession）
 * @param {object} session
 */
async function applySession(session) {
	if (!session?.access_token && !session?.refresh_token) {
		throw new Error('会话无效')
	}
	// 先强制写入，保证后续 REST 带上用户 JWT
	forceAuthHeader(session)

	if (session.refresh_token) {
		const { data, error } = await supabase.auth.refreshSession(session.refresh_token)
		if (!error && data?.session) {
			forceAuthHeader(data.session)
			uni.setStorageSync(SESSION_KEY, data.session)
			return data.session
		}
	}
	return session
}

/** 读取当前可用 access_token */
function getAccessToken() {
	const session = getLocalSession() || {}
	return session.access_token || ''
}

/**
 * 解析当前 auth 用户 uuid
 * @returns {Promise<string>}
 */
async function resolveAuthId() {
	const local = getLocalProfile() || {}
	if (local.auth_id) return local.auth_id

	const { data, error } = await supabase.auth.getUser()
	if (!error && data?.user?.id) {
		const next = { ...local, auth_id: data.user.id }
		setLocalProfile(next)
		return data.user.id
	}

	const session = getLocalSession()
	if (session?.user?.id) return session.user.id

	throw new Error('未登录或会话失效，请重新登录')
}

/**
 * 获取微信登录 code
 * @returns {Promise<string>}
 */
function fetchWxCode() {
	return new Promise((resolve, reject) => {
		uni.login({
			provider: 'weixin',
			success: (res) => {
				if (res.code) resolve(res.code)
				else reject(new Error('获取微信 code 失败'))
			},
			fail: reject
		})
	})
}

/**
 * 手机号一键登录
 * @param {string} phoneCode - getPhoneNumber 返回的 code
 */
export async function loginWithPhone(phoneCode) {
	if (!phoneCode) throw new Error('未获取到手机号授权码')

	const wxCode = await fetchWxCode()
	const anonKey = process.env.VUE_APP_SUPABASE_ANON_KEY || ''

	const res = await new Promise((resolve, reject) => {
		uni.request({
			url: `${FUNCTIONS_URL}/wechat-login`,
			method: 'POST',
			header: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${anonKey}`,
				apikey: anonKey
			},
			data: {
				code: wxCode,
				phoneCode
			},
			success: resolve,
			fail: reject
		})
	})

	const body = res.data || {}
	if (res.statusCode >= 400 || body.error) {
		const detail = body.detail
			? ` (${typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)})`
			: ''
		throw new Error((body.error || '登录失败') + detail)
	}

	const { session, profile, wechat_user: wxUser } = body
	if (!session) throw new Error('未返回会话')

	const phone = wxUser?.phone || profile?.phone || ''
	if (!phone) throw new Error('未返回手机号')

	const localProfile = {
		...(profile || {}),
		id: phone,
		phone,
		auth_id: profile?.auth_id || wxUser?.user_id || session?.user?.id || '',
		openid: wxUser?.openid || profile?.openid || '',
		nickname: wxUser?.nickname || profile?.nickname || '微信用户',
		avatar_url: wxUser?.avatar_url || profile?.avatar_url || ''
	}

	uni.setStorageSync(SESSION_KEY, session)
	uni.setStorageSync(PROFILE_KEY, localProfile)
	uni.setStorageSync(PHONE_KEY, phone)

	await applySession(session)
	return { session, profile: localProfile, phone }
}

/**
 * 更新昵称/头像（个人中心）
 * 走 Edge Function update-profile，避免小程序端 RLS 写失败
 * @param {{ nickname?: string, avatarUrl?: string, localAvatar?: string }} payload
 */
export async function updateUserProfile(payload = {}) {
	await restoreSession()
	const profile = getLocalProfile() || {}
	const authId = await resolveAuthId()
	const accessToken = getAccessToken()
	if (!accessToken) throw new Error('登录已失效，请重新登录')

	let avatarUrl = payload.avatarUrl || ''
	if (payload.localAvatar) {
		avatarUrl = await uploadAvatar(payload.localAvatar, authId)
		if (!avatarUrl) throw new Error('头像上传失败，请重试')
	}

	const nickname =
		payload.nickname != null ? String(payload.nickname).trim() : ''
	if (!nickname && !avatarUrl) {
		throw new Error('没有可保存的修改')
	}

	const anonKey = process.env.VUE_APP_SUPABASE_ANON_KEY || ''
	const res = await new Promise((resolve, reject) => {
		uni.request({
			url: `${FUNCTIONS_URL}/update-profile`,
			method: 'POST',
			header: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${accessToken}`,
				apikey: anonKey
			},
			data: {
				nickname,
				avatarUrl
			},
			success: resolve,
			fail: reject
		})
	})

	const body = res.data || {}
	if (res.statusCode >= 400 || body.error) {
		throw new Error(body.error || '更新资料失败')
	}

	const updated = body.profile || {}
	const phone = updated.phone || profile.phone || getPhone()
	const next = {
		...profile,
		...updated,
		id: phone || profile.id,
		phone: phone || profile.phone,
		auth_id: updated.auth_id || authId,
		nickname: updated.nickname || nickname || profile.nickname,
		avatar_url: normalizeAvatarUrl(
			updated.avatar_url || avatarUrl || profile.avatar_url || ''
		)
	}
	setLocalProfile(next)
	return next
}

/** 修正历史错误的公开头像 URL */
function normalizeAvatarUrl(url) {
	if (!url) return ''
	return String(url).replace(
		'/storage/v1/object/avatars/public/',
		'/storage/v1/object/public/avatars/'
	)
}

/**
 * 上传头像：uni.uploadFile 直传 Storage
 * 公开地址格式必须是 /object/public/{bucket}/{path}
 * @param {string} localPath
 * @param {string} userId
 */
async function uploadAvatar(localPath, userId) {
	if (!localPath || !userId) return ''

	const supabaseUrl = (process.env.VUE_APP_SUPABASE_URL || '').replace(/\/$/, '')
	const anonKey = process.env.VUE_APP_SUPABASE_ANON_KEY || ''
	const session = getLocalSession() || {}
	const token = session.access_token || anonKey
	const objectPath = `${userId}/avatar_${Date.now()}.jpg`
	// 上传接口：/object/{bucket}/{path}
	const uploadUrl = `${supabaseUrl}/storage/v1/object/avatars/${objectPath}`

	await new Promise((resolve, reject) => {
		uni.uploadFile({
			url: uploadUrl,
			filePath: localPath,
			name: 'file',
			header: {
				Authorization: `Bearer ${token}`,
				apikey: anonKey,
				'x-upsert': 'true',
				'Content-Type': 'image/jpeg'
			},
			success: (res) => {
				if (res.statusCode >= 200 && res.statusCode < 300) resolve(res)
				else reject(new Error(`上传失败(${res.statusCode}): ${res.data || ''}`))
			},
			fail: reject
		})
	})

	// 公开访问：/object/public/{bucket}/{path}（不要写成 /object/{bucket}/public/）
	return `${supabaseUrl}/storage/v1/object/public/avatars/${objectPath}`
}

export function getLocalSession() {
	return uni.getStorageSync(SESSION_KEY) || null
}

export function getLocalProfile() {
	return uni.getStorageSync(PROFILE_KEY) || null
}

/** 业务用户 ID（手机号） */
export function getPhone() {
	return uni.getStorageSync(PHONE_KEY) || getLocalProfile()?.phone || null
}

export function setLocalProfile(profile) {
	uni.setStorageSync(PROFILE_KEY, profile || null)
	if (profile?.phone) uni.setStorageSync(PHONE_KEY, profile.phone)
}

/**
 * 从服务器刷新本地资料缓存
 */
export async function refreshLocalProfile() {
	try {
		await restoreSession()
		const authId = await resolveAuthId()
		const { data, error } = await supabase
			.from('profiles')
			.select('id, phone, nickname, avatar_url, currency, date_format, current_ledger_id, wechat_openid')
			.eq('id', authId)
			.maybeSingle()
		if (error || !data) return getLocalProfile()

		const prev = getLocalProfile() || {}
		const phone = data.phone || prev.phone || getPhone() || prev.id
		const next = {
			...prev,
			auth_id: authId,
			nickname: data.nickname || prev.nickname || '微信用户',
			avatar_url: normalizeAvatarUrl(data.avatar_url || prev.avatar_url || ''),
			current_ledger_id: data.current_ledger_id || prev.current_ledger_id,
			openid: data.wechat_openid || prev.openid || '',
			phone,
			id: phone // 业务唯一 ID = 手机号
		}
		setLocalProfile(next)
		return next
	} catch (e) {
		return getLocalProfile()
	}
}

export async function restoreSession() {
	const session = getLocalSession()
	if (!session?.refresh_token && !session?.access_token) return null
	try {
		return await applySession(session)
	} catch (e) {
		clearAuth()
		return null
	}
}

export async function logout() {
	try {
		await supabase.auth.signOut()
	} catch (e) {}
	clearAuth()
}

function clearAuth() {
	uni.removeStorageSync(SESSION_KEY)
	uni.removeStorageSync(PROFILE_KEY)
	uni.removeStorageSync(PHONE_KEY)
	uni.removeStorageSync('supabase.auth.token')
}

export function isLoggedIn() {
	const s = getLocalSession()
	return !!(s && (s.access_token || s.refresh_token))
}
