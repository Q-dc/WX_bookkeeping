<template>
	<!-- 记一笔 -->
	<view class="page">
		<view class="header" :style="headerStyle">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-left" @tap="back">取消</text>
				<!-- 相对屏幕水平居中，不受左右不对称影响 -->
				<text class="nav-title">记账</text>
			</view>
		</view>

		<view class="amount-card">
			<text class="label">金额</text>
			<view class="amount-row">
				<text class="yen">¥</text>
				<input
					class="amount"
					:class="{ long: isLongAmount }"
					type="digit"
					placeholder="0.00"
					:value="amount"
					@input="onAmount"
					focus
				/>
			</view>
		</view>

		<view class="type-toggle">
			<view class="type-item" :class="{ on: type === 'income' }" @tap="switchType('income')">收入</view>
			<view class="type-item" :class="{ on: type === 'expense' }" @tap="switchType('expense')">支出</view>
		</view>

		<view class="sec">
			<text class="sec-title">分类</text>
			<view class="cat-grid">
				<view
					v-for="cat in categories"
					:key="cat.id"
					class="cat"
					@tap="selectCat(cat.id)"
				>
					<view
						class="cat-icon"
						:class="{ on: selectedCategory === cat.id }"
						:style="{ background: cat.bg, color: cat.color }"
					>{{ iconEmoji(cat.icon) }}</view>
					<text class="cat-name" :class="{ on: selectedCategory === cat.id }">{{ cat.name }}</text>
				</view>
			</view>
		</view>

		<view class="sec">
			<text class="sec-title">备注</text>
			<textarea class="note" placeholder="添加备注（可选）" :value="note" @input="onNote" />
		</view>

		<view class="footer">
			<button class="save-btn" :loading="saving" :disabled="saving" @tap="save">
				{{ saving ? '保存中...' : '保存' }}
			</button>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { fetchCategories, createRecord } from '@/api/record.js'
import { iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'

export default {
	data() {
		return {
			headerPaddingTop: 20,
			headerPaddingRight: 87,
			navBarHeight: 44,
			type: 'expense',
			amount: '',
			note: '',
			selectedCategory: 'e4',
			categories: [],
			saving: false
		}
	},
	computed: {
		headerStyle() {
			return {
				paddingTop: this.headerPaddingTop + 'px',
				paddingRight: this.headerPaddingRight + 'px'
			}
		},
		/** 金额位数多时缩小字号，避免截断 */
		isLongAmount() {
			return String(this.amount || '').replace(/\./g, '').length >= 7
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
		this.loadCats()
	},
	methods: {
		iconEmoji,
		async loadCats() {
			const { data } = await fetchCategories(this.type)
			this.categories = data
			if (data.length && !data.find((c) => c.id === this.selectedCategory)) {
				this.selectedCategory = data[0].id
			}
		},
		switchType(t) {
			this.type = t
			this.selectedCategory = t === 'income' ? 'i1' : 'e4'
			this.loadCats()
		},
		selectCat(id) {
			this.selectedCategory = id
		},
		onAmount(e) {
			const val = e.detail.value
			if (val === '' || /^\d{0,10}(\.\d{0,2})?$/.test(val)) this.amount = val
		},
		onNote(e) {
			this.note = e.detail.value
		},
		back() {
			uni.navigateBack()
		},
		async save() {
			if (this.saving) return
			const n = Number(this.amount)
			if (!n || n <= 0) {
				return uni.showToast({ title: '请输入金额', icon: 'none' })
			}
			if (!this.selectedCategory) {
				return uni.showToast({ title: '请选择分类', icon: 'none' })
			}
			this.saving = true
			uni.showLoading({ title: '保存中' })
			const { error } = await createRecord({
				type: this.type,
				amount: n,
				category_id: this.selectedCategory,
				note: this.note
			})
			uni.hideLoading()
			this.saving = false
			if (error) {
				return uni.showToast({ title: error.message || '保存失败', icon: 'none' })
			}
			uni.showToast({ title: '已保存', icon: 'success' })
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
.amount-card {
	margin: 8px 20px 16px;
	background: #fff;
	border-radius: 24px;
	padding: 18px 20px;
	overflow: hidden;
}
.label {
	font-size: 13px;
	color: #a8a29e;
}
.amount-row {
	display: flex;
	align-items: center;
	margin-top: 10px;
	width: 100%;
	min-width: 0;
}
.yen {
	flex-shrink: 0;
	font-size: 28px;
	color: #a8a29e;
	margin-right: 6px;
	line-height: 1.2;
}
.amount {
	flex: 1;
	min-width: 0;
	width: 0;
	height: 52px;
	line-height: 52px;
	font-size: 36px;
	font-weight: 600;
	color: #292524;
}
.amount.long {
	font-size: 28px;
}
.type-toggle {
	margin: 0 20px 16px;
	background: #fff;
	border-radius: 999px;
	padding: 6px;
	display: flex;
}
.type-item {
	flex: 1;
	text-align: center;
	padding: 12px;
	border-radius: 999px;
	font-size: 14px;
	color: #78716c;
}
.type-item.on {
	background: #292524;
	color: #fff;
}
.sec {
	padding: 0 20px 16px;
}
.sec-title {
	font-size: 13px;
	color: #a8a29e;
	padding: 0 8px 10px;
	display: block;
}
.cat-grid {
	background: #fff;
	border-radius: 24px;
	padding: 16px 8px 8px;
	display: flex;
	flex-wrap: wrap;
}
.cat {
	width: 25%;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 12px;
}
.cat-icon {
	width: 48px;
	height: 48px;
	border-radius: 14px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	border: 2px solid transparent;
	box-sizing: border-box;
}
.cat-icon.on {
	transform: scale(1.06);
	border-color: #292524;
}
.cat-name {
	margin-top: 6px;
	font-size: 12px;
	color: #78716c;
}
.cat-name.on {
	color: #292524;
	font-weight: 500;
}
.note {
	width: 100%;
	min-height: 88px;
	background: #fff;
	border-radius: 24px;
	padding: 16px;
	box-sizing: border-box;
	font-size: 14px;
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
</style>
