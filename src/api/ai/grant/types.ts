/**
 * AI 资源授权类型定义
 */

export interface GrantVO {
  grantId: number | string;
  resourceType: string;
  resourceId: number | string;
  subjectType: string;
  subjectId: number | string;
  status: string;
  remark: string;
  createTime: string;
}

export interface GrantQuery extends PageQuery {
  resourceType?: string;
  resourceId?: number | string;
  subjectType?: string;
}

/**
 * 授权保存对象
 * <p>
 * 覆盖式提交：本次未提交的角色/用户会被清空。
 */
export interface GrantSaveForm {
  resourceType: string;
  resourceId: number | string;
  roleIds: (number | string)[];
  userIds: (number | string)[];
}

/**
 * 不需要、也不允许被授权的对象
 * <p>
 * 超级管理员及其角色默认拥有全部资源的使用权限，授权页不再把它们列为可选项。
 */
export interface GrantExcludedSubjects {
  roleIds: (number | string)[];
  userIds: (number | string)[];
}

/**
 * 资源授权列表项：一行一个资源，带上已授权的角色与用户
 */
export interface GrantResourceItem {
  resourceId: number | string;
  resourceName: string;
  roleIds: (number | string)[];
  userIds: (number | string)[];
}

export interface GrantResourceQuery extends PageQuery {
  resourceType: string;
  /** 资源名称模糊匹配 */
  resourceName?: string;
  /** 1 只看已配置授权的资源 */
  restricted?: number;
}
