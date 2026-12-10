import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { OverviewDashboard, OverviewQuery, OverviewSummary } from './types';

// 首页 AI 运行摘要
export function getOverviewSummary(): AxiosPromise<OverviewSummary> {
  return request({
    url: '/ai/overview/summary',
    method: 'get'
  });
}

// 运营概览图表数据
export function getOverviewDashboard(query: OverviewQuery): AxiosPromise<OverviewDashboard> {
  return request({
    url: '/ai/overview/dashboard',
    method: 'get',
    params: query
  });
}
