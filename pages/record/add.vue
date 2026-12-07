<template>
	<!-- 记一笔 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: statusBar + 'px' }">
			<text class="link" @tap="back">取消</text>
			<text class="title">记账</text>
			<text class="link amber" @tap="save">保存</text>
		</view>

		<view class="amount-card">
			<text class="label">金额</text>
			<view class="amount-row">
				<text class="yen">¥</text>
				<input
					class="amount"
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
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import { fetchCategories, createRecord } from '@/api/record.js'
import { iconEmoji } from '@/utils/format.js'

export default {
	data() {
		return {
			statusBar: 20,
			type: 'expense',
			amount: '',
			note: '',
			selectedCategory: 'e4',
			categories: []
		}
	},
	async onLoad() {
		if (!isLoggedIn()) {
			uni.reLaunch({ url: '/pages/login/login' })
			return
		}
		await restoreSession()
		this.statusBar = uni.getSystemInfoSync().statusBarHeight || 20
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
			if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) this.amount = val
		},
		onNote(e) {
			this.note = e.detail.value
		},
		back() {
			uni.navigateBack()
		},
		async save() {
			const n = Number(this.amount)
			if (!n || n <= 0) {
				return uni.showToast({ title: '请输入金额', icon: 'none' })
			}
			if (!this.selectedCategory) {
				return uni.showToast({ title: '请选择分类', icon: 'none' })
			}
			uni.showLoading({ title: '保存中' })
			const { error } = await createRecord({
				type: this.type,
				amount: n,
				category_id: this.selectedCategory,
				note: this.note
			})
			uni.hideLoading()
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
	padding-bottom: 40px;
}
.header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 12px 24px 16px;
}
.link {
	font-size: 15px;
	color: #78716c;
	width: 48px;
}
.link.amber {
	color: #f59e0b;
	text-align: right;
}
.title {
	font-size: 18px;
	font-weight: 600;
	color: #292524;
}
.amount-card {
	margin: 8px 24px 20px;
	background: #fff;
	border-radius: 28px;
	padding: 20px;
}
.label {
	font-size: 13px;
	color: #a8a29e;
}
.amount-row {
	display: flex;
	align-items: baseline;
	margin-top: 12px;
	gap: 6px;
}
.yen {
	font-size: 28px;
	color: #a8a29e;
}
.amount {
	flex: 1;
	font-size: 40px;
	font-weight: 600;
	color: #292524;
}
.type-toggle {
	margin: 0 24px 20px;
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
	padding: 0 24px 20px;
}
.sec-title {
	font-size: 13px;
	color: #a8a29e;
	padding: 0 8px 10px;
	display: block;
}
.cat-grid {
	background: #fff;
	border-radius: 28px;
	padding: 20px 12px;
	display: flex;
	flex-wrap: wrap;
}
.cat {
	width: 25%;
	display: flex;
	flex-direction: column;
	align-items: center;
	margin-bottom: 16px;
}
.cat-icon {
	width: 52px;
	height: 52px;
	border-radius: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	border: 2px solid transparent;
}
.cat-icon.on {
	transform: scale(1.08);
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
	min-height: 100px;
	background: #fff;
	border-radius: 28px;
	padding: 18px;
	box-sizing: border-box;
	font-size: 14px;
}
</style>
