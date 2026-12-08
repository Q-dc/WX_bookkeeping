/**
 * 微信手机号登录：getPhoneNumber + uni.login
 * 业务用户 ID = 手机号；会话本地持久化，二次进入免登
 */
import {
	supabase,
	FUNCTIONS_URL,
	supabaseAnonKey,
	supabaseUrl as SUPABASE_URL
} from '@/utils/supabase.js'

const SESSION_KEY = 'ledger_session'
const PROFILE_KEY = 'ledger_profile'
const PHONE_KEY = 'ledger_phone'
const LOGGED_IN_KEY = 'ledger_logged_in'
/** 访客浏览标记（未登录可看页面，不调业务接口） */
const GUEST_KEY = 'ledger_guest'
/** access_token 过期前多久主动刷新（秒） */
const REFRESH_AHEAD_SEC = 120

/**
 * 安全读写 storage（兼容字符串/对象）
 * @param {string} key
 */
function readStorage(key) {
	try {
		const raw = uni.getStorageSync(key)
		if (raw == null || raw === '') return null
		if (typeof raw === 'string') {
			try {
				return JSON.parse(raw)
			} catch (e) {
				return raw
			}
		}
		return raw
	} catch (e) {
		return null
	}
}

/**
 * 写入 storage
 * @param {string} key
 * @param {any} value
 */
function writeStorage(key, value) {
	try {
		uni.setStorageSync(key, value)
	} catch (e) {
		console.warn('[auth] setStorage 失败', key, e)
	}
}

/**
 * 删除 storage
 * @param {string} key
 */
function removeStorage(key) {
	try {
		uni.removeStorageSync(key)
	} catch (e) {}
}

/**
 * 判断 access_token 是否仍可用
 * @param {object} session
 * @param {number} aheadSec
 */
function isAccessTokenValid(session, aheadSec = 0) {
	if (!session?.access_token) return false
	const exp = Number(session.expires_at || 0)
	if (!exp) return true
	return exp > Math.floor(Date.now() / 1000) + aheadSec
}

/**
 * 持久化会话到本地
 * @param {object} session
 */
function saveSession(session) {
	if (!session) return
	const packed = {
		access_token: session.access_token || '',
		refresh_token: session.refresh_token || '',
		expires_in: session.expires_in || 3600,
		expires_at:
			session.expires_at ||
			Math.floor(Date.now() / 1000) + (session.expires_in || 3600),
		token_type: session.token_type || 'bearer',
		user: session.user || null
	}
	writeStorage(SESSION_KEY, packed)
	writeStorage(LOGGED_IN_KEY, 1)
	forceAuthHeader(packed)
}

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
	writeStorage('supabase.auth.token', JSON.stringify(packed))
	if (supabase.headers) {
		supabase.headers.Authorization = `Bearer ${session.access_token}`
	}
}

/**
 * 注入 session（uni 适配器无 setSession）
 * 仅在 token 即将过期时刷新；刷新失败但 access 仍有效则继续用旧会话
 * @param {object} session
 * @param {{ forceRefresh?: boolean }} opts
 */
async function applySession(session, opts = {}) {
	if (!session?.access_token && !session?.refresh_token) {
		throw new Error('会话无效')
	}

	forceAuthHeader(session)

	const needRefresh =
		opts.forceRefresh ||
		!isAccessTokenValid(session, REFRESH_AHEAD_SEC)

	if (!needRefresh) {
		saveSession(session)
		return session
	}

	if (!session.refresh_token) {
		// 无 refresh，只能继续用现有 access
		if (isAccessTokenValid(session)) {
			saveSession(session)
			return session
		}
		throw new Error('登录已过期，请重新登录')
	}

	try {
		const { data, error } = await supabase.auth.refreshSession(session.refresh_token)
		if (!error && data?.session?.access_token) {
			saveSession(data.session)
			return data.session
		}
		console.warn('[auth] refreshSession 失败', error)
	} catch (e) {
		console.warn('[auth] refreshSession 异常', e)
	}

	// 刷新失败：旧 access 仍有效则继续用，避免误清登录态
	if (isAccessTokenValid(session)) {
		saveSession(session)
		return session
	}
	throw new Error('登录已过期，请重新登录')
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
 * 手机号一键登录并持久化会话
 * @param {string} phoneCode - getPhoneNumber 返回的 code
 */
export async function loginWithPhone(phoneCode) {
	if (!phoneCode) throw new Error('未获取到手机号授权码')

	const wxCode = await fetchWxCode()
	const anonKey = supabaseAnonKey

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
			fail: (err) => {
				reject(new Error((err && err.errMsg) || '网络请求失败，请检查是否已重新编译'))
			}
		})
	})

	const body = res.data || {}
	if (res.statusCode >= 400 || body.error) {
		const detail = body.detail
			? ` (${typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)})`
			: ''
		throw new Error((body.error || `登录失败(${res.statusCode || '?'})`) + detail)
	}

	const { session, profile, wechat_user: wxUser } = body
	if (!session?.access_token) throw new Error('未返回会话')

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

	saveSession(session)
	setLocalProfile(localProfile)
	writeStorage(PHONE_KEY, phone)
	clearGuest()

	await applySession(session, { forceRefresh: false })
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

	const anonKey = supabaseAnonKey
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

	const supabaseUrl = String(SUPABASE_URL || '').replace(/\/$/, '')
	const anonKey = supabaseAnonKey
	const session = getLocalSession() || {}
	const token = session.access_token || anonKey
	const objectPath = `${userId}/avatar_${Date.now()}.jpg`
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

	return `${supabaseUrl}/storage/v1/object/public/avatars/${objectPath}`
}

