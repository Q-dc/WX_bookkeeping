/**
 * Supabase 客户端（uni-app + 微信小程序）
 * 必须显式传入 uni；auth 用 uni.storage 持久化会话
 */
import { createClient } from '@supabase-uni/supabase-js'
import './uni-polyfill.js'

const supabaseUrl = process.env.VUE_APP_SUPABASE_URL || ''
const supabaseAnonKey = process.env.VUE_APP_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
	console.warn('[supabase] 请检查 .env 中的 VUE_APP_SUPABASE_URL / VUE_APP_SUPABASE_ANON_KEY')
}

try {
	if (typeof uni !== 'undefined') {
		const g = typeof globalThis !== 'undefined' ? globalThis : null
		if (g && !g.uni) g.uni = uni
	}
} catch (e) {}

/** uni.storage 适配 auth 持久化 */
const uniAuthStorage = {
	getItem: (key) => {
		try {
			return uni.getStorageSync(key) || null
		} catch (e) {
			return null
		}
	},
	setItem: (key, value) => {
		uni.setStorageSync(key, value)
	},
	removeItem: (key) => {
		uni.removeStorageSync(key)
	}
}

export const supabase = createClient({
	url: supabaseUrl,
	anonKey: supabaseAnonKey,
	uni: typeof uni !== 'undefined' ? uni : undefined,
	auth: {
		persistSession: true,
		autoRefreshToken: true,
		storage: uniAuthStorage
	}
})

/** Edge Function 基础地址 */
export const FUNCTIONS_URL = `${supabaseUrl}/functions/v1`

export default supabase
