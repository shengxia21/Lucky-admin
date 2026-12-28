/**
 * AI 模块跨接口域共享类型
 */

export interface RetrievedChunk {
  chunkId: number | string;
  kbId: number | string;
  kbName: string;
  docId: number | string;
  docName: string;
  chunkIndex: number;
  content: string;
  score: number;
  vectorScore: number;
  keywordScore: number;
}
