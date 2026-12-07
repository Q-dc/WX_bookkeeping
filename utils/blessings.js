/**
 * 本地兜底已废弃：关系 / 性别 / 祝福语请走 api/catalog.js（Supabase）
 * 保留此文件仅作兼容说明，避免旧引用报错。
 */

/** @deprecated 请使用 getRelations() */
export const relationList = []

/** @deprecated 请使用 getGenders() */
export const genderList = []

/**
 * @deprecated 请使用 getBlessings(sex, relationName)
 * @param {string} sex
 * @param {string} seetname
 */
export function getBlessingList(sex, seetname) {
	console.warn('[blessings] getBlessingList 已废弃，请改用 api/catalog.js#getBlessings')
	return []
}
