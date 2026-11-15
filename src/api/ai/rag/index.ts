import { AI_SSE_DONE, AI_SSE_ERROR, AI_SSE_REFERENCES } from '@/api/ai/constants';
import request from '@/utils/request';
import { streamSse } from '@/utils/sse';
import type { AxiosPromise } from '@/utils/api-types';
import type { RagAnswer, RagRequest, RagStreamHandlers } from './types';

// 同步问答
export function ragAsk(data: RagRequest): AxiosPromise<RagAnswer> {
  return request({
    url: '/ai/rag/ask',
    method: 'post',
    data
  });
}

/**
 * 流式问答
 * <p>
 * 事件顺序：references（引用分片）→ message（增量内容）→ done / error。
 *
 * @param data     问答请求
 * @param handlers 事件回调
 * @param signal   中断信号
 */
export async function streamRag(data: RagRequest, handlers: RagStreamHandlers, signal?: AbortSignal): Promise<void> {
  await streamSse(
    {
      url: '/ai/rag/stream',
      body: data,
      signal,
      errorFallback: '问答请求失败，请稍后重试'
    },
    {
      onEvent: (event, payload) => {
        if (event === AI_SSE_REFERENCES) {
          handlers.onReferences(Array.isArray(payload) ? payload : []);
        } else if (event === AI_SSE_DONE) {
          handlers.onDone(payload?.traceId);
        } else if (event === AI_SSE_ERROR) {
          handlers.onError(payload?.message || '生成失败');
        } else {
          handlers.onMessage(payload?.content ?? '');
        }
      },
      onError: message => handlers.onError(message)
    }
  );
}
