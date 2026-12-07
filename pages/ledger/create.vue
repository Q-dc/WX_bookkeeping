<template>
	<!-- 新建账本 -->
	<view class="page">
		<view class="header" :style="headerStyle">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-left" @tap="back">取消</text>
				<text class="nav-title">新建账本</text>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">账本名称</text>
			<input class="input" placeholder="请输入账本名称" :value="name" @input="onName" maxlength="20" />
		</view>

		<view class="sec">
			<text class="sec-title">选择图标</text>
			<view class="grid">
				<view
					v-for="(ic, idx) in icons"
					:key="idx"
					class="icon-item"
					:class="{ on: selectedIcon === idx }"
					@tap="selectedIcon = idx"
				>
					<text>{{ iconEmoji(ic) }}</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">选择颜色</text>
			<view class="colors">
				<view
					v-for="(c, idx) in colors"
					:key="idx"
					class="color-dot"
					:class="{ on: selectedColor === idx }"
					:style="{ background: c.hex }"
					@tap="selectedColor = idx"
				></view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">预览</text>
			<view class="preview">
				<view class="preview-icon" :style="{ background: colors[selectedColor].bg }">
					<text>{{ iconEmoji(icons[selectedIcon]) }}</text>
				</view>
				<text class="preview-name">{{ name || '账本名称' }}</text>
			</view>
		</view>

		<view class="footer">
			<button class="save-btn" :class="{ on: !!name.trim() }" :disabled="!name.trim() || saving" @tap="save">
				{{ saving ? '保存中...' : '保存' }}
			</button>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { createLedger } from '@/api/ledger.js'
import { iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'

export default {
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			name: '',
			selectedIcon: 0,
			selectedColor: 0,
			saving: false,
			icons: ['book', 'card', 'banknote', 'pie', 'home', 'car', 'plane', 'gift', 'heart', 'star', 'folder', 'briefcase', 'grad'],
			colors: [
				{ key: 'blue', hex: '#3b82f6', bg: '#dbeafe' },
				{ key: 'rose', hex: '#f43f5e', bg: '#ffe4e6' },
				{ key: 'emerald', hex: '#10b981', bg: '#d1fae5' },
				{ key: 'cyan', hex: '#06b6d4', bg: '#cffafe' },
				{ key: 'amber', hex: '#f59e0b', bg: '#fef3c7' },
				{ key: 'purple', hex: '#a855f7', bg: '#f3e8ff' },
				{ key: 'teal', hex: '#14b8a6', bg: '#ccfbf1' },
				{ key: 'green', hex: '#22c55e', bg: '#dcfce7' }
			]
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
	async onLoad() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		await restoreSession()
		const safe = getCapsuleSafeArea()
		this.headerPaddingTop = safe.headerPaddingTop
		this.headerPaddingRight = safe.headerPaddingRight
		this.navBarHeight = safe.navBarHeight
	},
	methods: {
		iconEmoji,
		onName(e) {
			this.name = e.detail.value
		},
		back() {
			uni.navigateBack()
		},
		async save() {
			if (this.saving) return
			if (!this.name.trim()) {
				return uni.showToast({ title: '请输入名称', icon: 'none' })
			}
			this.saving = true
			uni.showLoading({ title: '保存中' })
			const { error } = await createLedger({
				name: this.name.trim(),
				icon: this.icons[this.selectedIcon],
				color: this.colors[this.selectedColor].key
			})
			uni.hideLoading()
			this.saving = false
			if (error) {
				return uni.showToast({ title: error.message || '保存失败', icon: 'none' })
			}
			uni.showToast({ title: '已创建', icon: 'success' })
			setTimeout(() => uni.navigateBack(), 400)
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
	font-size: 15px;
	color: #78716c;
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
.sec {
	padding: 16px 20px 0;
}
.sec-title {
	font-size: 13px;
	color: #a8a29e;
	padding: 0 8px 8px;
	display: block;
}
.input {
	background: #fff;
	border-radius: 20px;
	padding: 14px 16px;
	font-size: 15px;
}
.grid {
	background: #fff;
	border-radius: 24px;
	padding: 12px 8px;
	display: flex;
	flex-wrap: wrap;
}
.icon-item {
	width: 25%;
	height: 52px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 24px;
	border-radius: 16px;
	margin-bottom: 4px;
}
.icon-item.on {
	background: #eff6ff;
	transform: scale(1.06);
}
.colors {
	background: #fff;
	border-radius: 24px;
	padding: 18px;
	display: flex;
	flex-wrap: wrap;
	gap: 14px;
}
.color-dot {
	width: 36px;
	height: 36px;
	border-radius: 50%;
}
.color-dot.on {
	transform: scale(1.12);
	box-shadow: 0 0 0 3px #fff, 0 0 0 5px #e7e5e4;
}
.preview {
	background: #fff;
	border-radius: 24px;
	padding: 32px 20px;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12px;
}
.preview-icon {
	width: 64px;
	height: 64px;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 30px;
}
.preview-name {
	font-size: 20px;
	font-weight: 700;
	color: #292524;
	max-width: 100%;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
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
	background: #e7e5e4;
	color: #a8a29e;
	border-radius: 999px;
	font-size: 16px;
	font-weight: 600;
}
.save-btn.on {
	background: #f59e0b;
	color: #fff;
}
</style>
