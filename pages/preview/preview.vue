<template>
	<!-- 选择祝福语页面 -->
	<view class="appder">
		<view v-if="loading" class="loading-tip">祝福语加载中...</view>
		<template v-else>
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
			<view v-if="!onseList.length" class="loading-tip">暂无祝福语</view>
		</template>
		<!-- 底部确定 -->
		<view class="btnbomm" @tap="btntext">确定</view>
	</view>
</template>

<script>
import { getBlessings } from '@/api/catalog.js'

// 祝福语选择页
export default {
	data() {
		return {
			loading: true, // 加载中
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
		this.loadBlessings()
	},
	methods: {
		/** 从 Supabase 拉取祝福语 */
		async loadBlessings() {
			this.loading = true
			uni.showLoading({ title: '加载中' })
			try {
				const { data, error } = await getBlessings(this.sex, this.seetname)
				if (error) {
					console.error('[blessings]', error)
					uni.showToast({ title: '祝福语加载失败', icon: 'none' })
					this.onseList = []
					return
				}
				this.onseList = data
			} finally {
				this.loading = false
				uni.hideLoading()
			}
		},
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

/* 加载/空态 */
.loading-tip {
	padding: 40px 10px;
	text-align: center;
	color: #999;
	font-size: 14px;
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
