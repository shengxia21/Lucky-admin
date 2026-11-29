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
