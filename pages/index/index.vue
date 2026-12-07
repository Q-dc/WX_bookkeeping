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

		<!-- 按日列表 -->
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
import { restoreSession, isLoggedIn, getLocalProfile } from '@/api/auth.js'
import { fetchLedgers, getCurrentLedgerId } from '@/api/ledger.js'
import { fetchRecords, fetchMonthSummary } from '@/api/record.js'
import { money, timeLabel, groupByDay, iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'

export default {
	components: { TabBar },
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			keyword: '',
			ledgerName: '默认账本',
			summary: { income: 0, expense: 0, balance: 0 },
			days: [],
			timer: null
		}
	},
	async onShow() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		await restoreSession()
		const safe = getCapsuleSafeArea()
		this.headerPaddingTop = safe.headerPaddingTop
		this.headerPaddingRight = safe.headerPaddingRight
		this.navBarHeight = safe.navBarHeight
		this.loadAll()
	},
	methods: {
		money,
		timeLabel,
		iconEmoji,
		async loadAll() {
			uni.showLoading({ title: '加载中' })
			try {
				getLocalProfile()
				const { data: ledgers } = await fetchLedgers()
				const lid = getCurrentLedgerId()
				const cur = (ledgers || []).find((l) => l.id === lid) || (ledgers || [])[0]
				if (cur) this.ledgerName = cur.name

				const [sum, rec] = await Promise.all([
					fetchMonthSummary(lid || cur?.id),
					fetchRecords(lid || cur?.id, this.keyword)
				])
				this.summary = sum
				this.days = groupByDay(rec.data)
			} finally {
				uni.hideLoading()
			}
		},
		onSearch(e) {
			this.keyword = e.detail.value
			clearTimeout(this.timer)
			this.timer = setTimeout(() => this.loadAll(), 300)
		},
		goAdd() {
			uni.navigateTo({ url: '/pages/record/add' })
		},
		goLedgers() {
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
.tx {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px;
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
