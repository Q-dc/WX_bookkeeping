<script>
import { restoreSession, isLoggedIn } from '@/api/auth.js'
import { supabase } from '@/utils/supabase.js'

export default {
	async onLaunch() {
		console.log('App Launch')
		// 尝试恢复登录态
		if (isLoggedIn()) {
			await restoreSession()
		}
	},
	async onShow() {
		// 小程序回前台时续签 token
		try {
			await supabase.auth.tryRefresh()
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
