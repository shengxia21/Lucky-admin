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
  /** 被测对象名称（智能体或知识库名称），由后端返回；对象已删除时为空 */
  targetName?: string;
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
  /** 累计成本（元） */
  totalCost: number;
  /** 配置了期望文档的用例数 */
  docCaseCount: number;
  /** 引用命中期望文档的用例数 */
  docHitCount: number;
  /** 引用命中率（百分比），无样本时为 null */
  docHitRate: number | null;
  status: string;
  errorMsg: string;
  startTime: string;
  endTime: string;
  createTime: string;
}

export interface EvalRunQuery extends PageQuery {
  datasetId?: number | string;
  status?: string;
  /** 附加查询条件，日期范围以 params.beginTime / params.endTime 传给后端 */
  params?: Record<string, any>;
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
  /** 期望关键词快照 */
  expectKeywords: string;
  /** 禁止词快照 */
  forbidKeywords: string;
  /** 期望文档ID快照 */
  expectDocIds: string;
  /** 期望文档名称快照，与ID同序 */
  expectDocNames: string;
  /** 参考答案快照 */
  referenceAnswer: string;
  latencyMs: number;
  totalTokens: number;
  /** 本条成本（元） */
  cost: number;
  errorMsg: string;
}
