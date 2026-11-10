export interface InvocationLogVO {
  logId: number | string;
  traceId: string;
  userId: number | string;
  deptId: number | string;
  scene: string;
  providerId: number | string;
  modelId: number | string;
  modelKey: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  status: string;
  errorMsg: string;
  createTime: string;
}

export interface InvocationLogQuery extends PageQuery {
  scene?: string;
  modelId?: number | string;
  status?: string;
  traceId?: string;
}
