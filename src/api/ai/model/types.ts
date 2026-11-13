export interface ModelVO extends BaseEntity {
  modelId: number | string;
  providerId: number | string;
  providerName: string;
  modelName: string;
  modelKey: string;
  modelType: string;
  contextWindow: number;
  supportStream: string;
  supportTool: string;
  supportVision: string;
  temperature: number;
  maxTokens: number;
  dimension: number;
  status: string;
  sortOrder: number;
  remark: string;
}

export interface ModelForm {
  modelId?: number | string;
  providerId?: number | string;
  modelName: string;
  modelKey: string;
  modelType: string;
  contextWindow?: number;
  supportStream: string;
  supportTool: string;
  supportVision: string;
  temperature?: number;
  maxTokens?: number;
  dimension?: number;
  status: string;
  sortOrder: number;
  remark: string;
}

export interface ModelQuery extends PageQuery {
  providerId?: number | string;
  modelName?: string;
  modelType?: string;
  status?: string;
}

export interface ModelTestResult {
  modelId: number | string;
  modelKey: string;
  content: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  finishReason?: string;
}
