import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { InvocationLogQuery, InvocationLogVO, InvocationStatistics } from './types';

// 查询调用日志
export function listInvocationLog(query: InvocationLogQuery): AxiosPromise<PageResult<InvocationLogVO>> {
  return request({
    url: '/ai/log/list',
    method: 'get',
    params: query
  });
}

// 汇总当前筛选条件下的调用情况
export function logStatistics(query: InvocationLogQuery): AxiosPromise<InvocationStatistics> {
  return request({
    url: '/ai/log/statistics',
    method: 'get',
    params: query
  });
}
