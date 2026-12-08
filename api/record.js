/**
 * 账单记录接口（含分页 / 周期筛选）
 */
import { supabase } from '@/utils/supabase.js'
import { getCurrentLedgerId, fetchLedgersLite } from '@/api/ledger.js'
import { getLocalSession, getLocalProfile } from '@/api/auth.js'

/** 每页条数（无限滚动） */
export const PAGE_SIZE = 20

/**
 * 解析 auth 用户 id（优先本地，减少 getUser 网络）
 * @returns {string}
 */
function getAuthUserId() {
	const session = getLocalSession() || {}
	return session.user?.id || getLocalProfile()?.auth_id || ''
}

/**
 * 转义 ilike 特殊字符
 * @param {string} s
 */
function escapeIlike(s) {
	return String(s || '').replace(/[%_\\]/g, '\\$&')
}

/**
 * 计算周期起止时间
 * @param {'week'|'month'|'year'|'pastYear'} period
 * @param {number} [year] 往年筛选时的年份
 * @returns {{ start: Date, end: Date }}
 */
export function getPeriodRange(period, year) {
	const now = new Date()
	let start
	let end

	if (period === 'pastYear') {
		const y = Number(year) || now.getFullYear() - 1
		start = new Date(y, 0, 1)
		end = new Date(y + 1, 0, 1)
	} else if (period === 'week') {
		const day = now.getDay() || 7
		start = new Date(now)
		start.setDate(now.getDate() - day + 1)
		start.setHours(0, 0, 0, 0)
		end = new Date(start)
		end.setDate(start.getDate() + 7)
	} else if (period === 'year') {
		const y = Number(year) || now.getFullYear()
		start = new Date(y, 0, 1)
		end = new Date(y + 1, 0, 1)
	} else {
		// 默认本月
		start = new Date(now.getFullYear(), now.getMonth(), 1)
		end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
	}
	return { start, end }
}

/**
 * 往年可选年份列表（不含今年）
 * @param {number} [count=8]
 */
export function listPastYears(count = 8) {
	const y = new Date().getFullYear()
	const list = []
	for (let i = 1; i <= count; i++) list.push(y - i)
	return list
}

/**
 * 分页拉取账单
 * @param {object} opts
 * @param {string} [opts.ledgerId]
 * @param {string} [opts.keyword]
 * @param {'expense'|'income'} [opts.type]
 * @param {string} [opts.startIso]
 * @param {string} [opts.endIso]
 * @param {number} [opts.page] 从 0 开始
 * @param {number} [opts.pageSize]
 */
export async function fetchRecordsPage(opts = {}) {
	const {
		ledgerId,
		keyword = '',
		type,
		startIso,
		endIso,
		page = 0,
		pageSize = PAGE_SIZE
	} = opts

	const lid = ledgerId || getCurrentLedgerId()
	if (!lid) {
		return { data: [], error: { message: '未选择账本' }, hasMore: false, total: 0 }
	}

	let q = supabase
		.from('records')
		.select('*, categories(id, name, icon, color, bg)', { count: 'exact' })
		.eq('ledger_id', lid)
		.order('recorded_at', { ascending: false })
		.order('id', { ascending: false })

	if (type) q = q.eq('type', type)
	if (startIso) q = q.gte('recorded_at', startIso)
	if (endIso) q = q.lt('recorded_at', endIso)

	const k = String(keyword || '').trim()
	if (k) {
		const pattern = `%${escapeIlike(k)}%`
		const { data: cats } = await supabase
			.from('categories')
			.select('id')
			.ilike('name', pattern)
		const catIds = (cats || []).map((c) => c.id)
		if (catIds.length) {
			q = q.or(`note.ilike.${pattern},category_id.in.(${catIds.join(',')})`)
		} else {
			q = q.ilike('note', pattern)
		}
	}

	const from = page * pageSize
	const to = from + pageSize - 1
	const { data, error, count } = await q.range(from, to)
	if (error) return { data: [], error, hasMore: false, total: 0 }

	const list = data || []
	const total = typeof count === 'number' ? count : list.length
	const hasMore = typeof count === 'number' ? to + 1 < count : list.length >= pageSize
	return { data: list, error: null, hasMore, total }
}

/**
 * 首页：账本名 + 本月汇总 + 首页账单（分页）
 * @param {string} [keyword]
 * @param {number} [page]
 */
