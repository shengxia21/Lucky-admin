/**
 * AI MCP 服务类型定义
 */

export interface McpServerVO extends BaseEntity {
  serverId: number | string;
  serverCode: string;
  serverName: string;
  transport: string;
  endpoint: string;
  headers: string;
  status: string;
  remark: string;
}

export interface McpServerForm {
  serverId?: number | string;
  serverCode: string;
  serverName: string;
  transport: string;
  endpoint: string;
  headers: string;
  status: string;
  remark: string;
}

export interface McpServerQuery extends PageQuery {
  serverName?: string;
  serverCode?: string;
  transport?: string;
  status?: string;
}

/** MCP 服务工具预览 */
export interface McpToolPreview {
  name: string;
  description: string;
}
