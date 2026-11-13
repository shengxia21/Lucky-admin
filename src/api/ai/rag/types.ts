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
