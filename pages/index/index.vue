<template>
	<!-- 首页：填写称呼、选择关系与性别 -->
	<view class="container">
		<!-- 加载中 -->
		<view v-if="loading" class="loading-tip">加载中...</view>

		<template v-else>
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
						:data-name="item.name"
						@tap="seeted"
					>
						<view :class="seetname === item.name ? 'imgblo' : 'imgon'">
							<image :src="item.img" class="im" mode="aspectFill"></image>
						</view>
						<view class="imgname" :class="{ 'imgname-active': seetname === item.name }">{{ item.name }}</view>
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
						:data-name="item.name"
						@tap="sexted"
					>
						<view :class="sex === item.name ? 'imgblo' : 'imgon'">
							<image :src="item.img" class="im" mode="aspectFill"></image>
						</view>
						<view class="imgname" :class="{ 'imgname-active': sex === item.name }">{{ item.name }}</view>
					</view>
				</view>
			</view>

			<!-- 生成祝福 -->
			<view class="shened">
				<button style="width:300px" class="submit-btn" @tap="tobut">捎句祝福话</button>
			</view>
		</template>
	</view>
</template>

<script>
import { getRelations, getGenders } from '@/api/catalog.js'

// 首页逻辑
export default {
	data() {
		return {
			loading: true, // 目录加载中
			relation1: [], // 关系列表
			relation2: [], // 性别列表
			inputname: '', // 对方称呼
			seetname: '', // 选中关系
			sex: '', // 选中性别
			selfname: '' // 自己的名称
		}
	},
	onLoad() {
		this.loadCatalog()
	},
	methods: {
		/** 从 Supabase 加载关系/性别 */
		async loadCatalog() {
			this.loading = true
			uni.showLoading({ title: '加载中' })
			try {
				const [relRes, genRes] = await Promise.all([getRelations(), getGenders()])
				if (relRes.error || genRes.error) {
					console.error('[catalog]', relRes.error || genRes.error)
					uni.showToast({ title: '目录加载失败', icon: 'none' })
					return
				}
				this.relation1 = relRes.data
				this.relation2 = genRes.data
				// 默认选中第一项
				if (this.relation1.length) this.seetname = this.relation1[0].name
				if (this.relation2.length) this.sex = this.relation2[0].name
			} finally {
				this.loading = false
				uni.hideLoading()
			}
		},
		// 选中关系（小程序用 dataset 传参更稳）
		seeted(e) {
			const name = e.currentTarget.dataset.name
			if (!name) return
			this.seetname = name
		},
		// 选中性别
		sexted(e) {
			const name = e.currentTarget.dataset.name
			if (!name) return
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
/* 加载提示 */
.loading-tip {
	padding-top: 80px;
	color: #999;
	font-size: 14px;
}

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

/* 选中态：金色描边背景 */
.imgblo {
	background-color: #d6bc71;
	padding: 4px;
	border-radius: 50%;
	border: 2px solid #c9a84c;
	box-sizing: border-box;
}

/* 未选中态 */
.imgon {
	padding: 4px;
	border-radius: 50%;
	border: 2px solid transparent;
	box-sizing: border-box;
}

/* 选项名称 */
.imgname {
	margin-top: 5px;
	color: #666;
	font-size: 14px;
}

/* 选中文字高亮 */
.imgname-active {
	color: #c9a84c;
	font-weight: 600;
}

/* 底部按钮区 */
.shened {
	margin-top: 40px;
	display: flex;
	justify-content: center;
}
</style>
