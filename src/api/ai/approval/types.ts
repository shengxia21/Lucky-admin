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
  /** 申请人（创建者）ID；系统记录没有申请人，自动填充为 -1 */
  createBy?: number | string;
  /** 申请人所属部门ID */
  createDept?: number | string;
  /** 申请人昵称，由后端回填；系统记录与已删除用户取不到昵称 */
  userName?: string;
  createTime: string;
}

export interface ToolInvocationQuery extends PageQuery {
  agentId?: number | string;
  /** 申请人ID */
  createBy?: number | string;
  /** 申请人所属部门ID */
  createDept?: number | string;
  toolCode?: string;
  status?: string;
  traceId?: string;
  riskLevel?: string;
  /** 附加查询条件，日期范围以 params.beginTime / params.endTime 传给后端 */
  params?: Record<string, any>;
}
