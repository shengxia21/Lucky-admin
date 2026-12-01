/**
 * AI 工具调用审批类型定义
 */

export interface ToolInvocationVO {
  invocationId: number | string;
  traceId: string;
  agentId: number | string;
  agentCode: string;
  toolCode: string;
  toolName: string;
  arguments: string;
  result: string;
  riskLevel: string;
  status: string;
  approverId: number | string;
  approveTime: string;
  approveRemark: string;
  errorMsg: string;
  createTime: string;
}

export interface ToolInvocationQuery extends PageQuery {
  agentId?: number | string;
  toolCode?: string;
  status?: string;
  traceId?: string;
  riskLevel?: string;
  beginTime?: string;
  endTime?: string;
}
