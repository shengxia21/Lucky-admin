/**
 * 资源路径解析
 *
 * 职责：统一处理后端返回的相对资源路径（如对话/角色头像），
 * 拼接 base API 得到可访问的完整 URL。
 */

/**
 * 解析资源 URL：相对路径拼接 base API，空值返回 undefined（由调用方回退默认图）
 * @param {string} [path] 后端返回的资源路径
 * @returns {string|undefined} 完整 URL
 */
export function resolveAssetUrl(path) {
  return path ? import.meta.env.VITE_APP_BASE_API + path : undefined
}
