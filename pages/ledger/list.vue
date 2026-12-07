<template>
	<!-- 账本列表 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: statusBar + 'px' }">
			<text class="link" @tap="back">‹ 返回</text>
			<text class="title">账本</text>
			<text class="link blue" @tap="goCreate">＋</text>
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

		<button class="new-btn" @tap="goCreate">＋ 新建账本</button>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { fetchLedgers, setCurrentLedger, getCurrentLedgerId } from '@/api/ledger.js'
import { money, iconEmoji } from '@/utils/format.js'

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
			statusBar: 20,
			ledgers: [],
			currentId: ''
		}
	},
	async onShow() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		await restoreSession()
		this.statusBar = uni.getSystemInfoSync().statusBarHeight || 20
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
	padding-bottom: 40px;
}
.header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 12px 20px 16px;
}
.link {
	color: #3b82f6;
	font-size: 15px;
	width: 56px;
}
.link.blue {
	text-align: right;
	font-size: 22px;
}
.title {
	font-size: 18px;
	font-weight: 600;
	color: #292524;
}
.list {
	padding: 8px 24px;
}
.card {
	background: #fff;
	border-radius: 24px;
	padding: 20px;
	margin-bottom: 14px;
	border: 1px solid #f5f5f4;
}
.card-top {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 16px;
}
.icon-wrap {
	width: 52px;
	height: 52px;
	border-radius: 18px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 24px;
}
.meta {
	flex: 1;
}
.name {
	font-size: 16px;
	font-weight: 600;
	color: #292524;
	display: block;
}
.count {
	font-size: 12px;
	color: #a8a29e;
}
.badge {
	font-size: 11px;
	color: #f59e0b;
	background: #fffbeb;
	padding: 2px 8px;
	border-radius: 999px;
}
.card-bottom {
	display: flex;
	border-top: 1px solid #f5f5f4;
	padding-top: 14px;
}
.col {
	flex: 1;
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
}
.v.green { color: #10b981; }
.v.rose { color: #f43f5e; }
.new-btn {
	margin: 8px 24px;
	height: 48px;
	line-height: 48px;
	border-radius: 24px;
	border: 2px dashed #bfdbfe;
	background: transparent;
	color: #3b82f6;
	font-size: 15px;
	font-weight: 600;
}
</style>
