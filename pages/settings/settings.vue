<template>
	<!-- 设置页 -->
	<view class="page">
		<view
			class="header"
			:style="{
				paddingTop: headerPaddingTop + 'px',
				paddingRight: headerPaddingRight + 'px'
			}"
		>
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-title">设置</text>
			</view>
		</view>

		<!-- 用户：点击进入个人中心 -->
		<view class="user-card" @tap="goProfile">
			<image
				v-if="profile.avatar_url"
				class="avatar"
				:src="profile.avatar_url"
				mode="aspectFill"
				@error="onAvatarError"
			/>
			<view v-else class="avatar placeholder">微</view>
			<view class="user-meta">
				<text class="nickname">{{ profile.nickname || '微信用户' }}</text>
				<text class="openid">{{ maskPhone(profile.phone || profile.id) }}</text>
			</view>
			<text class="arrow">›</text>
		</view>

		<view class="sec">
			<text class="sec-title">账本</text>
			<view class="card">
				<view class="row">
					<view class="icon amber">📒</view>
					<text class="row-label">当前账本</text>
					<text class="row-val">{{ ledgerName }}</text>
				</view>
				<view class="line"></view>
				<view class="row" @tap="goLedgers">
					<view class="icon blue">📁</view>
					<text class="row-label">管理账本</text>
					<text class="arrow">›</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">通用</text>
			<view class="card">
				<view class="row">
					<view class="icon green">¥</view>
					<text class="row-label">货币</text>
					<text class="row-val">人民币 (CNY)</text>
				</view>
				<view class="line"></view>
				<view class="row">
					<view class="icon indigo">📅</view>
					<text class="row-label">日期格式</text>
					<text class="row-val">yyyy-MM-dd</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">数据</text>
			<view class="card">
				<view class="row" @tap="onClear">
					<view class="icon rose">🗑</view>
					<text class="row-label rose">清空所有数据</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">账号</text>
			<view class="card">
				<view class="row" @tap="onLogout">
					<view class="icon gray">↩</view>
					<text class="row-label">退出登录</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">关于</text>
			<view class="card">
				<view class="row">
					<view class="icon gray">ℹ</view>
					<text class="row-label">版本</text>
					<text class="row-val">1.0.0</text>
				</view>
			</view>
		</view>

		<tab-bar current="/pages/settings/settings" />
	</view>
</template>

<script>
import TabBar from '@/components/tab-bar.vue'
import { isLoggedIn, restoreSession, getLocalProfile, refreshLocalProfile, logout } from '@/api/auth.js'
import { fetchLedgers, getCurrentLedgerId } from '@/api/ledger.js'
import { clearAllRecords } from '@/api/record.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'

export default {
	components: { TabBar },
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			profile: {},
			ledgerName: '默认账本'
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
		// 优先读服务器最新资料，避免返回后仍显示旧昵称/头像
		this.profile = (await refreshLocalProfile()) || getLocalProfile() || {}
		const { data: ledgers } = await fetchLedgers()
		const lid = getCurrentLedgerId()
		const cur = (ledgers || []).find((l) => l.id === lid) || (ledgers || [])[0]
		if (cur) this.ledgerName = cur.name
	},
	methods: {
		/** 手机号脱敏 */
		maskPhone(phone) {
			const p = String(phone || '')
			if (p.length >= 7) return `${p.slice(0, 3)}****${p.slice(-4)}`
			return p || '未绑定手机号'
		},
		goProfile() {
			uni.navigateTo({ url: '/pages/profile/profile' })
		},
		/** 头像加载失败时回退占位 */
		onAvatarError() {
			this.profile = { ...this.profile, avatar_url: '' }
		},
		goLedgers() {
			uni.navigateTo({ url: '/pages/ledger/list' })
		},
		onClear() {
			uni.showModal({
				title: '确认清空',
				content: '将删除你的全部账单记录，不可恢复',
				success: async (res) => {
					if (!res.confirm) return
					const { error } = await clearAllRecords()
					uni.showToast({
						title: error ? '清空失败' : '已清空',
						icon: error ? 'none' : 'success'
					})
				}
			})
		},
		async onLogout() {
			await logout()
			uni.reLaunch({ url: '/pages/login/login' })
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	padding-bottom: 110px;
}
.header {
	padding: 0 0 8px 20px;
	box-sizing: border-box;
}
.nav {
	position: relative;
	display: flex;
	align-items: center;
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
.user-card {
	margin: 8px 16px 16px;
	background: #fff;
	border-radius: 24px;
	padding: 16px;
	display: flex;
	align-items: center;
	gap: 12px;
}
.user-meta {
	flex: 1;
	min-width: 0;
}
.avatar {
	width: 52px;
	height: 52px;
	border-radius: 18px;
	background: #f5f5f4;
}
.avatar.placeholder {
	display: flex;
	align-items: center;
	justify-content: center;
	color: #a8a29e;
	font-size: 18px;
}
.nickname {
	font-size: 16px;
	font-weight: 600;
	color: #292524;
	display: block;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.openid {
	font-size: 12px;
	color: #a8a29e;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.sec {
	padding: 0 16px 16px;
}
.sec-title {
	font-size: 12px;
	color: #a8a29e;
	padding: 0 12px 8px;
	display: block;
}
.card {
	background: #fff;
	border-radius: 24px;
	overflow: hidden;
}
.row {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 14px 16px;
}
.icon {
	width: 40px;
	height: 40px;
	border-radius: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 18px;
	background: #f5f5f4;
}
.icon.amber { background: #fffbeb; }
.icon.blue { background: #eff6ff; }
.icon.green { background: #ecfdf5; }
.icon.indigo { background: #eef2ff; }
.icon.rose { background: #fff1f2; }
.icon.gray { background: #f5f5f4; }
.row-label {
	flex: 1;
	font-size: 15px;
	font-weight: 500;
	color: #292524;
}
.row-label.rose { color: #f43f5e; }
.row-val {
	max-width: 48%;
	font-size: 13px;
	color: #a8a29e;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	text-align: right;
}
.arrow {
	font-size: 20px;
	color: #d6d3d1;
}
.line {
	height: 1px;
	background: #fafaf9;
	margin: 0 16px;
}
</style>
