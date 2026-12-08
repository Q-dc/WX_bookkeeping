/**
 * Supabase 客户端（uni-app + 微信小程序）
 * 当前项目：WX_newyear_hd（vajzrsqungphzoyuobzi）
 * 必须显式传入 uni；auth 用 uni.storage 持久化会话
 */
import { createClient } from '@supabase-uni/supabase-js'
import './uni-polyfill.js'

/** 正式项目地址（避免旧编译产物仍指向已暂停的 1_sj） */
const PROJECT_URL = 'https://vajzrsqungphzoyuobzi.supabase.co'
/** 公开 anon key（可写在前端） */
const PROJECT_ANON_KEY =
	'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZhanpyc3F1bmdwaHpveXVvYnppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NzgzMjcsImV4cCI6MjExMjI1NDMyN30.tcHdbfSYzj_ZJx-DlWzdUqDPwYp9t2mwCT7FfRUq4Y0'

const envUrl = process.env.VUE_APP_SUPABASE_URL || ''
const envKey = process.env.VUE_APP_SUPABASE_ANON_KEY || ''

/** 若 .env 仍是旧项目，强制改用新项目 */
function resolveUrl() {
	if (envUrl && envUrl.indexOf('vajzrsqungphzoyuobzi') !== -1) return envUrl
	return PROJECT_URL
}

/** 解析 anon key */
function resolveAnonKey() {
	if (envKey && envUrl && envUrl.indexOf('vajzrsqungphzoyuobzi') !== -1) return envKey
	return PROJECT_ANON_KEY
}

export const supabaseUrl = resolveUrl()
export const supabaseAnonKey = resolveAnonKey()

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