export function getLocalSession() {
	return readStorage(SESSION_KEY)
}

export function getLocalProfile() {
	return readStorage(PROFILE_KEY)
}

/** 业务用户 ID（手机号） */
export function getPhone() {
	const phone = uni.getStorageSync(PHONE_KEY)
	if (phone) return phone
	return getLocalProfile()?.phone || null
}

export function setLocalProfile(profile) {
	writeStorage(PROFILE_KEY, profile || null)
	if (profile?.phone) writeStorage(PHONE_KEY, profile.phone)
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
			.select('id, phone, nickname, avatar_url, currency, date_format, current_ledger_id, wechat_openid, updated_at')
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
			updated_at: data.updated_at || prev.updated_at || '',
			phone,
			id: phone
		}
		setLocalProfile(next)
		return next
	} catch (e) {
		return getLocalProfile()
	}
}

/**
 * 恢复本地登录态（二次进入小程序调用）
 * 仅在会话彻底失效时清登录；网络抖动不踢用户
 */
export async function restoreSession() {
	const session = getLocalSession()
	if (!session?.refresh_token && !session?.access_token) return null
	try {
		return await applySession(session)
	} catch (e) {
		console.warn('[auth] restoreSession 失败', e)
		// access 已失效且无法刷新 → 清登录，下次需重新授权
		if (!isAccessTokenValid(session)) {
			clearAuth()
			return null
		}
		return session
	}
}

/** 后台刷新去重 */
let refreshInFlight = null

/**
 * 页面进入用：立刻挂上本地 token，不阻塞数据请求
 * 仅当 access 已过期时才 await 刷新；临近过期则后台续签
 * @returns {Promise<object|null>}
 */
export async function ensureAuthReady() {
	const session = getLocalSession()
	if (!session?.access_token && !session?.refresh_token) return null

	// 仍有效：同步写 header，立刻返回
	if (isAccessTokenValid(session, 0)) {
		forceAuthHeader(session)
		// 临近过期：后台刷新，不挡首屏
		if (!isAccessTokenValid(session, REFRESH_AHEAD_SEC)) {
			if (!refreshInFlight) {
				refreshInFlight = applySession(session, { forceRefresh: true })
					.catch((e) => {
						console.warn('[auth] 后台续签失败', e)
						return session
					})
					.finally(() => {
						refreshInFlight = null
					})
			}
		}
		return session
	}

	// access 已过期：必须等刷新结果
	try {
		return await applySession(session, { forceRefresh: true })
	} catch (e) {
		console.warn('[auth] ensureAuthReady 失败', e)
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
	removeStorage(SESSION_KEY)
	removeStorage(PROFILE_KEY)
	removeStorage(PHONE_KEY)
	removeStorage(LOGGED_IN_KEY)
	removeStorage('supabase.auth.token')
	if (supabase.headers) {
		delete supabase.headers.Authorization
	}
}

/**
 * 是否已登录（读本地持久化，不请求网络）
 */
export function isLoggedIn() {
	if (uni.getStorageSync(LOGGED_IN_KEY)) {
		const s = getLocalSession()
		if (s && (s.access_token || s.refresh_token)) return true
	}
	const s = getLocalSession()
	return !!(s && (s.access_token || s.refresh_token))
}

/**
 * 是否访客浏览（未登录且点过「暂不登录」）
 */
export function isGuest() {
	if (isLoggedIn()) return false
	try {
		return !!uni.getStorageSync(GUEST_KEY)
	} catch (e) {
		return false
	}
}

/** 进入访客模式：可浏览，不调业务接口 */
export function enterAsGuest() {
	writeStorage(GUEST_KEY, 1)
}

/** 清除访客标记 */
export function clearGuest() {
	removeStorage(GUEST_KEY)
}

/**
 * 需要登录才能继续：未登录则跳转登录页
 * @param {{ replace?: boolean }} [opts] replace=true 用 reLaunch
 * @returns {boolean} 已登录返回 true
 */
export function requireLogin(opts = {}) {
	if (isLoggedIn()) return true
	const url = '/pages/login/login'
	if (opts.replace) {
		uni.reLaunch({ url })
	} else {
		uni.navigateTo({
			url,
			fail: () => uni.reLaunch({ url })
		})
	}
	return false
}
