import { getToken } from '@/utils/auth';
import request from '@/utils/request';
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
 */
export async function streamRag(data: RagRequest, handlers: RagStreamHandlers, signal?: AbortSignal): Promise<void> {
  const baseURL = import.meta.env.VITE_APP_BASE_API || '';
  let response: Response;
  try {
    response = await fetch(`${baseURL}/ai/rag/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + getToken()
      },
      body: JSON.stringify(data),
      signal
    });
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      return;
    }
    handlers.onError('网络请求失败，请检查服务是否可用');
    return;
  }

  if (!response.ok || !response.body) {
    let message = `请求失败（${response.status}）`;
    try {
      const text = await response.text();
      if (text) {
        message = text;
      }
    } catch {
      // 忽略
    }
    handlers.onError(message);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        dispatch(block, handlers);
      }
    }
    if (buffer.trim()) {
      dispatch(buffer, handlers);
    }
  } catch (e: any) {
    if (e?.name !== 'AbortError') {
      handlers.onError(e?.message || '读取流式响应失败');
    }
  }
}

function dispatch(block: string, handlers: RagStreamHandlers) {
  let eventName = 'message';
  const dataLines: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (!dataLines.length) {
    return;
  }
  const raw = dataLines.join('\n');
  let payload: any = raw;
  try {
    payload = JSON.parse(raw);
  } catch {
    // 非 JSON 直接透传
  }

  if (eventName === 'references') {
    handlers.onReferences(Array.isArray(payload) ? payload : []);
  } else if (eventName === 'done') {
    handlers.onDone(payload?.traceId);
  } else if (eventName === 'error') {
    handlers.onError(payload?.message || '生成失败');
  } else {
    handlers.onMessage(payload?.content ?? '');
  }
}
