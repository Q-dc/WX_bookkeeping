<template>
	<!-- 启动日志页 -->
	<view class="container log-list">
		<text class="log-item" v-for="(log, index) in logs" :key="log.timeStamp">
			{{ index + 1 }}. {{ log.date }}
		</text>
	</view>
</template>

<script>
// 日志页逻辑
import { formatTime } from '../../utils/util.js'

export default {
	data() {
		return {
			logs: [] // 启动日志列表
		}
	},
	// 页面加载时读取日志
	onLoad() {
		const rawLogs = uni.getStorageSync('logs') || []
		this.logs = rawLogs.map(log => ({
			date: formatTime(new Date(log)),
			timeStamp: log
		}))
	}
}
</script>

<style scoped>
/* 日志列表 */
.log-list {
	display: flex;
	flex-direction: column;
	padding: 40rpx;
}

/* 单条日志 */
.log-item {
	margin: 10rpx;
}
</style>
