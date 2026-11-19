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
