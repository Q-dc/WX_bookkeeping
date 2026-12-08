<template>
	<!-- 账单首页：避开微信右上角胶囊 -->
	<view class="page">
		<view
			class="header"
			:style="{
				paddingTop: headerPaddingTop + 'px',
				paddingRight: headerPaddingRight + 'px'
			}"
		>
			<view class="header-row" :style="{ minHeight: navBarHeight + 'px' }">
				<view class="ledger-switch" @tap="goLedgers">
					<text class="ledger-name">{{ ledgerName }}</text>
					<text class="chev">▼</text>
				</view>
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

		<!-- 本月汇总 -->
		<view class="summary-card">
			<view class="sum-item">
				<text class="sum-label">本月收入</text>
				<text class="sum-val">¥{{ money(summary.income) }}</text>
			</view>
			<view class="sum-item">
				<text class="sum-label">本月支出</text>
				<text class="sum-val">¥{{ money(summary.expense) }}</text>
			</view>
			<view class="sum-item">
				<text class="sum-label amber">结余</text>
				<text class="sum-val amber">¥{{ money(summary.balance) }}</text>
			</view>
		</view>

		<!-- 按日列表（无限滚动） -->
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
					<!-- 左滑删除：内容层左移露出删除按钮 -->
					<view
						class="swipe"
						v-for="(tx, idx) in day.transactions"
						:key="tx.id"
						:class="{ border: idx < day.transactions.length - 1 }"
					>
						<view class="swipe-del" @tap.stop="onDelete(tx)">删除</view>
						<view
							class="tx"
							:class="{ moving: touchingId === tx.id && swiping }"
							:style="{ transform: 'translateX(' + swipeX(tx.id) + 'px)' }"
							@touchstart="onTouchStart($event, tx.id)"
							@touchmove="onTouchMove($event, tx.id)"
							@touchend="onTouchEnd($event, tx.id)"
							@touchcancel="onTouchEnd($event, tx.id)"
						>
							<view
								class="tx-icon"
								:style="{ background: (tx.categories && tx.categories.bg) || '#f5f5f4', color: (tx.categories && tx.categories.color) || '#78716c' }"
							>
								{{ iconEmoji(tx.categories && tx.categories.icon) }}
							</view>
							<view class="tx-main">
								<text class="tx-cat">{{ (tx.categories && tx.categories.name) || '其他' }}</text>
								<text class="tx-sub">{{ timeLabel(tx.recorded_at) }}<text v-if="tx.note"> · {{ tx.note }}</text></text>
							</view>
							<text class="tx-amt" :class="{ income: tx.type === 'income' }">
								{{ tx.type === 'income' ? '+' : '-' }}{{ money(tx.amount) }}
							</text>
						</view>
					</view>
				</view>
			</view>
			<view class="footer-tip">
				<text v-if="loadingMore">加载中...</text>
				<text v-else-if="!hasMore">没有更多了</text>
			</view>
		</view>
		<view v-else class="empty">
			<text class="empty-text">暂无账单</text>
			<button class="empty-btn" @tap="goAdd">记一笔</button>
		</view>

		<!-- 悬浮记一笔：放在底部导航上方，避开胶囊 -->
		<view class="fab" @tap="goAdd">
			<text class="fab-plus">＋</text>
			<text class="fab-label">记一笔</text>
		</view>

		<tab-bar current="/pages/index/index" />
	</view>
</template>

