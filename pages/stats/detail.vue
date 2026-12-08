<template>
	<!-- 统计明细：搜索 + 无限滚动 -->
	<view class="page">
		<view
			class="header"
			:style="{
				paddingTop: headerPaddingTop + 'px',
				paddingRight: headerPaddingRight + 'px'
			}"
		>
			<view class="nav" :style="{ minHeight: navBarHeight + 'px' }">
				<view class="back" @tap="goBack">‹</view>
				<text class="nav-title">{{ titleText }}</text>
			</view>
			<view class="search-wrap">
				<text class="search-icon">🔍</text>
				<input
					class="search"
					placeholder="搜索账单"
					:value="keyword"
					@input="onSearch"
					confirm-type="search"
				/>
			</view>
		</view>

		<view class="list" v-if="days.length">
			<view class="day-block" v-for="day in days" :key="day.key">
				<view class="day-head">
					<text class="day-date">{{ day.date }}</text>
					<view class="day-sum">
						<text v-if="day.totalIncome">收 {{ money(day.totalIncome) }}</text>
						<text v-if="day.totalExpense">支 {{ money(day.totalExpense) }}</text>
					</view>
				</view>
				<view class="card">
					<view
						class="tx"
						v-for="(tx, idx) in day.transactions"
						:key="tx.id"
						:class="{ border: idx < day.transactions.length - 1 }"
					>
						<view
							class="tx-icon"
							:style="{
								background: (tx.categories && tx.categories.bg) || '#f5f5f4',
								color: (tx.categories && tx.categories.color) || '#78716c'
							}"
						>
							{{ iconEmoji(tx.categories && tx.categories.icon) }}
						</view>
						<view class="tx-main">
							<text class="tx-cat">{{ (tx.categories && tx.categories.name) || '其他' }}</text>
							<text class="tx-sub">
								{{ timeLabel(tx.recorded_at) }}
								<text v-if="tx.note"> · {{ tx.note }}</text>
							</text>
						</view>
						<text class="tx-amt" :class="{ income: tx.type === 'income' }">
							{{ tx.type === 'income' ? '+' : '-' }}{{ money(tx.amount) }}
						</text>
					</view>
				</view>
			</view>
			<view class="footer-tip">
				<text v-if="loadingMore">加载中...</text>
				<text v-else-if="!hasMore">没有更多了</text>
			</view>
		</view>
		<view v-else-if="!loading" class="empty">
			<text class="empty-text">暂无明细</text>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, isGuest, ensureAuthReady } from '@/api/auth.js'
