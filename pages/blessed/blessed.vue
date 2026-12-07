<template>
	<!-- 编辑祝福内容页 -->
	<view class="saved">
		<!-- 对方称呼 -->
		<view class="item">
			<text class="key">对方称呼</text>
			<input
				class="value"
				:value="inputname"
				@input="setToName"
				placeholder="请输入对方称呼"
			/>
		</view>
		<!-- 祝福落款 -->
		<view class="item">
			<text class="key">祝福落款</text>
			<input
				class="value"
				:value="selfname"
				@input="setNickName"
				placeholder="请输入你的姓名"
			/>
		</view>
		<!-- 祝福语编辑 -->
		<view class="item setitem">
			<textarea
				class="textarea"
				:value="ontext"
				@input="bindChangeText"
				maxlength="75"
				placeholder="请输入祝福语录"
			></textarea>
			<text class="word-tips">75字以内</text>
		</view>
		<!-- 选择其他祝福语 -->
		<view class="select-panel" @tap="xuanze">
			<text>选择其他推荐祝福语</text>
			<image src="/static/image/aer.png" class="aerimg"></image>
		</view>
		<!-- 保存：信息不全时校验；齐全时选头像 -->
		<view>
			<!-- #ifdef MP-WEIXIN -->
			<button
				v-if="!inputname || !selfname || !ontext"
				class="submit-btn"
				style="width:300px"
				@tap="btnseet"
			>保存</button>
			<button
				v-else
				class="submit-btn"
				style="width:300px"
				open-type="chooseAvatar"
				@chooseavatar="chooseavatar"
			>保存</button>
			<!-- #endif -->

			<!-- #ifndef MP-WEIXIN -->
			<button class="submit-btn" style="width:300px" @tap="saveAndChooseAvatar">保存</button>
			<!-- #endif -->
		</view>
	</view>
</template>

<script>
// 编辑祝福页
export default {
	data() {
		return {
			inputname: '', // 对方称呼
			seetname: '', // 关系
			sex: '', // 性别
			ontext: '', // 祝福语
			selfname: '' // 落款姓名
		}
	},
	onLoad(options) {
		this.inputname = options.inputname || ''
		this.seetname = options.seetname || ''
		this.sex = options.sex || ''
		this.ontext = options.ontext ? decodeURIComponent(options.ontext) : ''
		this.selfname = options.selfname || ''
	},
	methods: {
		// 校验必填项
		validateForm() {
			if (!this.inputname) {
				uni.showToast({ title: '请输入对方称呼', icon: 'none' })
				return false
			}
			if (!this.selfname) {
				uni.showToast({ title: '请输入你的姓名', icon: 'none' })
				return false
			}
			if (!this.ontext) {
				uni.showToast({ title: '请输入祝福语录', icon: 'none' })
				return false
			}
			return true
		},
		// 信息不完整时点保存，仅做校验提示
		btnseet() {
			this.validateForm()
		},
		// 微信小程序：选择头像后跳转卡片页
		chooseavatar(e) {
			const avatarUrl = e.detail.avatarUrl
			if (avatarUrl) {
				this.goBorred(avatarUrl)
			}
		},
		// App/H5：选图或用默认头像后跳转
		saveAndChooseAvatar() {
			if (!this.validateForm()) return
			uni.chooseImage({
				count: 1,
				sizeType: ['compressed'],
				sourceType: ['album', 'camera'],
				success: (res) => {
					this.goBorred(res.tempFilePaths[0])
				},
				fail: () => {
					// 未选图时用关系默认图标
					this.goBorred('/static/image/1.png')
				}
			})
		},
		// 跳转祝福卡片页
		goBorred(avatarUrl) {
			uni.navigateTo({
				url: `/pages/borred/borred?inputname=${this.inputname}&seetname=${this.seetname}&sex=${this.sex}&selfname=${this.selfname}&ontext=${encodeURIComponent(this.ontext)}&avatarUrl=${encodeURIComponent(avatarUrl)}`
			})
		},
		// 返回重选祝福语
		xuanze() {
			uni.navigateTo({
				url: `/pages/preview/preview?inputname=${this.inputname}&seetname=${this.seetname}&sex=${this.sex}&selfname=${this.selfname}`
			})
		},
		// 更新对方称呼
		setToName(e) {
			this.inputname = e.detail.value
		},
		// 更新落款
		setNickName(e) {
			this.selfname = e.detail.value
		},
		// 更新祝福语
		bindChangeText(e) {
			this.ontext = e.detail.value
		}
	}
}
</script>

<style scoped>
/* 编辑页容器 */
.saved {
	background-color: #f6f3ee;
	min-height: calc(100vh - 20px);
	padding: 10px 0px;
}

/* 表单项 */
.item {
	margin-bottom: 10px;
	display: flex;
	padding: 10px;
	border: 1px solid #ccc;
	background-color: #fff;
}

/* 输入值 */
.value {
	margin-left: 10px;
	color: #666;
	flex: 1;
}

/* 祝福语项相对定位 */
.setitem {
	position: relative;
}

/* 祝福语文本框 */
.textarea {
	width: 100%;
	height: 110px;
}

/* 字数提示 */
.word-tips {
	position: absolute;
	bottom: 10px;
	right: 10px;
	color: #999;
	font-size: 14px;
}

/* 重选祝福语入口 */
.select-panel {
	margin: 10px 0px 30px 0px;
	display: flex;
	justify-content: center;
	align-items: center;
	color: #e93d51;
	font-size: 16px;
}

/* 箭头图标 */
.aerimg {
	width: 16px;
	height: 16px;
	margin-left: 3px;
}
</style>
