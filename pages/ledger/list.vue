<template>
	<!-- 账本列表 -->
	<view class="page">
		<view class="header" :style="headerStyle">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-left" @tap="back">‹ 返回</text>
				<text class="nav-title">账本</text>
			</view>
		</view>

		<view class="list">
			<view
				class="card"
				v-for="item in ledgers"
				:key="item.id"
				@tap="selectLedger(item)"
			>
				<view class="card-top">
					<view class="icon-wrap" :style="{ background: colorBg(item.color) }">
						<text>{{ iconEmoji(item.icon) }}</text>
					</view>
					<view class="meta">
						<text class="name">{{ item.name }}</text>
						<text class="count">{{ item.count }} 笔账单</text>
					</view>
					<text v-if="item.id === currentId" class="badge">当前</text>
				</view>
				<view class="card-bottom">
					<view class="col">
						<text class="k">收入</text>
						<text class="v green">¥{{ money(item.income) }}</text>
					</view>
					<view class="col">
						<text class="k">支出</text>
						<text class="v rose">¥{{ money(item.expense) }}</text>
					</view>
					<view class="col">
						<text class="k">结余</text>
						<text class="v">¥{{ money(item.balance) }}</text>
					</view>
				</view>
			</view>
		</view>

		<view class="footer">
			<button class="new-btn" @tap="goCreate">＋ 新建账本</button>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { fetchLedgers, setCurrentLedger, getCurrentLedgerId } from '@/api/ledger.js'
import { money, iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'

const COLOR_BG = {
	blue: '#dbeafe',
	rose: '#ffe4e6',
	emerald: '#d1fae5',
	cyan: '#cffafe',
	amber: '#fef3c7',
	purple: '#f3e8ff',
	teal: '#ccfbf1',
	green: '#dcfce7'
}

export default {
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			ledgers: [],
			currentId: ''
		}
	},
	computed: {
		headerStyle() {
			return {
				paddingTop: this.headerPaddingTop + 'px',
				paddingRight: this.headerPaddingRight + 'px'
			}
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
		this.currentId = getCurrentLedgerId()
		const { data } = await fetchLedgers()
		this.ledgers = data
	},
	methods: {
		money,
		iconEmoji,
		colorBg(c) {
			return COLOR_BG[c] || '#e0e7ff'
		},
		back() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/index/index' }) })
		},
		goCreate() {
			uni.navigateTo({ url: '/pages/ledger/create' })
		},
		async selectLedger(item) {
			await setCurrentLedger(item.id)
			this.currentId = item.id
			uni.showToast({ title: `已切换到${item.name}`, icon: 'none' })
			setTimeout(() => uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/index/index' }) }), 300)
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	padding-bottom: calc(100px + env(safe-area-inset-bottom));
	box-sizing: border-box;
}
.header {
	padding-left: 16px;
	padding-bottom: 8px;
	box-sizing: border-box;
}
.nav {
	position: relative;
	display: flex;
	align-items: center;
}
.nav-left {
	position: relative;
	z-index: 2;
	color: #3b82f6;
	font-size: 15px;
	padding: 8px 4px;
}
.nav-title {
	position: absolute;
	left: 0;
	right: 0;
	text-align: center;
	font-size: 17px;
	font-weight: 600;
	color: #292524;
	pointer-events: none;
}
.list {
	padding: 8px 20px;
}
.card {
	background: #fff;
	border-radius: 24px;
	padding: 18px;
	margin-bottom: 12px;
	border: 1px solid #f5f5f4;
}
.card-top {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 14px;
}
.icon-wrap {
	width: 48px;
	height: 48px;
	border-radius: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	flex-shrink: 0;
}
.meta {
	flex: 1;
	min-width: 0;
}
.name {
	font-size: 16px;
	font-weight: 600;
	color: #292524;
	display: block;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.count {
	font-size: 12px;
	color: #a8a29e;
}
.badge {
	flex-shrink: 0;
	font-size: 11px;
	color: #f59e0b;
	background: #fffbeb;
	padding: 2px 8px;
	border-radius: 999px;
}
.card-bottom {
	display: flex;
	border-top: 1px solid #f5f5f4;
	padding-top: 12px;
}
.col {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	gap: 4px;
}
.k {
	font-size: 12px;
	color: #a8a29e;
}
.v {
	font-size: 13px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.v.green { color: #10b981; }
.v.rose { color: #f43f5e; }
.footer {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
	background: rgba(250, 250, 249, 0.96);
	border-top: 1px solid #f5f5f4;
	box-sizing: border-box;
}
.new-btn {
	width: 100%;
	height: 48px;
	line-height: 48px;
	border-radius: 999px;
	border: 2px dashed #bfdbfe;
	background: transparent;
	color: #3b82f6;
	font-size: 15px;
	font-weight: 600;
}
</style>
