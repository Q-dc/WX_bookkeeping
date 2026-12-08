/**
 * 账单记录接口
 */
import { supabase } from '@/utils/supabase.js'
import { getCurrentLedgerId } from '@/api/ledger.js'

/**
 * 按账本拉取账单（按时间倒序）
 * @param {string} [ledgerId]
 * @param {string} [keyword] 搜索备注/分类名
 */
export async function fetchRecords(ledgerId, keyword = '') {
	const lid = ledgerId || getCurrentLedgerId()
	if (!lid) return { data: [], error: { message: '未选择账本' } }

	let query = supabase
		.from('records')
		.select('*, categories(id, name, icon, color, bg)')
		.eq('ledger_id', lid)
		.order('recorded_at', { ascending: false })

	const { data, error } = await query
	if (error) return { data: [], error }

	let list = data || []
	if (keyword) {
		const k = keyword.trim()
		list = list.filter(
			(r) =>
				(r.note && r.note.includes(k)) ||
				(r.categories && r.categories.name && r.categories.name.includes(k))
		)
	}
	return { data: list, error: null }
}

/** 本月汇总 */
export async function fetchMonthSummary(ledgerId) {
	const lid = ledgerId || getCurrentLedgerId()
	if (!lid) return { income: 0, expense: 0, balance: 0 }

	const now = new Date()
	const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
	const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()

	const { data } = await supabase
		.from('records')
		.select('type, amount')
		.eq('ledger_id', lid)
		.gte('recorded_at', start)
		.lt('recorded_at', end)

	let income = 0
	let expense = 0
	;(data || []).forEach((r) => {
		const n = Number(r.amount) || 0
		if (r.type === 'income') income += n
		else expense += n
	})
	return { income, expense, balance: income - expense }
}

/**
 * 统计：按周期/类型汇总分类
 * @param {'week'|'month'|'year'} period
 * @param {'expense'|'income'} type
 */
export async function fetchStats(period, type, ledgerId) {
	const lid = ledgerId || getCurrentLedgerId()
	if (!lid) return { total: 0, count: 0, items: [] }

	const now = new Date()
	let start
	if (period === 'week') {
		const day = now.getDay() || 7
		start = new Date(now)
		start.setDate(now.getDate() - day + 1)
		start.setHours(0, 0, 0, 0)
	} else if (period === 'year') {
		start = new Date(now.getFullYear(), 0, 1)
	} else {
		start = new Date(now.getFullYear(), now.getMonth(), 1)
	}

	const { data } = await supabase
		.from('records')
		.select('amount, category_id, categories(name, color)')
		.eq('ledger_id', lid)
		.eq('type', type)
		.gte('recorded_at', start.toISOString())

	const map = {}
	let total = 0
	;(data || []).forEach((r) => {
		const n = Number(r.amount) || 0
		total += n
		const name = r.categories?.name || r.category_id
		const color = r.categories?.color || '#78716c'
		if (!map[name]) map[name] = { name, value: 0, color }
		map[name].value += n
	})

	const items = Object.values(map).sort((a, b) => b.value - a.value)
	return { total, count: (data || []).length, items }
}

/** 新增一条账单 */
export async function createRecord(payload) {
	const { data: userData } = await supabase.auth.getUser()
	const userId = userData?.user?.id
	if (!userId) return { data: null, error: { message: '未登录' } }

	const ledgerId = payload.ledger_id || getCurrentLedgerId()
	const { data, error } = await supabase
		.from('records')
		.insert({
			user_id: userId,
			ledger_id: ledgerId,
			category_id: payload.category_id,
			type: payload.type,
			amount: payload.amount,
			note: payload.note || '',
			recorded_at: payload.recorded_at || new Date().toISOString()
		})
		.select('*')
		.single()
	return { data, error }
}

/**
 * 删除单条账单（无确认，调用方自行处理 UI）
 * @param {string} recordId
 */
export async function deleteRecord(recordId) {
	if (!recordId) return { error: { message: '缺少账单 ID' } }
	const { error } = await supabase.from('records').delete().eq('id', recordId)
	return { error }
}

/** 清空当前用户全部账单 */
export async function clearAllRecords() {
	const { data: userData } = await supabase.auth.getUser()
	const userId = userData?.user?.id
	if (!userId) return { error: { message: '未登录' } }
	const { error } = await supabase.from('records').delete().eq('user_id', userId)
	return { error }
}

/** 分类列表 */
export async function fetchCategories(type) {
	let q = supabase.from('categories').select('*').order('sort_order', { ascending: true })
	if (type) q = q.eq('type', type)
	const { data, error } = await q
	return { data: data || [], error }
}

/**
 * 当前用户该类型下使用次数最多的分类 ID
 * 无记录时返回 null（调用方回退到列表第一项）
 * @param {'expense'|'income'} type
 */
export async function fetchMostUsedCategoryId(type) {
	const { data: userData } = await supabase.auth.getUser()
	const userId = userData?.user?.id
	if (!userId) return null

	let q = supabase.from('records').select('category_id').eq('user_id', userId)
	if (type) q = q.eq('type', type)
	const { data, error } = await q
	if (error || !data || !data.length) return null

	const countMap = {}
	data.forEach((r) => {
		const id = r.category_id
		if (!id) return
		countMap[id] = (countMap[id] || 0) + 1
	})
	let bestId = null
	let bestCount = 0
	Object.keys(countMap).forEach((id) => {
		if (countMap[id] > bestCount) {
			bestCount = countMap[id]
			bestId = id
		}
	})
	return bestId
}
