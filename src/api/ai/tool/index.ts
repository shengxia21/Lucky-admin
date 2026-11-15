import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ToolForm, ToolQuery, ToolVO } from './types';

// 查询工具列表
export function listTool(query: ToolQuery): AxiosPromise<PageResult<ToolVO>> {
  return request({
    url: '/ai/tool/list',
    method: 'get',
    params: query
  });
}

// 查询工具下拉
export function optionTool(): AxiosPromise<ToolVO[]> {
  return request({
    url: '/ai/tool/option',
    method: 'get'
  });
}

// 工具详情
export function getTool(toolId: number | string): AxiosPromise<ToolVO> {
  return request({
    url: '/ai/tool/' + toolId,
    method: 'get'
  });
}

// 新增工具
export function addTool(data: ToolForm) {
  return request({
    url: '/ai/tool',
    method: 'post',
    data
  });
}

// 修改工具
export function updateTool(data: ToolForm) {
  return request({
    url: '/ai/tool',
    method: 'put',
    data
  });
}

// 删除工具
export function delTool(toolId: number | string | (number | string)[]) {
  return request({
    url: '/ai/tool/' + toolId,
    method: 'delete'
  });
}
