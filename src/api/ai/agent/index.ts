import type { PageResult } from '@/api/types';
import {
  AI_SSE_DONE,
  AI_SSE_ERROR,
  AI_SSE_START,
  AI_SSE_TOOL
} from '@/constants/ai';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import { asRecord, streamSse } from '@/utils/sse';
import type {
  AgentChatPayload,
  AgentDonePayload,
  AgentForm,
  AgentQuery,
  AgentStartPayload,
  AgentStreamHandlers,
  AgentToolPayload,
  AgentVO
} from './types';

// 查询智能体列表
export function listAgent(query: AgentQuery): AxiosPromise<PageResult<AgentVO>> {
  return request({
    url: '/ai/agent/list',
    method: 'get',
    params: query
  });
}

// 查询智能体下拉
export function optionAgent(): AxiosPromise<AgentVO[]> {
  return request({
    url: '/ai/agent/option',
    method: 'get'
  });
}

// 查询当前用户可使用的智能体，按资源授权收窄，用于对话、评测等消费场景
export function usableAgents(): AxiosPromise<AgentVO[]> {
  return request({
    url: '/ai/agent/usable',
    method: 'get'
  });
}

// 智能体详情
export function getAgent(agentId: number | string): AxiosPromise<AgentVO> {
  return request({
    url: '/ai/agent/' + agentId,
    method: 'get'
  });
}

// 新增智能体
export function addAgent(data: AgentForm) {
  return request({
    url: '/ai/agent',
    method: 'post',
    data
  });
}

// 修改智能体
export function updateAgent(data: AgentForm) {
  return request({
    url: '/ai/agent',
    method: 'put',
    data
  });
}

// 删除智能体
export function delAgent(agentId: number | string | (number | string)[]) {
  return request({
    url: '/ai/agent/' + agentId,
    method: 'delete'
  });
}

/**
 * 流式执行智能体
 * <p>
 * 事件顺序：start → tool（可能多次）→ message → done / error。
 *
 * @param data     对话请求
 * @param handlers 事件回调
 * @param signal   中断信号
 */
export async function streamAgentChat(
  data: AgentChatPayload,
  handlers: AgentStreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  await streamSse(
    {
      url: '/ai/agent/chat',
      body: data,
      signal,
      errorFallback: '智能体执行失败，请稍后重试'
    },
    {
      onEvent: (event, payload) => {
        const data = asRecord(payload);
        if (event === AI_SSE_START) {
          handlers.onStart((payload ?? {}) as AgentStartPayload);
        } else if (event === AI_SSE_TOOL) {
          handlers.onTool(payload as AgentToolPayload);
        } else if (event === AI_SSE_DONE) {
          handlers.onDone((payload ?? {}) as AgentDonePayload);
        } else if (event === AI_SSE_ERROR) {
          handlers.onError(typeof data.message === 'string' && data.message ? data.message : '执行失败');
        } else {
          handlers.onMessage(typeof data.content === 'string' ? data.content : '');
        }
      },
      onError: message => handlers.onError(message)
    }
  );
}
