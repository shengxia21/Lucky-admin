import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { QuotaForm, QuotaQuery, QuotaVO } from './types';

// 查询配额列表
export function listQuota(query: QuotaQuery): AxiosPromise<PageResult<QuotaVO>> {
  return request({
    url: '/ai/quota/list',
    method: 'get',
    params: query
  });
}

// 新增配额
export function addQuota(data: QuotaForm) {
  return request({
    url: '/ai/quota',
    method: 'post',
    data
  });
}

// 修改配额
export function updateQuota(data: QuotaForm) {
  return request({
    url: '/ai/quota',
    method: 'put',
    data
  });
}

// 删除配额
export function delQuota(quotaId: number | string | (number | string)[]) {
  return request({
    url: '/ai/quota/' + quotaId,
    method: 'delete'
  });
}

// 手动重置已用量
export function resetQuota(quotaId: number | string) {
  return request({
    url: `/ai/quota/${quotaId}/reset`,
    method: 'post'
  });
}