<script>
import TabBar from '@/components/tab-bar.vue'
import { ensureAuthReady, isLoggedIn, isGuest, requireLogin } from '@/api/auth.js'
import { fetchHomeData, fetchRecordsPage, deleteRecord } from '@/api/record.js'
import { money, timeLabel, groupByDay, iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'
import { readCache, writeCache, HOME_CACHE_KEY } from '@/utils/cache.js'

/** 左滑露出删除按钮的宽度 */
const DEL_WIDTH = 76

export default {
	components: { TabBar },
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			keyword: '',
			ledgerName: '默认账本',
			ledgerId: null,
			summary: { income: 0, expense: 0, balance: 0 },
			/** 已加载的扁平账单 */
			records: [],
			page: 0,
			hasMore: true,
			loadingMore: false,
			timer: null,
			/** 当前展开删除的账单 id */
			openId: '',
			/** 各行偏移量 */
			offsets: {},
			/** 触摸起点 */
			touchStartX: 0,
			touchStartY: 0,
			touchingId: '',
			/** 是否判定为横向滑动 */
			swiping: false,
			deleting: false
		}
	},
	computed: {
		/** 按天分组展示 */
		days() {
			return groupByDay(this.records)
		}
	},
	async onShow() {
		// 未登录且非访客 → 去登录（可点「暂不登录」）
		if (!isLoggedIn() && !isGuest()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		const safe = getCapsuleSafeArea()
		this.headerPaddingTop = safe.headerPaddingTop
		this.headerPaddingRight = safe.headerPaddingRight
		this.navBarHeight = safe.navBarHeight
		this.closeSwipe()
		// 访客：不调接口，展示空态
		if (isGuest()) {
			this.ledgerName = '默认账本'
			this.summary = { income: 0, expense: 0, balance: 0 }
			this.records = []
			this.hasMore = false
			this.page = 0
			return
		}
		// 有缓存先上屏，再静默拉新
		this.applyHomeCache()
		await ensureAuthReady()
		this.loadAll()
	},
	/** 触底加载更多 */
	onReachBottom() {
		if (isGuest()) return
		this.loadMore()
	},
	methods: {
		money,
		timeLabel,
		iconEmoji,
		/** 读取某行左滑偏移 */
		swipeX(id) {
			const v = this.offsets[id]
			return typeof v === 'number' ? v : 0
		},
		/** 收起所有左滑 */
		closeSwipe() {
			this.openId = ''
			this.offsets = {}
		},
		onTouchStart(e, id) {
			const t = e.touches && e.touches[0]
			if (!t) return
			// 点开另一行时先收起
			if (this.openId && this.openId !== id) {
				this.$set(this.offsets, this.openId, 0)
				this.openId = ''
			}
			this.touchStartX = t.clientX
			this.touchStartY = t.clientY
			this.touchingId = id
			this.swiping = false
		},
		onTouchMove(e, id) {
			if (this.touchingId !== id) return
			const t = e.touches && e.touches[0]
			if (!t) return
			const dx = t.clientX - this.touchStartX
			const dy = t.clientY - this.touchStartY
			// 纵向滚动优先
			if (!this.swiping) {
				if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
					this.touchingId = ''
					return
				}
				if (Math.abs(dx) < 8) return
				this.swiping = true
			}
			// 左滑为负；已展开时从 -DEL_WIDTH 起算
			const base = this.openId === id ? -DEL_WIDTH : 0
			let x = base + dx
			if (x > 0) x = 0
			if (x < -DEL_WIDTH) x = -DEL_WIDTH
			this.$set(this.offsets, id, x)
		},
		onTouchEnd(e, id) {
			if (this.touchingId !== id) return
			this.touchingId = ''
			const x = this.swipeX(id)
			if (this.swiping) {
				// 超过一半则展开，否则回弹
				if (x <= -DEL_WIDTH / 2) {
					this.openId = id
					this.$set(this.offsets, id, -DEL_WIDTH)
				} else {
					this.openId = ''
					this.$set(this.offsets, id, 0)
				}
			}
			this.swiping = false
		},
		/**
		 * 删除账单：无二次确认
		 * @param {object} tx
		 */
		async onDelete(tx) {
			if (!tx?.id || this.deleting) return
			this.deleting = true
			try {
				const { error } = await withLoading(() => deleteRecord(tx.id), '删除中')
				if (error) {
					uni.showToast({ title: error.message || '删除失败', icon: 'none' })
					return
				}
				this.closeSwipe()
				uni.showToast({ title: '已删除', icon: 'success' })
				await this.loadAll()
			} finally {
				this.deleting = false
			}
		},
		/** 应用本地首页缓存（无关键字时） */
		applyHomeCache() {
			if (this.keyword) return false
			const cache = readCache(HOME_CACHE_KEY)
			if (!cache || !cache.records) return false
			this.ledgerName = cache.ledgerName || this.ledgerName
			this.ledgerId = cache.ledgerId || this.ledgerId
			this.summary = cache.summary || this.summary
			this.records = cache.records || []
			this.hasMore = !!cache.hasMore
			this.page = 0
			return true
		},
		async loadAll() {
			const hasCache = !this.keyword && this.records.length > 0
			await withLoading(
				async () => {
					const home = await fetchHomeData(this.keyword, 0)
					this.ledgerName = home.ledgerName
					this.ledgerId = home.ledgerId
					this.summary = home.summary
					this.records = home.records || []
					this.hasMore = !!home.hasMore
					this.page = 0
					if (!this.keyword) {
						writeCache(HOME_CACHE_KEY, {
							ledgerName: this.ledgerName,
							ledgerId: this.ledgerId,
							summary: this.summary,
							records: this.records,
							hasMore: this.hasMore
						})
					}
				},
				'加载中',
				{ silent: hasCache }
			)
		},
		/** 无限滚动下一页 */
		async loadMore() {
			if (!this.hasMore || this.loadingMore || !this.ledgerId) return
			this.loadingMore = true
			try {
				const next = this.page + 1
				const res = await fetchRecordsPage({
					ledgerId: this.ledgerId,
					keyword: this.keyword,
					page: next
				})
				this.records = this.records.concat(res.data || [])
				this.hasMore = !!res.hasMore
				this.page = next
			} finally {
				this.loadingMore = false
			}
		},
		onSearch(e) {
			if (isGuest()) return
			this.keyword = e.detail.value
			clearTimeout(this.timer)
			this.timer = setTimeout(() => this.loadAll(), 300)
		},
		goAdd() {
			if (!requireLogin()) return
			uni.navigateTo({ url: '/pages/record/add' })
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
	padding-bottom: 120px;
}
.header {
	position: sticky;
	top: 0;
	z-index: 40;
	background: rgba(250, 250, 249, 0.92);
	padding-left: 20px;
	padding-bottom: 16px;
	box-sizing: border-box;
}
.header-row {
	display: flex;
	align-items: center;
	margin-bottom: 12px;
}
.ledger-switch {
	display: flex;
	align-items: center;
	gap: 4px;
	max-width: 70%;
	min-width: 0;
}
.ledger-name {
	font-size: 22px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.chev {
	font-size: 10px;
	color: #a8a29e;
	flex-shrink: 0;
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
.summary-card {
	margin: 8px 24px 24px;
	background: linear-gradient(135deg, #fff, #f5f5f4);
	border-radius: 24px;
	padding: 20px;
	display: flex;
	box-shadow: 0 8px 30px rgba(0, 0, 0, 0.04);
}
.sum-item {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	gap: 4px;
}
.sum-label {
	font-size: 12px;
	color: #a8a29e;
}
.sum-label.amber,
.sum-val.amber {
	color: #f59e0b;
}
.sum-val {
	font-size: 15px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.list {
	padding: 0 24px;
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
	min-width: 0;
	max-width: 62%;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	justify-content: flex-end;
}
.card {
	background: #fff;
	border-radius: 24px;
	overflow: hidden;
	border: 1px solid #f5f5f4;
}
.swipe {
	position: relative;
	overflow: hidden;
	background: #fff;
}
.swipe.border {
	border-bottom: 1px solid #fafaf9;
}
.swipe-del {
	position: absolute;
	right: 0;
	top: 0;
	bottom: 0;
	width: 76px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: #ef4444;
	color: #fff;
	font-size: 15px;
	font-weight: 600;
	z-index: 1;
}
.tx {
	position: relative;
	z-index: 2;
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px;
	background: #fff;
	transition: transform 0.18s ease;
	box-sizing: border-box;
}
.tx.moving {
	transition: none;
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
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.tx-amt.income {
	color: #10b981;
}
.empty {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 60px 24px;
}
.empty-text {
	color: #a8a29e;
	font-size: 14px;
	margin-bottom: 16px;
}
.empty-btn {
	width: 140px;
	height: 40px;
	line-height: 40px;
	background: #f59e0b;
	color: #fff;
	border-radius: 999px;
	font-size: 15px;
	font-weight: 600;
}
.footer-tip {
	text-align: center;
	color: #a8a29e;
	font-size: 12px;
	padding: 8px 0 24px;
}
.fab {
	position: fixed;
	right: 20px;
	bottom: calc(88px + env(safe-area-inset-bottom));
	z-index: 45;
	display: flex;
	align-items: center;
	gap: 4px;
	padding: 12px 18px;
	background: #f59e0b;
	color: #fff;
	border-radius: 999px;
	box-shadow: 0 10px 24px rgba(245, 158, 11, 0.35);
}
.fab-plus {
	font-size: 20px;
	line-height: 1;
}
.fab-label {
	font-size: 14px;
	font-weight: 600;
}
</style>
