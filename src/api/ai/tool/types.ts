/**
 * AI 工具类型定义
 */

export interface ToolVO extends BaseEntity {
  toolId: number | string;
  toolCode: string;
  toolName: string;
  toolType: string;
  description: string;
  paramsSchema: string;
  config: string;
  permission: string;
  riskLevel: string;
  status: string;
  remark: string;
}

export interface ToolForm {
  toolId?: number | string;
  toolCode: string;
  toolName: string;
  toolType: string;
  description: string;
  paramsSchema: string;
  config: string;
  permission: string;
  riskLevel: string;
  status: string;
  remark: string;
}

export interface ToolQuery extends PageQuery {
  toolName?: string;
  toolCode?: string;
  toolType?: string;
  riskLevel?: string;
  status?: string;
}

/** 工具参数定义，与后端 ToolParameter 对应 */
export interface ToolParamItem {
  name: string;
  type: string;
  description: string;
  required: boolean;
}
