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
  status?: string;
}

/** 智能体对话入参，agentId 与 agentCode 二选一 */
export interface AgentChatPayload {
  agentId?: number | string;
  agentCode?: string;
  message: string;
}

/** 流式对话事件回调 */
export interface AgentStreamHandlers {
  onStart: (payload: any) => void;
  onTool: (payload: any) => void;
  onMessage: (content: string) => void;
  onDone: (payload: any) => void;
  onError: (message: string) => void;
}

/** 智能体工具调用步骤，由 SSE 的 tool 事件累积而来 */
export interface AgentToolStep {
  type: AiToolEventType;
  toolCode: string;
  toolName?: string;
  arguments?: string;
  result?: string;
  riskLevel?: string;
  invocationId?: number | string;
  latencyMs?: number;
}

/** 智能体对话页消息，一次提问可能触发多个工具步骤 */
export interface AgentUiMessage {
  role: 'user' | 'assistant';
  content: string;
  tools: AgentToolStep[];
}
