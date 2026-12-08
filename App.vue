<script>
import { ensureAuthReady, isLoggedIn } from '@/api/auth.js'

export default {
	async onLaunch() {
		console.log('App Launch')
		// 启动立刻挂 token；临近过期后台续签，不挡页面
		if (isLoggedIn()) {
			try {
				await ensureAuthReady()
			} catch (e) {
				console.warn('[app] 恢复会话失败', e)
			}
		}
	},
	async onShow() {
		if (!isLoggedIn()) return
		try {
			await ensureAuthReady()
		} catch (e) {}
	}
}
</script>

<style>
page {
	background-color: #fafaf9;
	min-height: 100%;
	font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
}

button::after {
	border: none;
}
</style>
