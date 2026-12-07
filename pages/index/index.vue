<template>
	<!-- 首页 -->
	<view class="container">
		<!-- 用户信息区域 -->
		<view class="userinfo">
			<!-- 未获取用户信息时显示按钮 -->
			<block v-if="!hasUserInfo">
				<button @tap="getUserProfile">获取头像昵称</button>
			</block>
			<!-- 已获取用户信息时显示头像和昵称 -->
			<block v-else>
				<image @tap="bindViewTap" class="userinfo-avatar" :src="userInfo.avatarUrl" mode="cover"></image>
				<text class="userinfo-nickname">{{ userInfo.nickName }}</text>
			</block>
		</view>
		<!-- 欢迎语 -->
		<view class="usermotto">
			<text class="user-motto">{{ motto }}</text>
		</view>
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
		// 点击头像跳转到日志页
		bindViewTap() {
			uni.navigateTo({
				url: '/pages/logs/logs'
			})
		},
		// 获取用户信息
		getUserProfile() {
			// #ifdef MP-WEIXIN
			// 微信小程序端使用getUserProfile
			wx.getUserProfile({
				desc: '展示用户信息',
				success: (res) => {
					this.userInfo = res.userInfo
					this.hasUserInfo = true
				}
			})
			// #endif

			// #ifdef APP-PLUS
			// App端使用uni API获取用户信息
			uni.getUserInfo({
				provider: 'weixin',
				success: (res) => {
					this.userInfo = res.userInfo
					this.hasUserInfo = true
				},
				fail: (err) => {
					console.log('获取用户信息失败:', err)
				}
			})
			// #endif
		}
	}
}
</script>

<style scoped>
/* 用户信息容器 */
.userinfo {
	display: flex;
	flex-direction: column;
	align-items: center;
	color: #aaa;
}

/* 用户头像 */
.userinfo-avatar {
	overflow: hidden;
	width: 128rpx;
	height: 128rpx;
	margin: 20rpx;
	border-radius: 50%;
}

/* 欢迎语区域 */
.usermotto {
	margin-top: 200px;
}
</style>
