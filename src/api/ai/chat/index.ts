import { globalHeaders } from '@/utils/request';
import type { ChatRequest, StreamHandlers } from './types';

/**
 * 流式对话
 * <p>
 * 后端以 SSE 返回，但 EventSource 不支持 POST 与自定义请求头，
 * 因此使用 fetch + ReadableStream 手动解析事件流。
 *
 * @param data     对话请求
 * @param handlers 事件回调
 * @param signal   中断信号
 */
export async function streamChat(data: ChatRequest, handlers: StreamHandlers, signal?: AbortSignal): Promise<void> {
  const baseURL = import.meta.env.VITE_APP_BASE_API || '';
  let response: Response;
  try {
    response = await fetch(`${baseURL}/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 与 axios 保持一致：Sa-Token 会校验 header clientid 与 token 中的客户端ID是否一致
        ...globalHeaders()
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
    let message = '';
    try {
      const text = await response.text();
      if (text) {
        try {
          const payload = JSON.parse(text);
          message = payload?.msg || payload?.message || '';
        } catch {
          message = text;
        }
      }
    } catch {
      // 忽略读取异常
    }
    if (!message) {
      message = response.status === 401 ? '登录状态已过期，请重新登录后重试' : `请求失败（${response.status}）`;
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
        dispatchEvent(block, handlers);
      }
    }
    if (buffer.trim()) {
      dispatchEvent(buffer, handlers);
    }
  } catch (e: any) {
    if (e?.name !== 'AbortError') {
      handlers.onError(e?.message || '读取流式响应失败');
    }
  }
}

function dispatchEvent(block: string, handlers: StreamHandlers) {
  let eventName = 'message';
  const dataLines: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (dataLines.length === 0) {
    return;
  }
  const raw = dataLines.join('\n');
  let payload: any = raw;
  try {
    payload = JSON.parse(raw);
  } catch {
    // 非 JSON 内容直接透传
  }

  if (eventName === 'done') {
    handlers.onDone(payload?.traceId);
  } else if (eventName === 'error') {
    handlers.onError(payload?.message || '模型调用失败');
  } else {
    handlers.onMessage(payload?.content ?? '');
  }
}
