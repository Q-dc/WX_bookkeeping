<template>
	<!-- 收到分享的祝福卡片页 -->
	<view class="bottmed">
		<view class="zufued">
			<view class="zufuimg-wrap">
				<image :src="bgSrc" class="zufuimg" mode="aspectFill"></image>
				<view class="zufuer">
					<image
						:src="avatarUrl"
						class="zufutou"
						mode="aspectFill"
						@error="errorFunction"
					></image>
					<view class="card">
						<view>祝<text style="margin-left: 10px;">{{ inputname }}：</text></view>
						<view style="margin-top:15px">{{ ontext }}</view>
						<view style="margin-top:30px;text-align: right;">{{ selfname }}</view>
						<view style="text-align: right">{{ dataTime }}</view>
					</view>
				</view>
			</view>
		</view>
		<!-- 我也要发 -->
		<view class="bottomed">
			<view style="display: flex;justify-content: center;">
				<button class="twile" style="width: 200px;" @tap="ourset">点这里，我也要发</button>
			</view>
		</view>
	</view>
</template>

<script>
import { relationList } from '@/utils/blessings.js'

// 分享落地页
export default {
	data() {
		return {
			inputname: '', // 对方称呼
			seetname: '', // 关系
			ontext: '', // 祝福语
			selfname: '', // 落款
			avatarUrl: '', // 头像
			dataTime: '', // 日期
			bgSrc: '/static/image/zufu.png', // 背景
			imgset: '/static/image/1.png' // 头像失败时的兜底图
		}
	},
	onLoad(options) {
		this.inputname = options.inputname || ''
		this.seetname = options.seetname || ''
		this.ontext = options.ontext ? decodeURIComponent(options.ontext) : ''
		this.selfname = options.selfname || ''
		this.avatarUrl = options.avatarUrl ? decodeURIComponent(options.avatarUrl) : ''
		this.dataTime = options.dataTime || ''
		if (options.bgSrc) {
			this.bgSrc = options.bgSrc
		}
		// 按关系匹配兜底头像
		const found = relationList.find(v => v.name === this.seetname)
		if (found) {
			this.imgset = found.img
		}
		// #ifdef MP-WEIXIN
		uni.showShareMenu({ withShareTicket: true })
		// #endif
	},
	methods: {
		// 我也要发：去首页制作
		ourset() {
			uni.reLaunch({ url: '/pages/index/index' })
		},
		// 头像加载失败用关系图标
		errorFunction() {
			this.avatarUrl = this.imgset
		}
	}
}
</script>

<style scoped>
/* 红色底页 */
.bottmed {
	background-color: #e93d51;
	min-height: 100vh;
}

/* 贺卡居中 */
.zufued {
	padding: 0px 10px;
	display: flex;
	justify-content: center;
	padding-top: 50px;
}

/* 贺卡容器 */
.zufuimg-wrap {
	width: 300px;
	height: 430px;
	position: relative;
}

/* 背景图 */
.zufuimg {
	width: 300px;
	height: 430px;
}

/* 贺卡内容叠层 */
.zufuer {
	position: absolute;
	top: 60px;
	left: 50px;
	right: 50px;
}

/* 头像 */
.zufutou {
	width: 80px;
	height: 80px;
	border-radius: 50%;
	margin-left: 60px;
	background: #eee;
}

/* 祝福文字区 */
.card {
	margin-top: 20px;
	width: 200px;
	font-size: 15px;
	color: #666;
}

/* 底部固定按钮 */
.bottomed {
	position: fixed;
	bottom: 40px;
	width: 100vw;
}

/* 我也要发按钮 */
.twile {
	width: 200px;
	text-align: center;
	background-color: #d6bc71;
	color: #fff;
	border-radius: 4px;
	font-size: 14px;
	line-height: 37px;
	height: 37px;
	padding: 0;
}
</style>
