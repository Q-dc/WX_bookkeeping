<template>
	<!-- 账本列表：左滑删除需确认，至少保留一个 -->
	<view class="page">
		<view class="header" :style="{ paddingTop: headerPaddingTop + 'px' }">
			<view class="nav" :style="{ height: navBarHeight + 'px' }">
				<text class="nav-left" @tap="back">‹ 返回</text>
				<text class="nav-title">账本</text>
			</view>
		</view>

		<view class="list">
			<view
				class="swipe"
				v-for="item in ledgers"
				:key="item.id"
			>
				<view class="swipe-del" @tap.stop="onAskDelete(item)">删除</view>
				<view
					class="card"
					:class="{ moving: touchingId === item.id && swiping }"
					:style="{ transform: 'translateX(' + swipeX(item.id) + 'px)' }"
					@touchstart="onTouchStart($event, item.id)"
					@touchmove="onTouchMove($event, item.id)"
					@touchend="onTouchEnd($event, item.id)"
					@touchcancel="onTouchEnd($event, item.id)"
					@tap="onCardTap(item)"
				>
					<view class="card-top">
						<view class="icon-wrap" :style="{ background: colorBg(item.color) }">
							<text>{{ iconEmoji(item.icon) }}</text>
						</view>
						<view class="meta">
							<text class="name">{{ item.name }}</text>
							<text class="count">{{ item.count }} 笔账单</text>
						</view>
						<text v-if="item.id === currentId" class="badge">当前</text>
					</view>
					<view class="card-bottom">
						<view class="col">
							<text class="k">收入</text>
							<text class="v green">¥{{ money(item.income) }}</text>
						</view>
						<view class="col">
							<text class="k">支出</text>
							<text class="v rose">¥{{ money(item.expense) }}</text>
						</view>
						<view class="col">
							<text class="k">结余</text>
							<text class="v">¥{{ money(item.balance) }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<view class="footer">
			<button class="new-btn" @tap="goCreate">＋ 新建账本</button>
		</view>
	</view>
</template>

<script>
import { isLoggedIn, restoreSession } from '@/api/auth.js'
import {
	fetchLedgers,
	setCurrentLedger,
	getCurrentLedgerId,
	deleteLedger
} from '@/api/ledger.js'
import { money, iconEmoji } from '@/utils/format.js'
import { getCapsuleSafeArea } from '@/utils/safe-area.js'
import { withLoading } from '@/utils/loading.js'

const COLOR_BG = {
	blue: '#dbeafe',
	rose: '#ffe4e6',
	emerald: '#d1fae5',
	cyan: '#cffafe',
	amber: '#fef3c7',
	purple: '#f3e8ff',
	teal: '#ccfbf1',
	green: '#dcfce7'
}

/** 左滑删除按钮宽度 */
const DEL_WIDTH = 76

export default {
	data() {
		return {
			headerPaddingTop: 20,
			navBarHeight: 44,
			ledgers: [],
			currentId: '',
			openId: '',
			offsets: {},
			touchStartX: 0,
			touchStartY: 0,
			touchingId: '',
			swiping: false,
			deleting: false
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
		this.closeSwipe()
		await this.reload()
	},
	methods: {
		money,
		iconEmoji,
		colorBg(c) {
			return COLOR_BG[c] || '#e0e7ff'
		},
		/** 读取左滑偏移 */
		swipeX(id) {
			const v = this.offsets[id]
			return typeof v === 'number' ? v : 0
		},
		/** 收起左滑 */
		closeSwipe() {
			this.openId = ''
			this.offsets = {}
		},
		/** 刷新列表 */
		async reload() {
			await withLoading(async () => {
				this.currentId = getCurrentLedgerId()
				const { data } = await fetchLedgers()
				this.ledgers = data
			})
		},
		onTouchStart(e, id) {
			const t = e.touches && e.touches[0]
			if (!t) return
			if (this.openId && this.openId !== id) {
				this.$set(this.offsets, this.openId, 0)
				this.openId = ''
			}
			this.touchStartX = t.clientX
			this.touchStartY = t.clientY
			this.touchingId = id
			this.swiping = false
		},
		onTouchMove(e, id) {
			if (this.touchingId !== id) return
			const t = e.touches && e.touches[0]
			if (!t) return
			const dx = t.clientX - this.touchStartX
			const dy = t.clientY - this.touchStartY
			if (!this.swiping) {
				if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 6) {
					this.touchingId = ''
					return
				}
				if (Math.abs(dx) < 8) return
				this.swiping = true
			}
			const base = this.openId === id ? -DEL_WIDTH : 0
			let x = base + dx
			if (x > 0) x = 0
			if (x < -DEL_WIDTH) x = -DEL_WIDTH
			this.$set(this.offsets, id, x)
		},
		onTouchEnd(e, id) {
			if (this.touchingId !== id) return
			this.touchingId = ''
			const x = this.swipeX(id)
			if (this.swiping) {
				if (x <= -DEL_WIDTH / 2) {
					this.openId = id
					this.$set(this.offsets, id, -DEL_WIDTH)
				} else {
					this.openId = ''
					this.$set(this.offsets, id, 0)
				}
			}
			this.swiping = false
		},
		/**
		 * 点击卡片：正在左滑时不切换；已展开则先收起
		 * @param {object} item
		 */
		onCardTap(item) {
			if (this.swiping) return
			if (this.openId === item.id) {
				this.closeSwipe()
				return
			}
			if (this.openId) {
				this.closeSwipe()
				return
			}
			this.selectLedger(item)
		},
		/**
		 * 弹出删除确认（至少保留一个账本）
		 * @param {object} item
		 */
		onAskDelete(item) {
			if (!item?.id || this.deleting) return
			if (this.ledgers.length <= 1) {
				this.closeSwipe()
				uni.showToast({ title: '至少保留一个账本', icon: 'none' })
				return
			}
			const tip =
				item.count > 0
					? `确定删除「${item.name}」吗？其下 ${item.count} 笔账单也会一并删除`
					: `确定删除「${item.name}」吗？`
			uni.showModal({
				title: '删除账本',
				content: tip,
				confirmText: '删除',
				confirmColor: '#ef4444',
				success: async (res) => {
					if (!res.confirm) {
						this.closeSwipe()
						return
					}
					await this.doDelete(item)
				}
			})
		},
		/**
		 * 执行删除
		 * @param {object} item
		 */
		async doDelete(item) {
			if (this.deleting) return
			this.deleting = true
			try {
				const { error } = await withLoading(
					() => deleteLedger(item.id, this.ledgers),
					'删除中'
				)
				if (error) {
					uni.showToast({ title: error.message || '删除失败', icon: 'none' })
					return
				}
				this.closeSwipe()
				uni.showToast({ title: '已删除', icon: 'success' })
				await this.reload()
			} finally {
				this.deleting = false
			}
		},
		back() {
			uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/index/index' }) })
		},
		goCreate() {
			uni.navigateTo({ url: '/pages/ledger/create' })
		},
		async selectLedger(item) {
			await setCurrentLedger(item.id)
			this.currentId = item.id
			uni.showToast({ title: `已切换到${item.name}`, icon: 'none' })
			setTimeout(() => uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/index/index' }) }), 300)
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
	color: #3b82f6;
	font-size: 15px;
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
.list {
	padding: 8px 20px;
}
.swipe {
	position: relative;
	overflow: hidden;
	border-radius: 24px;
	margin-bottom: 12px;
	background: #fff;
}
.swipe-del {
	position: absolute;
	right: 0;
	top: 0;
	bottom: 0;
	width: 76px;
	display: flex;
	align-items: center;
	justify-content: center;
	background: #ef4444;
	color: #fff;
	font-size: 15px;
	font-weight: 600;
	z-index: 1;
}
.card {
	position: relative;
	z-index: 2;
	background: #fff;
	border-radius: 24px;
	padding: 18px;
	border: 1px solid #f5f5f4;
	transition: transform 0.18s ease;
	box-sizing: border-box;
}
.card.moving {
	transition: none;
}
.card-top {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 14px;
}
.icon-wrap {
	width: 48px;
	height: 48px;
	border-radius: 16px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	flex-shrink: 0;
}
.meta {
	flex: 1;
	min-width: 0;
}
.name {
	font-size: 16px;
	font-weight: 600;
	color: #292524;
	display: block;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.count {
	font-size: 12px;
	color: #a8a29e;
}
.badge {
	flex-shrink: 0;
	font-size: 11px;
	color: #f59e0b;
	background: #fffbeb;
	padding: 2px 8px;
	border-radius: 999px;
}
.card-bottom {
	display: flex;
	border-top: 1px solid #f5f5f4;
	padding-top: 12px;
}
.col {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	gap: 4px;
}
.k {
	font-size: 12px;
	color: #a8a29e;
}
.v {
	font-size: 13px;
	font-weight: 600;
	color: #292524;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.v.green { color: #10b981; }
.v.rose { color: #f43f5e; }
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
.new-btn {
	width: 100%;
	height: 48px;
	line-height: 48px;
	border-radius: 999px;
	border: 2px dashed #bfdbfe;
	background: transparent;
	color: #3b82f6;
	font-size: 15px;
	font-weight: 600;
}
</style>
