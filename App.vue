<script>
// App.vue - 应用生命周期
export default {
	onLaunch() {
		console.log('App Launch')
		// 记录启动日志
		const logs = uni.getStorageSync('logs') || []
		logs.unshift(Date.now())
		uni.setStorageSync('logs', logs)
	},
	onShow() {
		console.log('App Show')
	},
	onHide() {
		console.log('App Hide')
	}
}
</script>

<style>
/* 全局样式 */
page {
	background-color: #f8f8f8;
}

.container {
	height: 100%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: space-between;
	padding: 200rpx 0;
	box-sizing: border-box;
}
</style>
