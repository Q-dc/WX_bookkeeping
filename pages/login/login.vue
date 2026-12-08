<template>
	<!-- 微信手机号一键登录（可暂不登录先浏览） -->
	<view class="page">
		<view class="hero">
			<view class="logo">📒</view>
			<text class="title">轻记账</text>
			<text class="desc">授权手机号后开始独立记账</text>
		</view>

		<view class="actions">
			<!-- 必须用 button + getPhoneNumber 才能弹出手机号授权 -->
			<button
				class="btn btn-primary"
				open-type="getPhoneNumber"
				:loading="loading"
				:disabled="loading"
				@getphonenumber="onGetPhoneNumber"
			>
				一键登录
			</button>
			<!-- 审核要求：允许先浏览再自愿登录 -->
			<button class="btn btn-ghost" :disabled="loading" @tap="onSkip">暂不登录</button>
		</view>
	</view>
</template>

<script>
import { loginWithPhone, isLoggedIn, restoreSession, enterAsGuest } from '@/api/auth.js'

export default {
	data() {
		return { loading: false }
	},
	async onShow() {
		// 已有本地会话则直接进首页，无需再次授权
		if (isLoggedIn()) {
			await restoreSession()
			if (isLoggedIn()) {
				uni.reLaunch({ url: '/pages/index/index' })
			}
		}
	},
	methods: {
		/** 暂不登录：访客进首页，不调业务接口 */
		onSkip() {
			enterAsGuest()
			uni.reLaunch({ url: '/pages/index/index' })
		},
		/** 微信手机号授权回调 */
		async onGetPhoneNumber(e) {
			const detail = e.detail || {}
			if (detail.errMsg && detail.errMsg.indexOf('ok') === -1) {
				uni.showToast({ title: '需要授权手机号才能登录', icon: 'none' })
				return
			}
			const phoneCode = detail.code
			if (!phoneCode) {
				uni.showToast({ title: '未获取到手机号授权，请升级微信后重试', icon: 'none' })
				return
			}
			if (this.loading) return
			this.loading = true
			try {
				await loginWithPhone(phoneCode)
				uni.showToast({ title: '登录成功', icon: 'success' })
				setTimeout(() => {
					uni.reLaunch({ url: '/pages/index/index' })
				}, 400)
			} catch (err) {
				console.error(err)
				uni.showToast({ title: err.message || '登录失败', icon: 'none', duration: 3000 })
			} finally {
				this.loading = false
			}
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 48px 32px;
	box-sizing: border-box;
}
.hero {
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 80px;
}
.logo {
	width: 88px;
	height: 88px;
	border-radius: 28px;
	background: #fff7ed;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 44px;
	margin-bottom: 20px;
	box-shadow: 0 8px 30px rgba(245, 158, 11, 0.15);
}
.title {
	font-size: 28px;
	font-weight: 700;
	color: #292524;
	margin-bottom: 8px;
}
.desc {
	font-size: 14px;
	color: #a8a29e;
}
.actions {
	width: 100%;
	display: flex;
	flex-direction: column;
	gap: 16px;
}
.btn {
	width: 100%;
	height: 48px;
	line-height: 48px;
	border-radius: 999px;
	font-size: 16px;
	font-weight: 600;
	padding: 0;
	margin: 0;
	box-sizing: border-box;
}
.btn::after {
	border: none;
}
/* 金黄渐变主按钮 */
.btn-primary {
	background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 55%, #fcd34d 100%);
	color: #fff;
	box-shadow: 0 8px 20px rgba(245, 158, 11, 0.28);
}
.btn-primary[disabled] {
	opacity: 0.7;
}
/* 白底描边次按钮（参考图） */
.btn-ghost {
	background: #fff;
	color: #44403c;
	border: 1px solid #e7e5e4;
	box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}
</style>
