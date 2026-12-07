/**
 * Supabase 客户端初始化
 * URL / anon key 从 .env 读取（Vue2: VUE_APP_ 前缀）
 *
 * 注意：微信小程序里 uni 不在 globalThis 上，
 * 必须显式把 uni 传给 createClient，否则会报 uni is not defined
 */
import { createClient } from '@supabase-uni/supabase-js'

// Supabase 项目 URL
const supabaseUrl = process.env.VUE_APP_SUPABASE_URL
// Supabase 匿名公钥（仅用 anon，不要放 service_role）
const supabaseAnonKey = process.env.VUE_APP_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
	console.warn('[supabase] 未配置 VUE_APP_SUPABASE_URL / VUE_APP_SUPABASE_ANON_KEY，请检查根目录 .env')
}

// 兼容：尽量挂到 globalThis，供适配器内部兜底
try {
	// eslint-disable-next-line no-undef
	if (typeof uni !== 'undefined') {
		const g = typeof globalThis !== 'undefined' ? globalThis : (typeof global !== 'undefined' ? global : null)
		if (g && !g.uni) g.uni = uni
	}
} catch (e) {
	// 忽略挂载失败，下面仍会显式传入
}

// 导出全局单例客户端（显式传入 uni，适配小程序）
export const supabase = createClient({
	url: supabaseUrl || '',
	anonKey: supabaseAnonKey || '',
	// eslint-disable-next-line no-undef
	uni: typeof uni !== 'undefined' ? uni : undefined
})

export default supabase
