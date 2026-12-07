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
/* 全局页面背景 */
page {
	background-color: #f6f3ee;
	min-height: 100%;
}

/* 页面容器 */
.container {
	background-color: #f6f3ee;
	min-height: 100vh;
	text-align: center;
}

/* 圆形关系/性别图标 */
.im {
	width: 60px;
	height: 60px;
	border-radius: 30px;
}

/* 弹性布局 */
.fx {
	display: flex;
}

/* 行内块 */
.inblo {
	display: inline-block;
}

/* 底部固定确定栏 */
.btnbomm {
	position: fixed;
	bottom: 0px;
	width: 100vw;
	display: flex;
	justify-content: center;
	height: 50px;
	line-height: 50px;
	border-top: 1px solid #ccc;
	background-color: #fff;
	color: #e93c50;
	font-size: 20px;
}

/* 金色提交按钮 */
.submit-btn {
	background-color: #d6bc71;
	color: #fff;
}
</style>