export async function fetchHomeData(keyword = '', page = 0) {
	let lid = getCurrentLedgerId()
	const litePromise = fetchLedgersLite()

	let pagePromise = null
	let summaryPromise = null
	if (lid) {
		pagePromise = fetchRecordsPage({ ledgerId: lid, keyword, page })
		if (page === 0 && !keyword) {
			summaryPromise = fetchMonthSummary(lid)
		}
	}

	const { data: ledgers, error: ledgerErr } = await litePromise
	if (ledgerErr) {
		return {
			ledgerName: '默认账本',
			ledgerId: null,
			summary: { income: 0, expense: 0, balance: 0 },
			records: [],
			hasMore: false,
			error: ledgerErr
		}
	}

	const cur = (ledgers || []).find((l) => l.id === lid) || (ledgers || [])[0]
	const ledgerId = cur?.id || null
	const ledgerName = cur?.name || '默认账本'

	let records = []
	let hasMore = false
	let summary = { income: 0, expense: 0, balance: 0 }

	if (ledgerId) {
		let pageRes
		if (pagePromise && lid === ledgerId) {
			pageRes = await pagePromise
		} else {
			pageRes = await fetchRecordsPage({ ledgerId, keyword, page })
		}
		records = pageRes.data || []
		hasMore = !!pageRes.hasMore

		if (page === 0) {
			if (summaryPromise && lid === ledgerId && !keyword) {
				summary = await summaryPromise
			} else if (!keyword) {
				summary = await fetchMonthSummary(ledgerId)
			} else {
				// 搜索时汇总仍看本月全量（轻量字段）
				summary = await fetchMonthSummary(ledgerId)
			}
		}
	}

	return { ledgerName, ledgerId, summary, records, hasMore, error: null }
}

/**
 * 按账本拉取账单（兼容旧调用，最多一页大包）
 * @param {string} [ledgerId]
 * @param {string} [keyword]
 */
export async function fetchRecords(ledgerId, keyword = '') {
	const res = await fetchRecordsPage({
		ledgerId,
		keyword,
		page: 0,
		pageSize: 300
	})
	return { data: res.data, error: res.error }
}

/** 本月汇总（轻量，与列表分页解耦） */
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
 * 统计页数据：账本名 + 分类汇总（并行）
 * @param {'week'|'month'|'year'|'pastYear'} period
 * @param {'expense'|'income'} type
 * @param {string} [ledgerId]
 * @param {number} [year] 往年
 */
export async function fetchStatsPage(period, type, ledgerId, year) {
	const lidHint = ledgerId || getCurrentLedgerId()
	const [lite, statsPart] = await Promise.all([
		fetchLedgersLite(),
		lidHint ? fetchStats(period, type, lidHint, year) : Promise.resolve(null)
	])

	const ledgers = lite.data || []
	const cur = ledgers.find((l) => l.id === lidHint) || ledgers[0]
	const lid = cur?.id || null
	const ledgerName = cur?.name || '默认账本'

	let stats = statsPart
	if (!stats && lid) {
		stats = await fetchStats(period, type, lid, year)
	}
	if (!stats) stats = { total: 0, count: 0, items: [] }

	return { ledgerName, ledgerId: lid, stats }
}

/**
 * 统计：按周期/类型汇总分类
 * @param {'week'|'month'|'year'|'pastYear'} period
 * @param {'expense'|'income'} type
 * @param {string} [ledgerId]
 * @param {number} [year]
 */
export async function fetchStats(period, type, ledgerId, year) {
	const lid = ledgerId || getCurrentLedgerId()
	if (!lid) return { total: 0, count: 0, items: [] }

	const { start, end } = getPeriodRange(period, year)

	const { data } = await supabase
		.from('records')
		.select('amount, category_id, categories(name, color)')
		.eq('ledger_id', lid)
		.eq('type', type)
		.gte('recorded_at', start.toISOString())
		.lt('recorded_at', end.toISOString())

	const map = {}
	let total = 0
	;(data || []).forEach((r) => {
		const n = Number(r.amount) || 0
		total += n
		const name = (r.categories && r.categories.name) || r.category_id
		const color = (r.categories && r.categories.color) || '#78716c'
		if (!map[name]) map[name] = { name, value: 0, color }
		map[name].value += n
	})

	const items = Object.values(map).sort((a, b) => b.value - a.value)
	return { total, count: (data || []).length, items }
}

/**
 * 统计明细：按周期分页拉取
 * @param {object} opts
 */
export async function fetchStatsDetailPage(opts = {}) {
	const { period, type, year, keyword, page = 0, ledgerId } = opts
	const { start, end } = getPeriodRange(period || 'month', year)
	return fetchRecordsPage({
		ledgerId,
		keyword,
		type,
		startIso: start.toISOString(),
		endIso: end.toISOString(),
		page
	})
}

/** 新增一条账单 */
export async function createRecord(payload) {
	let userId = getAuthUserId()
	if (!userId) {
		const { data: userData } = await supabase.auth.getUser()
		userId = userData?.user?.id
	}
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
	let userId = getAuthUserId()
	if (!userId) {
		const { data: userData } = await supabase.auth.getUser()
		userId = userData?.user?.id
	}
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
 * @param {'expense'|'income'} type
 */
export async function fetchMostUsedCategoryId(type) {
	let userId = getAuthUserId()
	if (!userId) {
		const { data: userData } = await supabase.auth.getUser()
		userId = userData?.user?.id
	}
	if (!userId) return null

	let q = supabase.from('records').select('category_id').eq('user_id', userId)
	if (type) q = q.eq('type', type)
	const { data, error } = await q.limit(200)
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
