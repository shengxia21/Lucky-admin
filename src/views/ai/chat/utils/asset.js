/**
 * 解析资源 URL：相对路径拼接 base API，空值返回 undefined（由调用方回退默认图）
 * @param {string} [path] 后端返回的资源路径
 * @returns {string|undefined} 完整 URL
 */
export function resolveAssetUrl(path) {
  return path ? import.meta.env.VITE_APP_BASE_API + path : undefined
}
