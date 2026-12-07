/**
 * 金额与日期格式化
 */

/** 金额保留两位 */
export function money(n) {
	const v = Number(n) || 0
	return v.toFixed(2)
}

/** 分组标题：今天/昨天/日期 */
export function dayLabel(iso) {
	const d = new Date(iso)
	const now = new Date()
	const ymd = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`
	const week = ['日', '一', '二', '三', '四', '五', '六']
	if (ymd(d) === ymd(now)) {
		return `今天 ${d.getMonth() + 1}月${d.getDate()}日`
	}
	const yest = new Date(now)
	yest.setDate(now.getDate() - 1)
	if (ymd(d) === ymd(yest)) {
		return `昨天 ${d.getMonth() + 1}月${d.getDate()}日`
	}
	return `${d.getMonth() + 1}月${d.getDate()}日 星期${week[d.getDay()]}`
}

/** HH:mm */
export function timeLabel(iso) {
	const d = new Date(iso)
	const h = `${d.getHours()}`.padStart(2, '0')
	const m = `${d.getMinutes()}`.padStart(2, '0')
	return `${h}:${m}`
}

/** 按天分组账单 */
export function groupByDay(records) {
	const map = {}
	;(records || []).forEach((r) => {
		const d = new Date(r.recorded_at)
		const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
		if (!map[key]) {
			map[key] = {
				key,
				date: dayLabel(r.recorded_at),
				totalExpense: 0,
				totalIncome: 0,
				transactions: []
			}
		}
		const amount = Number(r.amount) || 0
		if (r.type === 'income') map[key].totalIncome += amount
		else map[key].totalExpense += amount
		map[key].transactions.push(r)
	})
	return Object.values(map)
}

/** 分类图标 emoji 映射 */
export const ICON_MAP = {
	car: '🚗',
	home: '🏠',
	phone: '📱',
	utensils: '🍜',
	shopping: '🛍️',
	game: '🎮',
	plus: '➕',
	coffee: '☕',
	more: '⋯',
	banknote: '💵',
	wallet: '👛',
	trend: '📈',
	gift: '🎁',
	book: '📘',
	card: '💳',
	pie: '🥧',
	plane: '✈️',
	heart: '❤️',
	star: '⭐',
	folder: '📁',
	briefcase: '💼',
	grad: '🎓'
}

export function iconEmoji(icon) {
	return ICON_MAP[icon] || '📌'
}
