/**
 * AI 智能体类型定义
 */

import type { AiToolEventType } from '@/api/ai/constants';

export interface AgentVO extends BaseEntity {
  agentId: number | string;
  agentCode: string;
  agentName: string;
  description: string;
  systemPrompt: string;
  modelId: number | string;
  scene: string;
  kbIds: string;
  toolIds: string;
  mcpServerIds: string;
  maxSteps: number;
  status: string;
  remark: string;
  /** 当前账号是否获得了使用授权，仅管理列表返回 */
  granted?: boolean;
}

export interface AgentForm {
  agentId?: number | string;
  agentCode: string;
  agentName: string;
  description: string;
  systemPrompt: string;
  modelId?: number | string;
  scene: string;
  kbIds: string;
  toolIds: string;
  mcpServerIds: string;
  maxSteps: number;
  status: string;
  remark: string;
}

export interface AgentQuery extends PageQuery {
  agentName?: string;
  agentCode?: string;
  scene?: string;
  status?: string;
}

/** 智能体对话入参，agentId 与 agentCode 二选一 */
export interface AgentChatPayload {
  agentId?: number | string;
  agentCode?: string;
  message: string;
}

/** 智能体 SSE start 事件载荷 */
export interface AgentStartPayload {
  traceId?: string;
}

/** 智能体 SSE tool 事件载荷，一次工具调用对应一条 */
export interface AgentToolPayload {
  type: AiToolEventType;
  toolCode: string;
  toolName?: string;
  arguments?: string;
  result?: string;
  riskLevel?: string;
  invocationId?: number | string;
  latencyMs?: number;
}

/** 智能体 SSE done 事件载荷 */
export interface AgentDonePayload {
  traceId?: string;
  elapsedMs?: number;
}

/** 流式对话事件回调 */
export interface AgentStreamHandlers {
  onStart: (payload: AgentStartPayload) => void;
  onTool: (payload: AgentToolPayload) => void;
  onMessage: (content: string) => void;
  onDone: (payload: AgentDonePayload) => void;
  onError: (message: string) => void;
}
