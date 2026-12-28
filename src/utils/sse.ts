import { globalHeaders } from '@/utils/request';

/**
 * SSE 事件回调
 * <p>
 * payload 已尽力按 JSON 解析，解析失败时回落为原始字符串。
 */
export interface SseHandlers {
  onEvent: (event: string, payload: unknown) => void;
  onError: (message: string) => void;
}

/**
 * SSE 请求参数
 */
export interface SseRequest {
  /** 相对 VITE_APP_BASE_API 的接口路径，如 /ai/chat/stream */
  url: string;
  /** 请求体，按 JSON 提交 */
  body: unknown;
  /** 中断信号 */
  signal?: AbortSignal;
  /** 解析不到错误信息时的兜底文案 */
  errorFallback?: string;
}

/**
 * 把事件载荷收窄为普通对象，非对象时返回空对象
 * <p>
 * 后端事件载荷都是 JSON 对象，数组与原始文本在该工具下统一视为空对象，
 * 调用方按字段判空即可，不再依赖 any。
 */
export function asRecord(payload: unknown): Record<string, unknown> {
  return payload && typeof payload === 'object' && !Array.isArray(payload)
    ? (payload as Record<string, unknown>)
    : {};
}

/**
 * 发起 SSE 请求并逐个事件回调
 * <p>
 * EventSource 不支持 POST 与自定义请求头，因此统一用 fetch + ReadableStream 手动解析。
 * 两个约定：
 * <ul>
 *   <li>请求头必须带 clientid，Sa-Token 会比对它与 token 内的客户端ID；</li>
 *   <li>认证失败等场景后端会以 HTTP 200 + JSON 返回，首个数据块要单独识别，
 *       否则调用方会一直停在「生成中」。</li>
 * </ul>
 *
 * @param request  请求参数
 * @param handlers 事件与错误回调
 */
export async function streamSse(request: SseRequest, handlers: SseHandlers): Promise<void> {
  const baseURL = import.meta.env.VITE_APP_BASE_API || '';
  let response: Response;
  try {
    response = await fetch(`${baseURL}${request.url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'Cache-Control': 'no-cache',
        // 与 axios 保持一致：Sa-Token 会校验 header clientid 与 token 中的客户端ID是否一致
        ...globalHeaders()
      },
      body: JSON.stringify(request.body),
      signal: request.signal
    });
  } catch (e: unknown) {
    if (isAbortError(e)) {
      return;
    }
    handlers.onError('网络请求失败，请检查服务是否可用');
    return;
  }

  if (!response.ok || !response.body) {
    handlers.onError(await resolveErrorMessage(response, `请求失败（${response.status}）`));
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const fallback = request.errorFallback || '请求失败，请稍后重试';
  let buffer = '';
  let firstChunk = true;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      if (firstChunk && buffer.trim()) {
        firstChunk = false;
        // 认证失败等场景后端会以 HTTP 200 返回 JSON，若不识别会一直停在「生成中」
        if (buffer.trimStart().startsWith('{')) {
          handlers.onError(await readJsonError(reader, buffer, decoder, fallback));
          return;
        }
      }

      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        dispatch(block, handlers);
      }
    }
    if (buffer.trim()) {
      dispatch(buffer, handlers);
    }
  } catch (e: unknown) {
    if (!isAbortError(e)) {
      handlers.onError(e instanceof Error && e.message ? e.message : '读取流式响应失败');
    }
  } finally {
    // 提前 return（如 HTTP 200 + JSON 错误响应）时同样要释放读取锁，避免连接资源悬挂
    try {
      reader.releaseLock();
    } catch {
      // 读取器已失效时忽略
    }
  }
}

/**
 * 解析单个 SSE 数据块
 * <p>
 * 只取 event 与 data 两类字段，多行 data 按规范用换行拼接。
 */
function dispatch(block: string, handlers: SseHandlers) {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (!dataLines.length) {
    return;
  }
  const raw = dataLines.join('\n');
  let payload: unknown = raw;
  try {
    payload = JSON.parse(raw);
  } catch {
    // 非 JSON 内容直接透传
  }
  handlers.onEvent(event, payload);
}

/**
 * 把异常响应体整体读完并按 JSON 解析提示信息
 * <p>
 * 用于识别「HTTP 200 + JSON」的错误响应，例如认证失败。
 */
async function readJsonError(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  first: string,
  decoder: TextDecoder,
  fallback: string
): Promise<string> {
  let text = first;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    // 忽略读取异常
  }
  return parseJsonMessage(text) || fallback;
}

/**
 * 读取错误响应中的提示信息
 * <p>
 * SSE 接口出错时后端可能返回 JSON（认证失败时甚至是 HTTP 200），统一解析后兜底。
 */
async function resolveErrorMessage(response: Response, fallback: string): Promise<string> {
  let text = '';
  try {
    text = await response.text();
  } catch {
    // 忽略读取异常
  }
  if (text) {
    // 能解析为 JSON 时只认 msg / message；纯文本响应原样作为提示
    const parsed = parseJsonMessage(text);
    const message = parsed === null ? text : parsed;
    if (message) {
      return message;
    }
  }
  return response.status === 401 ? '登录状态已过期，请重新登录后重试' : fallback;
}

/**
 * 解析 JSON 错误体中的提示信息
 *
 * @param text 响应文本
 * @returns 提示信息；非 JSON 文本返回 null，JSON 但没有 msg / message 时返回空字符串
 */
function parseJsonMessage(text: string): string | null {
  try {
    const payload = JSON.parse(text);
    return payload?.msg || payload?.message || '';
  } catch {
    return null;
  }
}

/**
 * 是否为主动中断导致的异常
 */
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}
