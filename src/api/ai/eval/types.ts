/**
 * AI 评测类型定义
 */

export interface EvalDatasetVO extends BaseEntity {
  datasetId: number | string;
  datasetName: string;
  description: string;
  targetType: string;
  agentId: number | string;
  kbId: number | string;
  scene: string;
  status: string;
  remark: string;
  caseCount: number;
}

export interface EvalDatasetForm {
  datasetId?: number | string;
  datasetName: string;
  description: string;
  targetType: string;
  agentId?: number | string;
  kbId?: number | string;
  scene: string;
  status: string;
  remark: string;
}

export interface EvalDatasetQuery extends PageQuery {
  datasetName?: string;
  targetType?: string;
  status?: string;
}

export interface EvalCaseVO extends BaseEntity {
  caseId: number | string;
  datasetId: number | string;
  question: string;
  referenceAnswer: string;
  expectKeywords: string;
  forbidKeywords: string;
  expectDocIds: string;
  sortOrder: number;
  status: string;
  remark: string;
}

export interface EvalCaseForm {
  caseId?: number | string;
  datasetId?: number | string;
  question: string;
  referenceAnswer: string;
  expectKeywords: string;
  forbidKeywords: string;
  expectDocIds: string;
  sortOrder: number;
  status: string;
  remark: string;
}

export interface EvalCaseQuery extends PageQuery {
  datasetId?: number | string;
  question?: string;
}

export interface EvalRunVO {
  runId: number | string;
  datasetId: number | string;
  datasetName: string;
  targetType: string;
  totalCount: number;
  passCount: number;
  failCount: number;
  passRate: number;
  avgLatencyMs: number;
  totalTokens: number;
  status: string;
  errorMsg: string;
  startTime: string;
  endTime: string;
  createTime: string;
}

export interface EvalRunQuery extends PageQuery {
  datasetId?: number | string;
  status?: string;
}

export interface EvalResultVO {
  resultId: number | string;
  runId: number | string;
  caseId: number | string;
  question: string;
  answer: string;
  referencesInfo: string;
  passed: string;
  score: number;
  hitKeywords: string;
  missKeywords: string;
  forbidHits: string;
  hitDocIds: string;
  latencyMs: number;
  totalTokens: number;
  errorMsg: string;
}
