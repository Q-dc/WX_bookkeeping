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

		<!-- 用户：点击头像/卡片 → 已登录进个人中心，访客去登录 -->
		<view class="user-card" @tap="goProfile">
			<image
				v-if="profile.avatar_url && !avatarBroken"
				class="avatar"
				:src="avatarSrc"
				mode="aspectFill"
				@error="onAvatarError"
			/>
			<view v-else class="avatar placeholder">{{ avatarLetter }}</view>
			<view class="user-meta">
				<text class="nickname">{{ guestMode ? '点击登录' : (profile.nickname || '微信用户') }}</text>
				<text class="openid">{{ guestMode ? '登录后同步账单数据' : maskPhone(profile.phone || profile.id) }}</text>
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
				<view class="row" @tap="onAccountTap">
					<view class="icon gray">↩</view>
					<text class="row-label">{{ guestMode ? '去登录' : '退出登录' }}</text>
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
import {
	isLoggedIn,
	isGuest,
	requireLogin,
	restoreSession,
	getLocalProfile,
	refreshLocalProfile,
	logout
} from '@/api/auth.js'
import { fetchLedgersLite, getCurrentLedgerId } from '@/api/ledger.js'
import { clearAllRecords } from '@/api/record.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'

export default {
	components: { TabBar },
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			profile: {},
			ledgerName: '默认账本',
			/** 是否访客模式 */
			guestMode: false,
			/** 头像图片是否加载失败（不清除本地 url） */
			avatarBroken: false
		}
	},
	computed: {
		/** 展示用头像地址（加时间戳避免微信缓存坏图） */
		avatarSrc() {
			const url = String(this.profile.avatar_url || '').trim()
			if (!url) return ''
			const sep = url.indexOf('?') >= 0 ? '&' : '?'
			return `${url}${sep}t=${this.profile.updated_at || Date.now()}`
		},
		/** 无头像时显示昵称首字 */
		avatarLetter() {
			if (this.guestMode) return '登'
			const name = String(this.profile.nickname || '微').trim()
			return name.slice(0, 1) || '微'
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
		this.guestMode = isGuest()
		if (this.guestMode) {
			this.profile = {}
			this.ledgerName = '默认账本'
			this.avatarBroken = false
			return
		}
		await restoreSession()
		await this.reload()
	},
	methods: {
		/** 加载设置页资料与当前账本 */
		async reload() {
			await withLoading(async () => {
				this.avatarBroken = false
				this.profile = (await refreshLocalProfile()) || getLocalProfile() || {}
				const { data: ledgers } = await fetchLedgersLite()
				const lid = getCurrentLedgerId()
				const cur = (ledgers || []).find((l) => l.id === lid) || (ledgers || [])[0]
				if (cur) this.ledgerName = cur.name
			})
		},
		/** 手机号脱敏 */
		maskPhone(phone) {
			const p = String(phone || '')
			if (p.length >= 7) return `${p.slice(0, 3)}****${p.slice(-4)}`
			return p || '未绑定手机号'
		},
		/** 头像/资料：访客跳登录 */
		goProfile() {
			if (!requireLogin()) return
			uni.navigateTo({ url: '/pages/profile/profile' })
		},
		/** 头像加载失败：仅切占位，保留 url 便于下次刷新 */
		onAvatarError() {
			this.avatarBroken = true
		},
		goLedgers() {
			if (!requireLogin()) return
			uni.navigateTo({ url: '/pages/ledger/list' })
		},
		onClear() {
			if (!requireLogin()) return
			uni.showModal({
				title: '确认清空',
				content: '将删除你的全部账单记录，不可恢复',
				success: async (res) => {
					if (!res.confirm) return
					await withLoading(async () => {
						const { error } = await clearAllRecords()
						uni.showToast({
							title: error ? '清空失败' : '已清空',
							icon: error ? 'none' : 'success'
						})
					}, '清空中')
				}
			})
		},
		/** 账号区：访客去登录 / 已登录退出 */
		async onAccountTap() {
			if (this.guestMode || !isLoggedIn()) {
				requireLogin({ replace: true })
				return
			}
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
