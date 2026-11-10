import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { InvocationLogQuery, InvocationLogVO } from './types';

// 查询调用日志
export function listInvocationLog(query: InvocationLogQuery): AxiosPromise<PageResult<InvocationLogVO>> {
  return request({
    url: '/ai/log/list',
    method: 'get',
    params: query
  });
}
