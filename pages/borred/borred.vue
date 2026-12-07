<template>
	<!-- 祝福卡片预览与分享页 -->
	<view class="bottmed">
		<view class="zufued">
			<!-- 贺卡背景 -->
			<view class="zufuimg-wrap">
				<image :src="bgSrc" class="zufuimg" mode="aspectFill"></image>
				<view class="zufuer">
					<image :src="avatarUrl" class="zufutou" mode="aspectFill"></image>
					<view class="card">
						<view>祝<text style="margin-left: 10px;">{{ inputname }}：</text></view>
						<view style="margin-top:15px">{{ ontext }}</view>
						<view style="margin-top:30px;text-align: right;">{{ selfname }}</view>
						<view style="text-align: right">{{ dataTime }}</view>
					</view>
				</view>
			</view>
		</view>
		<!-- 底部操作 -->
		<view class="bottomed">
			<view class="onile" @tap="ourset">换一个</view>
			<view style="margin-left: 20px;">
				<!-- #ifdef MP-WEIXIN -->
				<button class="twile" style="width: 120px;" open-type="share">送祝福</button>
				<!-- #endif -->
				<!-- #ifndef MP-WEIXIN -->
				<button class="twile" style="width: 120px;" @tap="shareTip">送祝福</button>
				<!-- #endif -->
			</view>
		</view>
	</view>
</template>

<script>
// 祝福卡片页
export default {
	data() {
		return {
			inputname: '', // 对方称呼
			seetname: '', // 关系
			sex: '', // 性别
			ontext: '', // 祝福语
			selfname: '', // 落款
			avatarUrl: '', // 头像
			dataTime: '', // 日期
			bgSrc: '/static/image/zufu.png' // 贺卡背景
		}
	},
	onLoad(options) {
		const now = new Date()
		const dataTime = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
		this.inputname = options.inputname || ''
		this.seetname = options.seetname || ''
		this.sex = options.sex || ''
		this.ontext = options.ontext ? decodeURIComponent(options.ontext) : ''
		this.selfname = options.selfname || ''
		this.avatarUrl = options.avatarUrl ? decodeURIComponent(options.avatarUrl) : ''
		this.dataTime = dataTime
		// #ifdef MP-WEIXIN
		uni.showShareMenu({ withShareTicket: true })
		// #endif
	},
	// 微信分享配置
	onShareAppMessage() {
		return {
			title: `${this.selfname}给您发来祝福`,
			desc: '你也可以制作祝福话送给TA哟！',
			path: `/pages/carde/carde?inputname=${this.inputname}&ontext=${encodeURIComponent(this.ontext)}&selfname=${this.selfname}&avatarUrl=${encodeURIComponent(this.avatarUrl)}&dataTime=${this.dataTime}&bgSrc=${this.bgSrc}&seetname=${this.seetname}`
		}
	},
	methods: {
		// 换一个：回到首页重新制作
		ourset() {
			uni.reLaunch({ url: '/pages/index/index' })
		},
		// App端分享提示
		shareTip() {
			uni.showToast({ title: '请使用右上角分享或截图发送', icon: 'none' })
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

/* 底部按钮行 */
.bottomed {
	display: flex;
	justify-content: center;
	margin-top: 10px;
}

/* 换一个按钮 */
.onile {
	height: 37px;
	line-height: 37px;
	width: 120px;
	text-align: center;
	border: 1px solid #d6bc71;
	color: #d6bc71;
	border-radius: 4px;
}

/* 送祝福按钮 */
.twile {
	width: 120px;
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
