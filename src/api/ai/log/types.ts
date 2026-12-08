export interface InvocationLogVO {
  logId: number | string;
  traceId: string;
  userId: number | string;
  /** 用户昵称，由后端返回；系统调用或用户已删除时为空 */
  userName?: string;
  deptId: number | string;
  scene: string;
  providerId: number | string;
  modelId: number | string;
  modelKey: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  /** 成本（元） */
  cost: number;
  latencyMs: number;
  status: string;
  errorMsg: string;
  createTime: string;
}

export interface InvocationLogQuery extends PageQuery {
  userId?: number | string;
  deptId?: number | string;
  scene?: string;
  modelId?: number | string;
  status?: string;
  traceId?: string;
  /** 附加查询条件，日期范围以 params.beginTime / params.endTime 传给后端 */
  params?: Record<string, any>;
}

/** 当前筛选条件下的汇总 */
export interface InvocationStatistics {
  total: number;
  successCount: number;
  failCount: number;
  totalTokens: number;
  /** 当前筛选条件下的成本合计（元） */
  totalCost: number;
  avgLatency: number;
}
