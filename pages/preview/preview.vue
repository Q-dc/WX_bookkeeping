<template>
	<!-- 选择祝福语页面 -->
	<view class="appder">
		<view
			class="listed"
			v-for="(item, index) in onseList"
			:key="index"
			@tap="onset(item.text)"
		>
			<!-- 单选圆点 -->
			<view class="liston">
				<view class="listwo">
					<view class="listrer" v-if="item.text === ontext"></view>
				</view>
			</view>
			<view>{{ item.text }}</view>
		</view>
		<!-- 底部确定 -->
		<view class="btnbomm" @tap="btntext">确定</view>
	</view>
</template>

<script>
import { getBlessingList } from '@/utils/blessings.js'

// 祝福语选择页
export default {
	data() {
		return {
			inputname: '', // 对方称呼
			seetname: '', // 关系
			sex: '', // 性别
			onseList: [], // 祝福语列表
			ontext: '', // 选中的祝福语
			selfname: '' // 自己的名称
		}
	},
	onLoad(options) {
		this.inputname = options.inputname || ''
		this.seetname = options.seetname || ''
		this.sex = options.sex || ''
		this.selfname = options.selfname || ''
	},
	onReady() {
		// 按性别+关系加载祝福语
		this.onseList = getBlessingList(this.sex, this.seetname)
	},
	methods: {
		// 选中某条祝福语
		onset(text) {
			this.ontext = text
		},
		// 确定并跳转编辑页
		btntext() {
			if (!this.ontext) {
				return uni.showToast({ title: '请选择祝福语', icon: 'none' })
			}
			uni.navigateTo({
				url: `/pages/blessed/blessed?inputname=${this.inputname}&seetname=${this.seetname}&sex=${this.sex}&ontext=${encodeURIComponent(this.ontext)}&selfname=${this.selfname}`
			})
		}
	}
}
</script>

<style scoped>
/* 列表容器 */
.appder {
	padding: 10px 0px;
	padding-bottom: 60px;
}

/* 单条祝福语 */
.listed {
	display: flex;
	margin: 10px;
	font-size: 14px;
	padding-bottom: 10px;
	border-bottom: 1px solid #ccc;
	color: #666;
}

/* 外圈 */
.liston {
	flex-shrink: 0;
	align-self: center;
	margin: 0px 10px;
	width: 20px;
	height: 20px;
	background-color: #e93d51;
	border-radius: 50%;
}

/* 白圈 */
.listwo {
	width: 16px;
	height: 16px;
	border-radius: 50%;
	background-color: #fff;
	position: relative;
	top: 2px;
	left: 2px;
}

/* 选中红点 */
.listrer {
	width: 10px;
	height: 10px;
	border-radius: 50%;
	background-color: #e93d51;
	position: relative;
	top: 3px;
	left: 3px;
}
</style>
