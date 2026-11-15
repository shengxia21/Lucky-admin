export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  scene: string;
  modelId?: number | string;
  messages: ChatMessage[];
}

export interface StreamHandlers {
  onMessage: (content: string) => void;
  onDone: (traceId?: string) => void;
  onError: (message: string) => void;
}

/**
 * 对话页消息
 * <p>
 * 与 ChatMessage 同构，只把 role 收窄到 user / assistant：
 * 页面气泡不承载系统提示词，system 只在提交前由 buildMessages 补进去。
 */
export type ChatUiMessage = Omit<ChatMessage, 'role'> & { role: 'user' | 'assistant' };
