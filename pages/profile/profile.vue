<template>
	<!-- 个人中心：修改头像、用户名 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: headerPaddingTop + 'px' }">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-left" @tap="back">‹ 返回</text>
				<text class="nav-title">个人中心</text>
			</view>
		</view>

		<view class="card">
			<button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
				<image
					v-if="avatarUrl && !avatarBroken"
					class="avatar"
					:src="avatarDisplay"
					mode="aspectFill"
					@error="onAvatarError"
				/>
				<view v-else class="avatar placeholder">{{ avatarLetter }}</view>
			</button>
			<text class="hint">点击更换头像</text>
		</view>

		<view class="sec">
			<text class="label">用户名</text>
			<input
				class="input"
				type="text"
				:value="nickname"
				placeholder="请输入用户名"
				maxlength="20"
				@input="onNick"
			/>
		</view>

		<view class="sec">
			<text class="label">手机号（账号 ID）</text>
			<text class="phone">{{ phone || '—' }}</text>
		</view>

		<view class="footer">
			<button
				class="save-btn"
				:class="{ disabled: !canSave }"
				:loading="saving"
				:disabled="saving || !canSave"
				@tap="onSave"
			>
				{{ saving ? '保存中...' : '保存' }}
			</button>
		</view>
	</view>
</template>

<script>
import {
	isLoggedIn,
	restoreSession,
	getLocalProfile,
	updateUserProfile,
	refreshLocalProfile
} from '@/api/auth.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'

export default {
	data() {
		return {
			headerPaddingTop: 20,
			navBarHeight: 44,
			nickname: '',
			avatarUrl: '',
			localAvatar: '',
			phone: '',
			originNickname: '',
			originAvatar: '',
			saving: false,
			avatarBroken: false
		}
	},
	computed: {
		canSave() {
			const name = String(this.nickname || '').trim()
			if (!name) return false
			const nickChanged = name !== String(this.originNickname || '').trim()
			const avatarChanged = !!this.localAvatar
			return nickChanged || avatarChanged
		},
		/** 头像展示地址 */
		avatarDisplay() {
			const url = String(this.localAvatar || this.avatarUrl || '').trim()
			if (!url) return ''
			// 本地临时文件不加参数；网络地址加时间戳防缓存
			if (url.indexOf('http') !== 0) return url
			const sep = url.indexOf('?') >= 0 ? '&' : '?'
			return `${url}${sep}t=${Date.now()}`
		},
		/** 占位首字 */
		avatarLetter() {
			const name = String(this.nickname || '选').trim()
			return name.slice(0, 1) || '选'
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
		this.navBarHeight = safe.navBarHeight
		await this.loadProfile()
	},
	methods: {
		async loadProfile() {
			await withLoading(async () => {
				this.avatarBroken = false
				const p = (await refreshLocalProfile()) || getLocalProfile() || {}
				this.nickname = p.nickname || ''
				this.avatarUrl = p.avatar_url || ''
				this.phone = p.phone || p.id || ''
				this.originNickname = this.nickname
				this.originAvatar = this.avatarUrl
				this.localAvatar = ''
			})
		},
		back() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/settings/settings' }) })
		},
		onChooseAvatar(e) {
			const url = (e.detail && e.detail.avatarUrl) || ''
			if (!url) return
			this.avatarBroken = false
			this.avatarUrl = url
			this.localAvatar = url
		},
		onAvatarError() {
			this.avatarBroken = true
		},
		onNick(e) {
			this.nickname = String((e.detail && e.detail.value) || '')
		},
		async onSave() {
			if (this.saving) return
			const name = String(this.nickname || '').trim()
			if (!name) {
				uni.showToast({ title: '请填写用户名', icon: 'none' })
				return
			}
			if (!this.canSave) {
				uni.showToast({ title: '没有修改内容', icon: 'none' })
				return
			}

			this.saving = true
			uni.showLoading({ title: '保存中', mask: true })
			try {
				const next = await updateUserProfile({
					nickname: name,
					localAvatar: this.localAvatar || ''
				})
				this.nickname = next.nickname || name
				this.avatarUrl = next.avatar_url || this.avatarUrl
				this.originNickname = this.nickname
				this.originAvatar = this.avatarUrl
				this.localAvatar = ''
				uni.showToast({ title: '保存成功', icon: 'success' })
				setTimeout(() => this.back(), 500)
			} catch (e) {
				console.error('[profile.save]', e)
				uni.showToast({ title: e.message || '保存失败', icon: 'none', duration: 3000 })
			} finally {
				uni.hideLoading()
				this.saving = false
			}
		}
	}
}
</script>

<style scoped>
.page {
	min-height: 100vh;
	background: #fafaf9;
	padding: 0 20px calc(100px + env(safe-area-inset-bottom));
	box-sizing: border-box;
}
.header {
	margin: 0 -20px;
	padding-bottom: 12px;
	box-sizing: border-box;
}
.nav {
	position: relative;
	display: flex;
	align-items: center;
	width: 100%;
}
.nav-left {
	position: relative;
	z-index: 2;
	font-size: 15px;
	color: #78716c;
	padding: 8px 16px;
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
.card {
	background: #fff;
	border-radius: 24px;
	padding: 28px 16px;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 16px;
}
.avatar-btn {
	padding: 0;
	margin: 0;
	background: transparent;
	border: none;
	line-height: 1;
}
.avatar-btn::after {
	border: none;
}
.avatar {
	width: 88px;
	height: 88px;
	border-radius: 28px;
	background: #f5f5f4;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #a8a29e;
	font-size: 14px;
}
.hint {
	margin-top: 10px;
	font-size: 12px;
	color: #a8a29e;
}
.sec {
	background: #fff;
	border-radius: 20px;
	padding: 16px;
	margin-bottom: 12px;
}
.label {
	display: block;
	font-size: 12px;
	color: #a8a29e;
	margin-bottom: 8px;
}
.input {
	height: 44px;
	line-height: 44px;
	font-size: 16px;
	color: #292524;
	background: #fafaf9;
	border-radius: 12px;
	padding: 0 14px;
}
.phone {
	font-size: 16px;
	color: #292524;
	font-weight: 500;
}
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
.save-btn {
	width: 100%;
	height: 48px;
	line-height: 48px;
	background: #f59e0b;
	color: #fff;
	border-radius: 999px;
	font-size: 16px;
	font-weight: 600;
}
.save-btn.disabled,
.save-btn[disabled] {
	opacity: 0.45;
}
</style>
