/**
 * 账本相关接口
 */
import { supabase } from '@/utils/supabase.js'
import { getLocalProfile, getLocalSession } from '@/api/auth.js'

/**
 * 解析当前登录用户 auth uuid（优先本地会话，少一次网络）
 * @returns {string}
 */
function getAuthUserId() {
	const session = getLocalSession() || {}
	return session.user?.id || getLocalProfile()?.auth_id || ''
}

/**
 * 轻量账本列表：仅 id/name 等基础字段（首页/统计用，快）
 */
export async function fetchLedgersLite() {
	const { data, error } = await supabase
		.from('ledgers')
		.select('id, name, icon, color, is_default, created_at')
		.order('created_at', { ascending: true })
	return { data: data || [], error }
}

/**
 * 账本列表（含汇总）：2 次请求，不再按账本 N+1
 */
export async function fetchLedgers() {
	const { data: ledgers, error } = await supabase
		.from('ledgers')
		.select('*')
		.order('created_at', { ascending: true })
	if (error) return { data: [], error }
	if (!ledgers || !ledgers.length) return { data: [], error: null }

	const ids = ledgers.map((l) => l.id)
	const { data: records } = await supabase
		.from('records')
		.select('ledger_id, type, amount')
		.in('ledger_id', ids)

	const map = {}
	ids.forEach((id) => {
		map[id] = { count: 0, income: 0, expense: 0 }
	})
	;(records || []).forEach((r) => {
		const row = map[r.ledger_id]
		if (!row) return
		const n = Number(r.amount) || 0
		row.count += 1
		if (r.type === 'income') row.income += n
		else row.expense += n
	})

	const enriched = ledgers.map((ledger) => {
		const s = map[ledger.id] || { count: 0, income: 0, expense: 0 }
		return {
			...ledger,
			count: s.count,
			income: s.income,
			expense: s.expense,
			balance: s.income - s.expense
		}
	})
	return { data: enriched, error: null }
}

/** 新建账本 */
export async function createLedger({ name, icon, color }) {
	const userId = getAuthUserId()
	if (!userId) {
		const { data: userData } = await supabase.auth.getUser()
		if (!userData?.user?.id) return { data: null, error: { message: '未登录' } }
		return createLedgerWithUser(userData.user.id, { name, icon, color })
	}
	return createLedgerWithUser(userId, { name, icon, color })
}

/** @private */
async function createLedgerWithUser(userId, { name, icon, color }) {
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
	let userId = getAuthUserId()
	if (!userId) {
		const { data: userData } = await supabase.auth.getUser()
		userId = userData?.user?.id
	}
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
		: (await fetchLedgersLite()).data || []

	if (list.length <= 1) {
		return { error: { message: '至少保留一个账本' } }
	}

	const currentId = getCurrentLedgerId()
	const { error } = await supabase.from('ledgers').delete().eq('id', ledgerId)
	if (error) return { error }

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
