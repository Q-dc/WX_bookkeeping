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

/**
 * 删除账本（账单随 cascade 一并删除）
 * 至少保留一个账本；若删的是当前账本，自动切到剩余第一个
 * @param {string} ledgerId
 * @param {Array} allLedgers 当前列表，用于校验数量与切换
 */
export async function deleteLedger(ledgerId, allLedgers = []) {
	if (!ledgerId) return { error: { message: '缺少账本 ID' } }
	const list = allLedgers && allLedgers.length
		? allLedgers
		: (await fetchLedgers()).data || []

	if (list.length <= 1) {
		return { error: { message: '至少保留一个账本' } }
	}

	const currentId = getCurrentLedgerId()
	const { error } = await supabase.from('ledgers').delete().eq('id', ledgerId)
	if (error) return { error }

	// 删的是当前账本则切换到剩余第一个
	if (currentId === ledgerId) {
		const next = list.find((l) => l.id !== ledgerId)
		if (next) await setCurrentLedger(next.id)
	}
	return { error: null }
}

/** 当前账本 id */
export function getCurrentLedgerId() {
	const profile = getLocalProfile()
	return profile?.current_ledger_id || null
}
