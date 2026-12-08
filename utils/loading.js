/**
 * 统一请求 loading：进入页/增删后刷新时使用
 */

/**
 * 在异步任务期间展示 loading
 * @param {() => Promise<any>} task
 * @param {string} [title]
 */
export async function withLoading(task, title = '加载中') {
	uni.showLoading({ title, mask: true })
	try {
		return await task()
	} finally {
		uni.hideLoading()
	}
}
