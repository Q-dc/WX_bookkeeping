<template>
	<!-- 首页：填写称呼、选择关系与性别 -->
	<view class="container">
		<!-- 称呼输入 -->
		<view class="named">
			<input
				:value="inputname"
				@input="changeToName"
				maxlength="10"
				placeholder="怎么称呼TA?(不超过10个字)"
				class="inpued"
			/>
		</view>

		<!-- 关系选择 -->
		<view class="cate">
			<view class="hd">
				<text>TA是你的</text>
			</view>
			<view class="bd">
				<view
					class="inblo vinlo"
					v-for="(item, index) in relation1"
					:key="index"
					@tap="seeted(item.name)"
				>
					<view :class="seetname === item.name ? 'imgblo' : 'imgon'">
						<image :src="item.img" class="im" mode="aspectFill"></image>
					</view>
					<view class="imgname">{{ item.name }}</view>
				</view>
			</view>
		</view>

		<!-- 性别选择 -->
		<view class="sex">
			<view class="hd">
				<text>TA的性别</text>
			</view>
			<view class="bd">
				<view
					class="inblo vinlo"
					v-for="(item, index) in relation2"
					:key="index"
					@tap="sexted(item.name)"
				>
					<view :class="sex === item.name ? 'imgblo' : 'imgon'">
						<image :src="item.img" class="im" mode="aspectFill"></image>
					</view>
					<view class="imgname">{{ item.name }}</view>
				</view>
			</view>
		</view>

		<!-- 生成祝福 -->
		<view class="shened">
			<button style="width:300px" class="submit-btn" @tap="tobut">捎句祝福话</button>
		</view>
	</view>
</template>

<script>
import { relationList, genderList } from '@/utils/blessings.js'

// 首页逻辑
export default {
	data() {
		return {
			relation1: relationList, // 关系列表
			relation2: genderList, // 性别列表
			inputname: '', // 对方称呼
			seetname: '兄妹', // 选中关系
			sex: '男', // 选中性别
			selfname: '' // 自己的名称
		}
	},
	methods: {
		// 选中关系
		seeted(name) {
			this.seetname = name
		},
		// 选中性别
		sexted(name) {
			this.sex = name
		},
		// 输入称呼
		changeToName(e) {
			this.inputname = e.detail.value
		},
		// 跳转选择祝福语
		tobut() {
			if (!this.inputname) {
				return uni.showToast({ title: '请输入称呼', icon: 'none' })
			}
			if (!this.seetname) {
				return uni.showToast({ title: '请选择关系', icon: 'none' })
			}
			if (!this.sex) {
				return uni.showToast({ title: '请选择性别', icon: 'none' })
			}
			uni.navigateTo({
				url: `/pages/preview/preview?inputname=${this.inputname}&seetname=${this.seetname}&sex=${this.sex}&selfname=${this.selfname}`
			})
		}
	}
}
</script>

<style scoped>
/* 称呼区域 */
.named {
	padding-top: 20px;
	display: flex;
	justify-content: center;
}

/* 称呼输入框 */
.inpued {
	border: 1px solid #d6bc71;
	width: 300px;
	height: 36px;
	border-radius: 4px;
	background-color: #fff;
	text-align: left;
	padding-left: 20px;
}

/* 关系区块 */
.cate {
	padding: 30px 0px 20px 0px;
	text-align: center;
}

/* 区块标题 */
.hd {
	color: #6d6d6d;
}

/* 选项间距 */
.vinlo {
	margin: 10px;
}

/* 选中态边框 */
.imgblo {
	background-color: #d6bc71;
	padding: 3px 3px 0px 3px;
	border-radius: 10px;
}

/* 未选中态 */
.imgon {
	padding: 2px 3px;
	border-radius: 20px;
}

/* 选项名称 */
.imgname {
	margin-top: 5px;
	color: #666;
}

/* 底部按钮区 */
.shened {
	margin-top: 40px;
	display: flex;
	justify-content: center;
}
</style>
