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
  /** 输入价格（元/千Token），用于调用成本统计 */
  inputPrice: number;
  /** 输出价格（元/千Token） */
  outputPrice: number;
  status: string;
  sortOrder: number;
  remark: string;
  /** 当前账号是否获得了该模型的使用授权，仅管理列表返回 */
  granted?: boolean;
}

export interface ModelForm {
  modelId?: number | string;
  providerId?: number | string;
  modelName: string;
  modelKey: string;
  modelType: string;
  contextWindow?: number;
  /** 对话模型专用，向量模型提交时置空 */
  supportStream?: string;
  /** 对话模型专用，向量模型提交时置空 */
  supportTool?: string;
  /** 对话模型专用，向量模型提交时置空 */
  supportVision?: string;
  temperature?: number;
  maxTokens?: number;
  dimension?: number;
  /** 输入价格（元/千Token） */
  inputPrice?: number;
  /** 输出价格（元/千Token） */
  outputPrice?: number;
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
  /** 向量模型实际返回的维度，仅 embedding 模型有值 */
  vectorDimension?: number;
  /** 模型配置的维度，用于与实际值比对，仅 embedding 模型有值 */
  expectedDimension?: number;
}
