<script>
import { restoreSession, isLoggedIn } from '@/api/auth.js'

export default {
	async onLaunch() {
		console.log('App Launch')
		// 启动时恢复本地登录态，二次进入免重新授权
		if (isLoggedIn()) {
			try {
				await restoreSession()
			} catch (e) {
				console.warn('[app] 恢复会话失败', e)
			}
		}
	},
	async onShow() {
		// 回前台时：有登录态则尝试续签，失败不踢下线
		if (!isLoggedIn()) return
		try {
			await restoreSession()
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
