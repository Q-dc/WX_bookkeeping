<template>
	<!-- 首页 -->
	<view class="container">
		<!-- 欢迎语 -->
		<view class="title">{{ motto }}</view>
		<view class="subtitle">uni-app 混合开发 · 一套代码多端运行</view>

		<!-- 用户信息区域 -->
		<view class="userinfo">
			<!-- 未获取用户信息时显示按钮 -->
			<button v-if="!hasUserInfo" class="btn" @tap="getUserProfile">获取头像昵称</button>
			<!-- 已获取用户信息时显示头像和昵称 -->
			<view v-else class="user-box" @tap="bindViewTap">
				<image class="userinfo-avatar" :src="userInfo.avatarUrl" mode="aspectFill"></image>
				<text class="userinfo-nickname">{{ userInfo.nickName }}</text>
			</view>
		</view>

		<!-- 跳转日志 -->
		<button class="btn btn-outline" @tap="bindViewTap">查看启动日志</button>
	</view>
</template>

<script>
// 首页逻辑
export default {
	data() {
		return {
			motto: 'Hello World', // 欢迎语
			userInfo: {}, // 用户信息
			hasUserInfo: false // 是否已获取用户信息
		}
	},
	methods: {
		// 跳转到日志页
		bindViewTap() {
			uni.navigateTo({
				url: '/pages/logs/logs'
			})
		},
		// 获取用户信息（多端兼容）
		getUserProfile() {
			// #ifdef MP-WEIXIN
			uni.getUserProfile({
				desc: '展示用户信息',
				success: (res) => {
					this.userInfo = res.userInfo
					this.hasUserInfo = true
				},
				fail: (err) => {
					console.log('获取用户信息失败:', err)
					uni.showToast({ title: '获取失败', icon: 'none' })
				}
			})
			// #endif

			// #ifndef MP-WEIXIN
			// App / H5 等端暂用本地模拟数据
			this.userInfo = {
				avatarUrl: '/static/logo.png',
				nickName: '测试用户'
			}
			this.hasUserInfo = true
			// #endif
		}
	}
}
</script>

<style scoped>
/* 页面容器 */
.container {
	min-height: 100vh;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 40rpx;
	box-sizing: border-box;
	background-color: #f8f8f8;
}

/* 主标题 */
.title {
	font-size: 48rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 16rpx;
}

/* 副标题 */
.subtitle {
	font-size: 28rpx;
	color: #999;
	margin-bottom: 80rpx;
}

/* 用户信息区 */
.userinfo {
	margin-bottom: 60rpx;
}

/* 用户信息已获取后的展示 */
.user-box {
	display: flex;
	flex-direction: column;
	align-items: center;
}

/* 用户头像 */
.userinfo-avatar {
	width: 128rpx;
	height: 128rpx;
	border-radius: 50%;
	margin-bottom: 16rpx;
	background: #eee;
}

/* 用户昵称 */
.userinfo-nickname {
	font-size: 32rpx;
	color: #333;
}

/* 主按钮 */
.btn {
	width: 400rpx;
	height: 80rpx;
	line-height: 80rpx;
	background: #07c160;
	color: #fff;
	font-size: 30rpx;
	border-radius: 12rpx;
	margin-bottom: 24rpx;
}

/* 描边按钮 */
.btn-outline {
	background: #fff;
	color: #07c160;
	border: 2rpx solid #07c160;
}
</style>
