<template>
	<!-- 底部导航：账单 / 统计 / 设置 -->
	<view class="tabbar">
		<view
			v-for="item in tabs"
			:key="item.path"
			class="tab-item"
			:class="{ active: current === item.path }"
			@tap="go(item.path)"
		>
			<text class="tab-icon">{{ item.icon }}</text>
			<text class="tab-label">{{ item.label }}</text>
			<view class="dot" :class="{ show: current === item.path }"></view>
		</view>
	</view>
</template>

<script>
export default {
	props: {
		current: { type: String, default: '/pages/index/index' } // 当前页路径
	},
	data() {
		return {
			tabs: [
				{ path: '/pages/index/index', label: '账单', icon: '📒' },
				{ path: '/pages/stats/stats', label: '统计', icon: '📊' },
				{ path: '/pages/settings/settings', label: '设置', icon: '⚙️' }
			]
		}
	},
	methods: {
		go(path) {
			if (path === this.current) return
			uni.reLaunch({ url: path })
		}
	}
}
</script>

<style scoped>
.tabbar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	z-index: 50;
	display: flex;
	justify-content: space-around;
	align-items: center;
	padding: 8px 24px calc(8px + env(safe-area-inset-bottom));
	background: rgba(255, 255, 255, 0.92);
	border-top: 1px solid #f5f5f4;
	backdrop-filter: blur(12px);
}
.tab-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 2px;
	padding: 8px;
	color: #a8a29e;
}
.tab-item.active {
	color: #d97706;
}
.tab-icon {
	font-size: 22px;
	line-height: 1;
}
.tab-item.active .tab-icon {
	transform: translateY(-2px) scale(1.08);
}
.tab-label {
	font-size: 10px;
}
.dot {
	width: 4px;
	height: 4px;
	border-radius: 50%;
	background: transparent;
	transform: scale(0);
}
.dot.show {
	background: #f59e0b;
	transform: scale(1);
}
</style>
