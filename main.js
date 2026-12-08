// main.js - uni-app入口文件
import './utils/uni-polyfill.js'
import App from './App'

// #ifndef VUE3
import Vue from 'vue'
Vue.config.productionTip = false

// 开启右上角菜单「转发 / 分享到朋友圈」（未声明则灰显不可用）
Vue.mixin({
	onShareAppMessage() {
		return {
			title: '欢欢记账',
			path: '/pages/index/index'
		}
	},
	onShareTimeline() {
		return {
			title: '欢欢记账',
			query: ''
		}
	}
})

App.mpType = 'app'
const app = new Vue({
	...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
	const app = createSSRApp(App)
	return {
		app
	}
}
// #endif
