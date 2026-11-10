import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { RouteForm, RouteQuery, RouteVO } from './types';

// 查询路由列表
export function listRoute(query: RouteQuery): AxiosPromise<PageResult<RouteVO>> {
  return request({
    url: '/ai/route/list',
    method: 'get',
    params: query
  });
}

// 查询启用路由下拉
export function optionRoute(): AxiosPromise<RouteVO[]> {
  return request({
    url: '/ai/route/option',
    method: 'get'
  });
}

// 新增路由
export function addRoute(data: RouteForm) {
  return request({
    url: '/ai/route',
    method: 'post',
    data
  });
}

// 修改路由
export function updateRoute(data: RouteForm) {
  return request({
    url: '/ai/route',
    method: 'put',
    data
  });
}

// 删除路由
export function delRoute(routeId: number | string | (number | string)[]) {
  return request({
    url: '/ai/route/' + routeId,
    method: 'delete'
  });
}
