<template>
	<!-- 新建账本 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: statusBar + 'px' }">
			<text class="link" @tap="back">取消</text>
			<text class="title">新建账本</text>
			<text class="link" :class="{ amber: !!name }" @tap="save">保存</text>
		</view>

		<view class="sec">
			<text class="sec-title">账本名称</text>
			<input class="input" placeholder="请输入账本名称" :value="name" @input="onName" />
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
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { createLedger } from '@/api/ledger.js'
import { iconEmoji } from '@/utils/format.js'

export default {
	data() {
		return {
			statusBar: 20,
			name: '',
			selectedIcon: 0,
			selectedColor: 0,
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
	async onLoad() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		await restoreSession()
		this.statusBar = uni.getSystemInfoSync().statusBarHeight || 20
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
			if (!this.name.trim()) {
				return uni.showToast({ title: '请输入名称', icon: 'none' })
			}
			uni.showLoading({ title: '保存中' })
			const { error } = await createLedger({
				name: this.name.trim(),
				icon: this.icons[this.selectedIcon],
				color: this.colors[this.selectedColor].key
			})
			uni.hideLoading()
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
}
.header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 12px 20px 16px;
	border-bottom: 1px solid #f5f5f4;
}
.link {
	width: 48px;
	font-size: 15px;
	color: #3b82f6;
}
.link.amber {
	color: #f59e0b;
	text-align: right;
}
.title {
	font-size: 18px;
	font-weight: 600;
}
.sec {
	padding: 20px 24px 0;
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
	border-radius: 28px;
	padding: 16px;
	display: flex;
	flex-wrap: wrap;
}
.icon-item {
	width: 25%;
	height: 56px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 24px;
	border-radius: 50%;
	margin-bottom: 8px;
}
.icon-item.on {
	background: #eff6ff;
	transform: scale(1.08);
}
.colors {
	background: #fff;
	border-radius: 28px;
	padding: 20px;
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
	transform: scale(1.15);
	box-shadow: 0 0 0 3px #fff, 0 0 0 5px #e7e5e4;
}
.preview {
	background: #fff;
	border-radius: 32px;
	padding: 40px 20px;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 12px;
}
.preview-icon {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 34px;
}
.preview-name {
	font-size: 22px;
	font-weight: 700;
	color: #292524;
}
</style>
