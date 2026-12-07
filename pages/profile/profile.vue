<template>
	<!-- 个人中心：修改头像、用户名，底部保存 -->
	<view class="page">
		<view
			class="header"
			:style="{
				paddingTop: headerPaddingTop + 'px',
				paddingRight: headerPaddingRight + 'px'
			}"
		>
			<text class="link" @tap="back">‹ 返回</text>
			<text class="title">个人中心</text>
			<view class="link-placeholder"></view>
		</view>

		<view class="card">
			<button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
				<image v-if="avatarUrl" class="avatar" :src="avatarUrl" mode="aspectFill" />
				<view v-else class="avatar placeholder">选头像</view>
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

		<!-- 底部保存：调用 updateUserProfile 写入 profiles + wechat_users -->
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

export default {
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 16,
			nickname: '', // 当前编辑昵称
			avatarUrl: '', // 预览头像（本地临时路径或网络地址）
			localAvatar: '', // 待上传的本地头像路径
			phone: '', // 业务唯一 ID（手机号，只读）
			originNickname: '', // 进入页时的原始昵称
			originAvatar: '', // 进入页时的原始头像
			saving: false
		}
	},
	computed: {
		/** 是否有可保存的修改 */
		canSave() {
			const name = String(this.nickname || '').trim()
			if (!name) return false
			const nickChanged = name !== String(this.originNickname || '').trim()
			const avatarChanged = !!this.localAvatar
			return nickChanged || avatarChanged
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
		await this.loadProfile()
	},
	methods: {
		/** 加载资料 */
		async loadProfile() {
			const p = (await refreshLocalProfile()) || getLocalProfile() || {}
			this.nickname = p.nickname || ''
			this.avatarUrl = p.avatar_url || ''
			this.phone = p.phone || p.id || ''
			this.originNickname = this.nickname
			this.originAvatar = this.avatarUrl
			this.localAvatar = ''
		},
		back() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/settings/settings' }) })
		},
		/** 选择微信头像 */
		onChooseAvatar(e) {
			const url = (e.detail && e.detail.avatarUrl) || ''
			if (!url) return
			this.avatarUrl = url
			this.localAvatar = url // 标记需上传
		},
		/** 输入用户名 */
		onNick(e) {
			this.nickname = String((e.detail && e.detail.value) || '')
		},
		/**
		 * 底部保存按钮
		 * 流程：校验 → 恢复会话 → updateUserProfile
		 *   1) 若有 localAvatar：uni.uploadFile → Storage avatars
		 *   2) update profiles（auth uuid）
		 *   3) sync wechat_users（按 phone 唯一 ID）
		 *   4) 写本地缓存 → 返回设置页
		 */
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
				// 用接口返回刷新页面状态
				this.nickname = next.nickname || name
				this.avatarUrl = next.avatar_url || this.avatarUrl
				this.originNickname = this.nickname
				this.originAvatar = this.avatarUrl
				this.localAvatar = ''

				uni.showToast({ title: '保存成功', icon: 'success' })
				setTimeout(() => this.back(), 500)
			} catch (e) {
				console.error('[profile.save]', e)
				uni.showToast({
					title: e.message || '保存失败',
					icon: 'none',
					duration: 3000
				})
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
	padding: 0 24px calc(100px + env(safe-area-inset-bottom));
	box-sizing: border-box;
}
.header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px 0 20px;
	box-sizing: border-box;
}
.title {
	font-size: 17px;
	font-weight: 600;
	color: #292524;
}
.link {
	font-size: 15px;
	color: #78716c;
	min-width: 48px;
}
.link-placeholder {
	min-width: 48px;
}
.card {
	background: #fff;
	border-radius: 24px;
	padding: 28px 16px;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 20px;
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
	padding: 12px 24px calc(12px + env(safe-area-inset-bottom));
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
