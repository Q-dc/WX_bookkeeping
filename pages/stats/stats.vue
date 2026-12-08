<template>
	<!-- 统计页 -->
	<view class="page">
		<view
			class="header"
			:style="{
				paddingTop: headerPaddingTop + 'px',
				paddingRight: headerPaddingRight + 'px'
			}"
		>
			<!-- 左标题 + 右账本，避开胶囊，互不重叠 -->
			<view class="nav" :style="{ minHeight: navBarHeight + 'px' }">
				<text class="nav-title">统计</text>
				<view class="ledger-chip" @tap="goLedgers">
					<text class="ledger-text">📒 {{ ledgerName }}</text>
					<text class="chev">▼</text>
				</view>
			</view>
		</view>

		<view class="period">
			<view
				v-for="p in periods"
				:key="p.id"
				class="period-item"
				:class="{ on: period === p.id }"
				@tap="switchPeriod(p.id)"
			>{{ p.label }}</view>
			<!-- 往年：点击选年 -->
			<picker mode="selector" :range="yearLabels" :value="yearPickerIndex" @change="onYearPick">
				<view class="period-item" :class="{ on: period === 'pastYear' }">
					{{ period === 'pastYear' && selectedYear ? selectedYear + '年' : '往年' }}
				</view>
			</picker>
		</view>

		<view class="type-toggle">
			<view class="type-item" :class="{ on: type === 'income' }" @tap="switchType('income')">收入</view>
			<view class="type-item" :class="{ on: type === 'expense' }" @tap="switchType('expense')">支出</view>
		</view>

		<!-- 点击进入明细 -->
		<view class="total-card" @tap="goDetail">
			<text class="total-label">总{{ type === 'income' ? '收入' : '支出' }}</text>
			<text class="total-val">¥{{ money(stats.total) }}</text>
			<text class="total-count">共 {{ stats.count }} 笔 · 查看明细 ›</text>
		</view>

		<view class="chart-card">
			<text class="sec-title">分类占比</text>
			<view v-if="stats.items.length" class="bars">
				<view class="bar-row" v-for="(item, idx) in stats.items" :key="idx">
					<view class="bar-left">
						<view class="dot" :style="{ background: item.color }"></view>
						<text class="bar-name">{{ item.name }}</text>
					</view>
					<view class="bar-track">
						<view
							class="bar-fill"
							:style="{ width: pct(item.value) + '%', background: item.color }"
						></view>
					</view>
					<text class="bar-pct">{{ pct(item.value) }}%</text>
					<text class="bar-amt">¥{{ money(item.value) }}</text>
				</view>
			</view>
			<view v-else class="empty">暂无数据</view>
		</view>

		<tab-bar current="/pages/stats/stats" />
	</view>
</template>

<script>
import TabBar from '@/components/tab-bar.vue'
import { isLoggedIn, isGuest, ensureAuthReady, requireLogin } from '@/api/auth.js'
import { fetchStatsPage, listPastYears } from '@/api/record.js'
import { money } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'
import { readCache, writeCache, STATS_CACHE_KEY } from '@/utils/cache.js'

