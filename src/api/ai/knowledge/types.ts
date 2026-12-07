export interface KnowledgeBaseVO extends BaseEntity {
  kbId: number | string;
  kbName: string;
  embeddingModelId: number | string;
  embeddingModelName: string;
  dimension: number;
  chunkSize: number;
  chunkOverlap: number;
  topK: number;
  scopeType: string;
  deptIds: string;
  status: string;
  remark: string;
  docCount: number;
  /** 是否配置了资源授权，与可见范围是两道闸门，取交集 */
  grantRestricted?: boolean;
  /** 已授权的角色/用户数量 */
  grantCount?: number;
  /** 当前账号是否获得了使用授权，仅管理列表返回 */
  granted?: boolean;
}

export interface KnowledgeBaseForm {
  kbId?: number | string;
  kbName: string;
  embeddingModelId?: number | string;
  chunkSize: number;
  chunkOverlap: number;
  topK: number;
  scopeType: string;
  deptIds: string;
  status: string;
  remark: string;
}

export interface KnowledgeBaseQuery extends PageQuery {
  kbName?: string;
  scopeType?: string;
  status?: string;
}

export interface DocumentVO extends BaseEntity {
  docId: number | string;
  kbId: number | string;
  docName: string;
  fileType: string;
  fileSize: number;
  parseStatus: string;
  chunkCount: number;
  charCount: number;
  errorMsg: string;
}

export interface DocumentQuery extends PageQuery {
  kbId?: number | string;
  docName?: string;
  parseStatus?: string;
}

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
