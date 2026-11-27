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
