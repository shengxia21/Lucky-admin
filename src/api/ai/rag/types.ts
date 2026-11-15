import type { RetrievedChunk } from '@/api/ai/knowledge/types';

export interface RagRequest {
  question: string;
  kbId?: number | string;
  topK?: number;
  scene?: string;
}

export interface RagAnswer {
  answer: string;
  references: RetrievedChunk[];
}

export interface RagStreamHandlers {
  onReferences: (chunks: RetrievedChunk[]) => void;
  onMessage: (content: string) => void;
  onDone: (traceId?: string) => void;
  onError: (message: string) => void;
}

/** RAG 问答页消息，附带检索命中的引用片段 */
export interface RagUiMessage {
  role: 'user' | 'assistant';
  content: string;
  references?: RetrievedChunk[];
}
