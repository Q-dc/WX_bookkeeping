/**
 * 新年祝福目录接口（关系 / 性别 / 祝福语）
 * 数据来源：Supabase tables
 */
import { supabase } from '@/utils/supabase.js'

/**
 * 获取关系选项列表
 * @returns {Promise<{data: Array<{id:number,name:string,img:string}>, error: any}>}
 */
export async function getRelations() {
	const { data, error } = await supabase
		.from('relations')
		.select('id, name, img, sort_order')
		.order('sort_order', { ascending: true })
	return { data: data || [], error }
}

/**
 * 获取性别选项列表
 * @returns {Promise<{data: Array<{id:number,name:string,img:string}>, error: any}>}
 */
export async function getGenders() {
	const { data, error } = await supabase
		.from('genders')
		.select('id, name, img, sort_order')
		.order('sort_order', { ascending: true })
	return { data: data || [], error }
}

/**
 * 按性别+关系获取祝福语（含通用祝福）
 * @param {string} sex - 性别：男/女
 * @param {string} relationName - 关系称谓
 * @returns {Promise<{data: Array<{text:string}>, error: any}>}
 */
export async function getBlessings(sex, relationName) {
	// 通用祝福
	const commonRes = await supabase
		.from('blessings')
		.select('id, content, sort_order')
		.is('gender_name', null)
		.is('relation_name', null)
		.order('sort_order', { ascending: true })

	if (commonRes.error) {
		return { data: [], error: commonRes.error }
	}

	// 专属祝福
	const specificRes = await supabase
		.from('blessings')
		.select('id, content, sort_order')
		.eq('gender_name', sex)
		.eq('relation_name', relationName)
		.order('sort_order', { ascending: true })

	if (specificRes.error) {
		return { data: [], error: specificRes.error }
	}

	const list = [...(commonRes.data || []), ...(specificRes.data || [])].map((item) => ({
		text: item.content
	}))
	return { data: list, error: null }
}

/**
 * 根据关系名取兜底头像图
 * @param {string} relationName - 关系称谓
 * @returns {Promise<string>} 图片路径
 */
export async function getRelationImg(relationName) {
	const { data, error } = await supabase
		.from('relations')
		.select('img')
		.eq('name', relationName)
		.maybeSingle()
	if (error || !data) return '/static/image/1.png'
	return data.img
}
