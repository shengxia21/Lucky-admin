import type { PageResult } from '@/api/types';
import type { RetrievedChunk } from '@/api/ai/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  DocumentQuery,
  DocumentVO,
  KnowledgeBaseForm,
  KnowledgeBaseQuery,
  KnowledgeBaseVO
} from './types';

// 查询知识库列表
export function listKb(query: KnowledgeBaseQuery): AxiosPromise<PageResult<KnowledgeBaseVO>> {
  return request({
    url: '/ai/kb/list',
    method: 'get',
    params: query
  });
}

// 查询知识库下拉
export function optionKb(): AxiosPromise<KnowledgeBaseVO[]> {
  return request({
    url: '/ai/kb/option',
    method: 'get'
  });
}

// 查询当前用户可使用的知识库，按资源授权收窄，用于问答等消费场景
export function usableKbs(): AxiosPromise<KnowledgeBaseVO[]> {
  return request({
    url: '/ai/kb/usable',
    method: 'get'
  });
}

// 知识库详情
export function getKb(kbId: number | string): AxiosPromise<KnowledgeBaseVO> {
  return request({
    url: '/ai/kb/' + kbId,
    method: 'get'
  });
}

// 新增知识库
export function addKb(data: KnowledgeBaseForm) {
  return request({
    url: '/ai/kb',
    method: 'post',
    data
  });
}

// 修改知识库
export function updateKb(data: KnowledgeBaseForm) {
  return request({
    url: '/ai/kb',
    method: 'put',
    data
  });
}

// 删除知识库
export function delKb(kbId: number | string | (number | string)[]) {
  return request({
    url: '/ai/kb/' + kbId,
    method: 'delete'
  });
}

// 查询文档列表
export function listDoc(query: DocumentQuery): AxiosPromise<PageResult<DocumentVO>> {
  return request({
    url: '/ai/kb/doc/list',
    method: 'get',
    params: query
  });
}

// 查询知识库下的文档下拉
export function optionDoc(kbId: number | string): AxiosPromise<DocumentVO[]> {
  return request({
    url: '/ai/kb/doc/option',
    method: 'get',
    params: { kbId }
  });
}

// 上传文档
export function uploadDoc(kbId: number | string, file: File) {
  const data = new FormData();
  data.append('file', file);
  return request({
    url: `/ai/kb/${kbId}/doc`,
    method: 'post',
    data,
    headers: { 'Content-Type': 'multipart/form-data' }
  });
}

// 重新解析文档
export function reindexDoc(docId: number | string) {
  return request({
    url: `/ai/kb/doc/${docId}/reindex`,
    method: 'post'
  });
}

// 删除文档
export function delDoc(docId: number | string | (number | string)[]) {
  return request({
    url: '/ai/kb/doc/' + docId,
    method: 'delete'
  });
}

// 检索测试
export function searchKb(kbId: number | string | undefined, query: string, topK?: number): AxiosPromise<RetrievedChunk[]> {
  return request({
    url: '/ai/kb/search',
    method: 'get',
    params: { kbId, query, topK }
  });
}
