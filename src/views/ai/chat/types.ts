import type { AgentToolPayload } from '@/api/ai/agent/types';
import type { RetrievedChunk } from '@/api/ai/types';

export type ChatMode = 'chat' | 'rag' | 'agent';

/**
 * 对话页消息，三种对话方式共用
 * <p>
 * references 只在使用知识库问答时出现，tools 只在智能体对话时出现，
 * 渲染时按各自是否有内容决定，不依赖当前选中的对话方式，切换方式后历史消息仍能正确展示。
 */
export interface ChatUiMessage {
  role: 'user' | 'assistant';
  content: string;
  tools: AgentToolPayload[];
  references: RetrievedChunk[];
}
