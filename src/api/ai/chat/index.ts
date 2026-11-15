import { AI_SSE_DONE, AI_SSE_ERROR } from '@/api/ai/constants';
import { streamSse } from '@/utils/sse';
import type { ChatRequest, StreamHandlers } from './types';

/**
 * 流式对话
 * <p>
 * 事件顺序：message（增量内容）→ done / error。
 *
 * @param data     对话请求
 * @param handlers 事件回调
 * @param signal   中断信号
 */
export async function streamChat(data: ChatRequest, handlers: StreamHandlers, signal?: AbortSignal): Promise<void> {
  await streamSse(
    {
      url: '/ai/chat/stream',
      body: data,
      signal,
      errorFallback: '对话请求失败，请稍后重试'
    },
    {
      onEvent: (event, payload) => {
        if (event === AI_SSE_DONE) {
          handlers.onDone(payload?.traceId);
        } else if (event === AI_SSE_ERROR) {
          handlers.onError(payload?.message || '模型调用失败');
        } else {
          handlers.onMessage(payload?.content ?? '');
        }
      },
      onError: message => handlers.onError(message)
    }
  );
}
