/**
 * 账本相关接口
 */
import { supabase } from '@/utils/supabase.js'
import { getLocalProfile } from '@/api/auth.js'

/** 当前用户账本列表（含汇总） */
export async function fetchLedgers() {
	const { data: ledgers, error } = await supabase
		.from('ledgers')
		.select('*')
		.order('created_at', { ascending: true })
	if (error) return { data: [], error }

	const enriched = []
	for (const ledger of ledgers || []) {
		const { data: records } = await supabase
			.from('records')
			.select('type, amount')
			.eq('ledger_id', ledger.id)

		let income = 0
		let expense = 0
		;(records || []).forEach((r) => {
			const n = Number(r.amount) || 0
			if (r.type === 'income') income += n
			else expense += n
		})
		enriched.push({
			...ledger,
			count: (records || []).length,
			income,
			expense,
			balance: income - expense
		})
	}
	return { data: enriched, error: null }
}

/** 新建账本 */
export async function createLedger({ name, icon, color }) {
	const { data: userData } = await supabase.auth.getUser()
	const userId = userData?.user?.id
	if (!userId) return { data: null, error: { message: '未登录' } }

	const { data, error } = await supabase
		.from('ledgers')
		.insert({
			user_id: userId,
			name,
			icon: icon || 'book',
			color: color || 'blue',
			is_default: false
		})
		.select('*')
		.single()
	return { data, error }
}

/** 切换当前账本 */
export async function setCurrentLedger(ledgerId) {
	const { data: userData } = await supabase.auth.getUser()
	const userId = userData?.user?.id
	if (!userId) return { error: { message: '未登录' } }

	const { error } = await supabase
		.from('profiles')
		.update({ current_ledger_id: ledgerId, updated_at: new Date().toISOString() })
		.eq('id', userId)

	if (!error) {
		const profile = getLocalProfile() || {}
		uni.setStorageSync('ledger_profile', { ...profile, current_ledger_id: ledgerId })
	}
	return { error }
}

/** 当前账本 id */
export function getCurrentLedgerId() {
	const profile = getLocalProfile()
	return profile?.current_ledger_id || null
}
