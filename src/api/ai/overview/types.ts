/**
 * AI 运营概览类型定义
 */

export interface OverviewQuery {
  beginTime?: string;
  endTime?: string;
  granularity?: 'hour' | 'day';
  /** 流量口径：prod 生产（默认）/ eval 评测 / all 全部 */
  source?: 'prod' | 'eval' | 'all';
}

export interface OverviewTrendPoint {
  bucket: string;
  calls: number;
  tokens: number;
  cost?: number;
  successCalls?: number;
}

export interface OverviewQuota {
  subjectType: string;
  period: string;
  tokenLimit: number;
  usedTokens: number;
  costLimit: number;
  usedCost: number;
}

export interface OverviewCapability {
  providerCount: number;
  modelCount: number;
  knowledgeBaseCount: number;
  agentCount: number;
}

export interface OverviewSummary {
  source?: string;
  calls: number;
  successRate: number;
  tokens: number;
  cost: number;
  trend: OverviewTrendPoint[];
  pendingApprovals: number;
  failedDocuments: number;
  quota: OverviewQuota | null;
  capability: OverviewCapability;
}

export interface OverviewDistribution {
  key: string;
  label: string;
  count: number;
  tokens?: number;
  cost?: number;
}

export interface OverviewDocumentStatus {
  status: string;
  label: string;
  docCount: number;
  chunkCount: number;
}

export interface OverviewEvalDailyPoint {
  bucket: string;
  passRate: number;
  docHitRate: number | null;
  runCount: number;
}

export interface OverviewRanking {
  userId: number | string;
  userName?: string;
  calls: number;
  tokens: number;
  cost: number;
}

export interface OverviewFailureReason {
  reason: string;
  count: number;
}

export interface OverviewMetric {
  calls: number;
  successRate: number;
  tokens: number;
  cost: number;
  avgLatency: number;
}

export interface OverviewDashboard {
  source?: string;
  metrics: OverviewMetric;
  trend: OverviewTrendPoint[];
  scenes: OverviewDistribution[];
  models: OverviewDistribution[];
  approvalStatus: OverviewDistribution[];
  docParseStatus: OverviewDocumentStatus[];
  quotas: OverviewQuota[];
  evalTrend: OverviewEvalDailyPoint[];
  userRanking: OverviewRanking[];
  failureReasons: OverviewFailureReason[];
  pendingApprovals: number;
  documentCount: number;
  chunkCount: number;
}
