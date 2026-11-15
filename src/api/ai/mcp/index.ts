import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { McpServerForm, McpServerQuery, McpServerVO, McpToolPreview } from './types';

// 查询 MCP 服务列表
export function listMcp(query: McpServerQuery): AxiosPromise<PageResult<McpServerVO>> {
  return request({
    url: '/ai/mcp/list',
    method: 'get',
    params: query
  });
}

// 查询 MCP 服务下拉
export function optionMcp(): AxiosPromise<McpServerVO[]> {
  return request({
    url: '/ai/mcp/option',
    method: 'get'
  });
}

// 新增 MCP 服务
export function addMcp(data: McpServerForm) {
  return request({
    url: '/ai/mcp',
    method: 'post',
    data
  });
}

// 修改 MCP 服务
export function updateMcp(data: McpServerForm) {
  return request({
    url: '/ai/mcp',
    method: 'put',
    data
  });
}

// 删除 MCP 服务
export function delMcp(serverId: number | string | (number | string)[]) {
  return request({
    url: '/ai/mcp/' + serverId,
    method: 'delete'
  });
}

// 预览 MCP 服务提供的工具
export function listMcpTools(serverId: number | string): AxiosPromise<McpToolPreview[]> {
  return request({
    url: `/ai/mcp/${serverId}/tools`,
    method: 'get'
  });
}
