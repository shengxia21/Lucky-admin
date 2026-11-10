import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ProviderForm, ProviderQuery, ProviderVO } from './types';

// 查询厂商列表
export function listProvider(query: ProviderQuery): AxiosPromise<PageResult<ProviderVO>> {
  return request({
    url: '/ai/provider/list',
    method: 'get',
    params: query
  });
}

// 查询启用厂商下拉
export function optionProvider(): AxiosPromise<ProviderVO[]> {
  return request({
    url: '/ai/provider/option',
    method: 'get'
  });
}

// 查询厂商详情
export function getProvider(providerId: number | string): AxiosPromise<ProviderVO> {
  return request({
    url: '/ai/provider/' + providerId,
    method: 'get'
  });
}

// 新增厂商
export function addProvider(data: ProviderForm) {
  return request({
    url: '/ai/provider',
    method: 'post',
    data
  });
}

// 修改厂商
export function updateProvider(data: ProviderForm) {
  return request({
    url: '/ai/provider',
    method: 'put',
    data
  });
}

// 删除厂商
export function delProvider(providerId: number | string | (number | string)[]) {
  return request({
    url: '/ai/provider/' + providerId,
    method: 'delete'
  });
}
