/**
 * AI 配额类型定义
 */

export interface QuotaVO extends BaseEntity {
  quotaId: number | string;
  subjectType: string;
  subjectId: number | string;
  subjectName?: string;
  period: string;
  tokenLimit: number;
  costLimit: number;
  usedTokens: number;
  usedCost: number;
  resetTime: string;
  status: string;
  remark: string;
}

export interface QuotaForm {
  quotaId?: number | string;
  subjectType: string;
  subjectId?: number;
  period: string;
  tokenLimit: number;
  costLimit: number;
  status: string;
  remark: string;
}

export interface QuotaQuery extends PageQuery {
  subjectType?: string;
  subjectId?: number;
  subjectName?: string;
  period?: string;
  status?: string;
}
