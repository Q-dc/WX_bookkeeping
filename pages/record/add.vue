<template>
	<!-- 记一笔 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: headerPaddingTop + 'px' }">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<!-- 左侧按钮避开内容，标题整屏居中 -->
				<text class="nav-left" @tap="back">取消</text>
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
					placeholder="请输入金额"
					:value="amount"
					:focus="amountFocus"
					@input="onAmount"
					@blur="amountFocus = false"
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
			<text class="sec-title">备注（可选）</text>
			<!-- 用 input 避免点保存时 textarea 抢焦点跳转 -->
			<input
				class="note"
				type="text"
				placeholder="添加备注（可选）"
				:value="note"
				:focus="noteFocus"
				confirm-type="done"
				@input="onNote"
				@focus="noteFocus = true"
				@blur="noteFocus = false"
			/>
		</view>

		<view class="footer">
			<!-- hold-keyboard：避免点保存先聚焦到备注 -->
			<button
				class="save-btn"
				:loading="saving"
				:disabled="saving"
				hold-keyboard
				@tap.stop="save"
			>
				{{ saving ? '保存中...' : '保存' }}
			</button>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { fetchCategories, fetchMostUsedCategoryId, createRecord } from '@/api/record.js'
import { iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'

export default {
	data() {
		return {
			headerPaddingTop: 20,
			navBarHeight: 44,
			type: 'expense',
			amount: '',
			note: '',
			selectedCategory: '',
			categories: [],
			saving: false,
			/** 金额框是否聚焦（仅进入页时自动一次） */
			amountFocus: true,
			/** 备注是否聚焦（仅用户主动点备注时） */
			noteFocus: false
		}
	},
	computed: {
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
		this.navBarHeight = safe.navBarHeight
		this.amountFocus = true
		this.noteFocus = false
		this.loadCats()
	},
	methods: {
		iconEmoji,
		/**
		 * 加载分类，并默认选中使用最多的；无记录则选第一项
		 */
		async loadCats() {
			await withLoading(async () => {
				const [{ data }, mostUsedId] = await Promise.all([
					fetchCategories(this.type),
					fetchMostUsedCategoryId(this.type)
				])
				this.categories = data || []
				if (!this.categories.length) {
					this.selectedCategory = ''
					return
				}
				const hit = mostUsedId && this.categories.find((c) => c.id === mostUsedId)
				this.selectedCategory = hit ? hit.id : this.categories[0].id
			})
		},
		switchType(t) {
			this.type = t
			this.selectedCategory = ''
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
		/**
		 * 校验必填项：金额 > 0、已选分类
		 * @returns {string} 错误文案，通过则空串
		 */
		validate() {
			const n = Number(this.amount)
			if (this.amount === '' || this.amount == null) return '请填写金额'
			if (!n || n <= 0) return '金额必须大于 0'
			if (!this.selectedCategory) return '请选择分类'
			return ''
		},
		/** 弹出校验提示（先收起键盘，避免被挡住） */
		tip(msg) {
			try {
				uni.hideKeyboard()
			} catch (e) {}
			uni.showToast({ title: msg, icon: 'none', duration: 2200 })
		},
		async save() {
			if (this.saving) return
			// 收起键盘并取消备注聚焦，避免先跳到备注再保存
			this.amountFocus = false
			this.noteFocus = false
			try {
				uni.hideKeyboard()
			} catch (e) {}

			const errMsg = this.validate()
			if (errMsg) {
				this.tip(errMsg)
				return
			}
			const n = Number(this.amount)
			this.saving = true
			try {
				const { error } = await withLoading(
					() =>
						createRecord({
							type: this.type,
							amount: n,
							category_id: this.selectedCategory,
							note: this.note || ''
						}),
					'保存中'
				)
				if (error) {
					return this.tip(error.message || '保存失败')
				}
				uni.showToast({ title: '已保存', icon: 'success' })
				setTimeout(() => uni.navigateBack(), 400)
			} finally {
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
	padding-bottom: calc(100px + env(safe-area-inset-bottom));
	box-sizing: border-box;
}
.header {
	padding-bottom: 8px;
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
.amount-card {
	margin: 8px 20px 16px;
	background: #fff;
	border-radius: 24px;
	padding: 18px 20px;
	overflow: hidden;
	box-sizing: border-box;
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
	height: 48px;
	line-height: 48px;
	background: #fff;
	border-radius: 24px;
	padding: 0 16px;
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
