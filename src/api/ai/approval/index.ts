import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ToolInvocationQuery, ToolInvocationVO } from './types';

// 查询工具调用审批列表
export function listApproval(query: ToolInvocationQuery): AxiosPromise<PageResult<ToolInvocationVO>> {
  return request({
    url: '/ai/approval/list',
    method: 'get',
    params: query
  });
}

// 审批通过并执行
export function approveInvocation(invocationId: number | string, remark?: string) {
  return request({
    url: `/ai/approval/${invocationId}/approve`,
    method: 'post',
    params: { remark }
  });
}

// 审批拒绝
export function rejectInvocation(invocationId: number | string, remark?: string) {
  return request({
    url: `/ai/approval/${invocationId}/reject`,
    method: 'post',
    params: { remark }
  });
}