export default {
	components: { TabBar },
	data() {
		const years = listPastYears(8)
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			ledgerName: '默认账本',
			ledgerId: null,
			/** week|month|year|pastYear */
			period: 'month',
			type: 'expense',
			/** 往年选中的年份 */
			selectedYear: null,
			/** 可选往年列表 */
			pastYears: years,
			yearLabels: years.map((y) => `${y}年`),
			periods: [
				{ id: 'week', label: '本周' },
				{ id: 'month', label: '本月' },
				{ id: 'year', label: '本年' }
			],
			stats: { total: 0, count: 0, items: [] }
		}
	},
	computed: {
		/** picker 当前下标 */
		yearPickerIndex() {
			if (!this.selectedYear) return 0
			const i = this.pastYears.indexOf(this.selectedYear)
			return i >= 0 ? i : 0
		}
	},
	async onShow() {
		if (!isLoggedIn() && !isGuest()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		const safe = getCapsuleSafeArea()
		this.headerPaddingTop = safe.headerPaddingTop
		this.headerPaddingRight = safe.headerPaddingRight
		this.navBarHeight = safe.navBarHeight
		if (isGuest()) {
			this.ledgerName = '默认账本'
			this.stats = { total: 0, count: 0, items: [] }
			return
		}
		this.applyStatsCache()
		await ensureAuthReady()
		this.reload()
	},
	methods: {
		money,
		pct(v) {
			if (!this.stats.total) return '0.0'
			return ((v / this.stats.total) * 100).toFixed(1)
		},
		/** 缓存 key：周期+类型+年份 */
		statsCacheKey() {
			const y = this.period === 'pastYear' ? this.selectedYear || '' : ''
			return `${STATS_CACHE_KEY}_${this.period}_${this.type}_${y}`
		},
		/** 先渲染上次统计结果 */
		applyStatsCache() {
			const cache = readCache(this.statsCacheKey())
			if (!cache || !cache.stats) return false
			this.ledgerName = cache.ledgerName || this.ledgerName
			this.ledgerId = cache.ledgerId || this.ledgerId
			this.stats = cache.stats
			return true
		},
		async reload() {
			const hasCache = !!(this.stats && (this.stats.count || this.stats.items?.length))
			await withLoading(
				async () => {
					const year = this.period === 'pastYear' ? this.selectedYear : null
					const page = await fetchStatsPage(this.period, this.type, null, year)
					this.ledgerName = page.ledgerName
					this.ledgerId = page.ledgerId
					this.stats = page.stats
					writeCache(this.statsCacheKey(), {
						ledgerName: this.ledgerName,
						ledgerId: this.ledgerId,
						stats: this.stats
					})
				},
				'加载中',
				{ silent: hasCache }
			)
		},
		switchPeriod(id) {
			this.period = id
			if (isGuest()) return
			this.reload()
		},
		/**
		 * 选择往年
		 * @param {object} e
		 */
		onYearPick(e) {
			const idx = Number(e.detail.value)
			const y = this.pastYears[idx]
			if (!y) return
			this.selectedYear = y
			this.period = 'pastYear'
			if (isGuest()) return
			this.reload()
		},
		switchType(t) {
			this.type = t
			if (isGuest()) return
			this.reload()
		},
		/** 进入周期明细（无限滚动） */
		goDetail() {
			if (!requireLogin()) return
			const year =
				this.period === 'pastYear' && this.selectedYear ? `&year=${this.selectedYear}` : ''
			uni.navigateTo({
				url: `/pages/stats/detail?period=${this.period}&type=${this.type}${year}`
			})
		},
		goLedgers() {
			if (!requireLogin()) return
			uni.navigateTo({ url: '/pages/ledger/list' })
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	padding-bottom: 100px;
}
.header {
	padding: 0 0 12px 20px;
	box-sizing: border-box;
	position: sticky;
	top: 0;
	background: rgba(250, 250, 249, 0.92);
	z-index: 10;
}
.nav {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
}
.nav-title {
	flex-shrink: 0;
	font-size: 22px;
	font-weight: 600;
	color: #292524;
	line-height: 1.2;
}
.ledger-chip {
	display: flex;
	align-items: center;
	gap: 4px;
	padding: 6px 12px;
	background: #fff;
	border-radius: 999px;
	border: 1px solid #e7e5e4;
	font-size: 13px;
	color: #57534e;
	max-width: 58%;
	min-width: 0;
	flex-shrink: 1;
}
.ledger-text {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	min-width: 0;
}
.chev {
	flex-shrink: 0;
	font-size: 10px;
	color: #a8a29e;
}
.period {
	display: flex;
	justify-content: center;
	align-items: center;
	flex-wrap: wrap;
	gap: 4px;
	background: #f5f5f4;
	margin: 8px auto 16px;
	padding: 4px;
	border-radius: 999px;
	width: fit-content;
	max-width: calc(100% - 32px);
}
.period-item {
	padding: 6px 14px;
	font-size: 13px;
	color: #78716c;
	border-radius: 999px;
}
.period-item.on {
	background: #f59e0b;
	color: #fff;
}
.type-toggle {
	display: flex;
	margin: 0 24px 16px;
	background: #e7e5e4;
	border-radius: 20px;
	padding: 4px;
}
.type-item {
	flex: 1;
	text-align: center;
	padding: 10px;
	font-size: 13px;
	color: #78716c;
	border-radius: 16px;
}
.type-item.on {
	background: #fff;
	color: #292524;
	font-weight: 500;
}
.total-card {
	margin: 0 24px 16px;
	background: #fff;
	border-radius: 24px;
	padding: 24px;
	text-align: center;
}
.total-label {
	font-size: 13px;
	color: #a8a29e;
}
.total-val {
	display: block;
	font-size: 30px;
	font-weight: 700;
	color: #292524;
	margin: 8px 0 4px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.total-count {
	font-size: 12px;
	color: #a8a29e;
}
.chart-card {
	margin: 0 24px;
	background: #fff;
	border-radius: 28px;
	padding: 20px;
}
.sec-title {
	font-size: 14px;
	font-weight: 600;
	color: #292524;
	margin-bottom: 16px;
	display: block;
}
.bar-row {
	display: flex;
	align-items: center;
	gap: 6px;
	margin-bottom: 12px;
	min-width: 0;
}
.bar-left {
	display: flex;
	align-items: center;
	gap: 6px;
	width: 52px;
	flex-shrink: 0;
}
.dot {
	width: 10px;
	height: 10px;
	border-radius: 50%;
	flex-shrink: 0;
}
.bar-name {
	font-size: 12px;
	color: #44403c;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.bar-track {
	flex: 1;
	min-width: 0;
	height: 8px;
	background: #f5f5f4;
	border-radius: 999px;
	overflow: hidden;
}
.bar-fill {
	height: 100%;
	border-radius: 999px;
}
.bar-pct {
	width: 40px;
	flex-shrink: 0;
	text-align: right;
	font-size: 11px;
	color: #a8a29e;
}
.bar-amt {
	width: 72px;
	flex-shrink: 0;
	text-align: right;
	font-size: 11px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.empty {
	text-align: center;
	color: #a8a29e;
	padding: 40px 0;
	font-size: 13px;
}
</style>
