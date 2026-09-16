/**
 * 超级管理员用户 ID
 * 拥有系统最高权限，不可被删除、修改或禁用
 */
export const SUPER_ADMIN_USER_ID = '1'

/**
 * 超级管理员角色 ID
 * 拥有系统最高权限，不可被删除或修改
 */
export const SUPER_ADMIN_ROLE_ID = '1'

/**
 * 数据状态枚举
 * 用于表示数据的启用/停用状态
 */
export const DataStatus = {
  OK: '0', // 正常
  DISABLE: '1', // 停用
}

/**
 * 系统是否枚举
 */
export const YesNo = {
  YES: 'Y', // 是
  NO: 'N', // 否
}
