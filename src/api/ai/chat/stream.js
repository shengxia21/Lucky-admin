import { EventSourceParserStream } from 'eventsource-parser/stream'
import { getToken } from '@/utils/auth'

/**
 * 发送流式消息，返回 SSE 事件的异步迭代器
 *
 * 说明：SSE 流式读取必须使用原生 fetch（项目统一 request 封装基于 axios，不支持流式响应），
 * baseURL 与 token 来源与 request 封装保持一致。
 *
 * @param {Object} params 请求参数，字段与后端 /ai/chat/stream 接口一一对应
 * @param {AbortSignal} signal 中止信号
 * @yields {{ event?: string, data: string }} 解析后的 SSE 事件
 */
export async function* streamChatEvents(params, signal) {
  const response = await fetch(import.meta.env.VITE_APP_BASE_API + '/ai/chat/stream', {
    method: 'post',
    headers: {
      Authorization: 'Bearer ' + getToken(),
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(params),
    signal,
  })

  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || !contentType.startsWith('text/event-stream')) {
    throw new Error(`对话请求失败，请尝试刷新页面后重试（错误码: ${response.status}）`)
  }

  const reader = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream())
    .getReader()

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      yield value
    }
  } finally {
    // 提前退出时主动断开底层连接，避免服务端继续推送造成连接悬挂
    await reader.cancel().catch(() => {})
  }
}