import { fetchStatsDetailPage } from '@/api/record.js'
import { money, timeLabel, groupByDay, iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'

export default {
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			/** week|month|year|pastYear */
			period: 'month',
			/** expense|income */
			type: 'expense',
			/** 往年年份 */
			year: null,
			keyword: '',
			records: [],
			page: 0,
			hasMore: true,
			loading: false,
			loadingMore: false,
			timer: null
		}
	},
	computed: {
		/** 按天分组 */
		days() {
			return groupByDay(this.records)
		},
		/** 顶栏标题 */
		titleText() {
			const kind = this.type === 'income' ? '收入' : '支出'
			if (this.period === 'pastYear' && this.year) return `${this.year}年${kind}明细`
			if (this.period === 'week') return `本周${kind}明细`
			if (this.period === 'year') return `本年${kind}明细`
			return `本月${kind}明细`
		}
	},
	async onLoad(query) {
		this.period = query.period || 'month'
		this.type = query.type || 'expense'
		this.year = query.year ? Number(query.year) : null
	},
	async onShow() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		if (isGuest()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		const safe = getCapsuleSafeArea()
		this.headerPaddingTop = safe.headerPaddingTop
		this.headerPaddingRight = safe.headerPaddingRight
		this.navBarHeight = safe.navBarHeight
		await ensureAuthReady()
		this.reload(true)
	},
	/** 触底加载下一页 */
	onReachBottom() {
		if (!isLoggedIn()) return
		this.loadMore()
	},
	methods: {
		money,
		timeLabel,
		iconEmoji,
		goBack() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/stats/stats' }) })
		},
		onSearch(e) {
			this.keyword = e.detail.value
			clearTimeout(this.timer)
			this.timer = setTimeout(() => this.reload(true), 300)
		},
		/**
		 * 重新加载第一页
		 * @param {boolean} showMask
		 */
		async reload(showMask) {
			this.page = 0
			this.hasMore = true
			const run = async () => {
				this.loading = true
				try {
					const res = await fetchStatsDetailPage({
						period: this.period,
						type: this.type,
						year: this.year,
						keyword: this.keyword,
						page: 0
					})
					this.records = res.data || []
					this.hasMore = !!res.hasMore
					this.page = 0
				} finally {
					this.loading = false
				}
			}
			if (showMask) await withLoading(run)
			else await run()
		},
		/** 无限滚动加载更多 */
		async loadMore() {
			if (!this.hasMore || this.loadingMore || this.loading) return
			this.loadingMore = true
			try {
				const next = this.page + 1
				const res = await fetchStatsDetailPage({
					period: this.period,
					type: this.type,
					year: this.year,
					keyword: this.keyword,
					page: next
				})
				const list = res.data || []
				this.records = this.records.concat(list)
				this.hasMore = !!res.hasMore
				this.page = next
			} finally {
				this.loadingMore = false
			}
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	padding-bottom: 40px;
}
.header {
	position: sticky;
	top: 0;
	z-index: 40;
	background: rgba(250, 250, 249, 0.92);
	padding-left: 16px;
	padding-bottom: 12px;
	box-sizing: border-box;
}
.nav {
	display: flex;
	align-items: center;
	gap: 4px;
	margin-bottom: 10px;
}
.back {
	width: 36px;
	height: 36px;
	line-height: 32px;
	text-align: center;
	font-size: 28px;
	color: #292524;
	flex-shrink: 0;
}
.nav-title {
	font-size: 18px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	min-width: 0;
}
.search-wrap {
	position: relative;
	margin-right: 8px;
}
.search-icon {
	position: absolute;
	left: 14px;
	top: 50%;
	transform: translateY(-50%);
	font-size: 14px;
}
.search {
	background: rgba(255, 255, 255, 0.7);
	border: 1px solid rgba(231, 229, 228, 0.8);
	border-radius: 16px;
	padding: 12px 16px 12px 40px;
	font-size: 14px;
}
.list {
	padding: 8px 24px 0;
}
.day-block {
	margin-bottom: 20px;
}
.day-head {
	display: flex;
	justify-content: space-between;
	padding: 0 4px 8px;
}
.day-date {
	font-size: 13px;
	color: #78716c;
}
.day-sum {
	font-size: 12px;
	color: #a8a29e;
	display: flex;
	gap: 10px;
}
.card {
	background: #fff;
	border-radius: 24px;
	overflow: hidden;
	border: 1px solid #f5f5f4;
}
.tx {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px;
	background: #fff;
}
.tx.border {
	border-bottom: 1px solid #fafaf9;
}
.tx-icon {
	width: 48px;
	height: 48px;
	border-radius: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	flex-shrink: 0;
}
.tx-main {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
}
.tx-cat {
	font-size: 15px;
	font-weight: 500;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.tx-sub {
	font-size: 12px;
	color: #a8a29e;
	margin-top: 2px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.tx-amt {
	flex-shrink: 0;
	max-width: 42%;
	font-size: 16px;
	font-weight: 600;
	color: #292524;
	text-align: right;
}
.tx-amt.income {
	color: #10b981;
}
.footer-tip {
	text-align: center;
	color: #a8a29e;
	font-size: 12px;
	padding: 12px 0 24px;
}
.empty {
	padding: 80px 24px;
	text-align: center;
}
.empty-text {
	color: #a8a29e;
	font-size: 14px;
}
</style>
