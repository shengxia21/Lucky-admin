import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { KeyForm, KeyQuery, KeyVO } from './types';

// 查询密钥列表
export function listKey(query: KeyQuery): AxiosPromise<PageResult<KeyVO>> {
  return request({
    url: '/ai/key/list',
    method: 'get',
    params: query
  });
}

// 查询密钥下拉
export function optionKey(providerId?: number | string): AxiosPromise<KeyVO[]> {
  return request({
    url: '/ai/key/option',
    method: 'get',
    params: { providerId }
  });
}

// 新增密钥
export function addKey(data: KeyForm) {
  return request({
    url: '/ai/key',
    method: 'post',
    data
  });
}

// 修改密钥
export function updateKey(data: KeyForm) {
  return request({
    url: '/ai/key',
    method: 'put',
    data
  });
}

// 删除密钥
export function delKey(keyId: number | string | (number | string)[]) {
  return request({
    url: '/ai/key/' + keyId,
    method: 'delete'
  });
}
