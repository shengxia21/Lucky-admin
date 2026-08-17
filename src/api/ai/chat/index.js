import { EventSourceParserStream } from 'eventsource-parser/stream'
import { getToken } from '@/utils/auth'

/**
 * 发送流式消息，返回 SSE 事件的异步迭代器
 *
 * 使用原生 fetch 建立 POST 连接（可携带自定义请求头与请求体，弥补原生 EventSource
 * 仅支持 GET 且无法设置 Authorization 头的不足），响应体经
 * TextDecoderStream + EventSourceParserStream 完成 SSE 文本协议解析
 * （分块缓冲、CRLF、多行 data 拼接、多字节字符跨块切断），逐个产出后端事件。
 * fetch 不受页面可见性影响，后台标签页连接保持活跃（等价于原 openWhenHidden: true）。
 *
 * 错误语义：
 * - HTTP 非 2xx 或响应非 text/event-stream → 迭代器抛出异常
 * - signal 中止（用户停止生成）→ 迭代器抛出 AbortError，调用方以 signal.aborted 区分
 * - 流自然结束 → 迭代器正常结束，不抛异常
 * - 消费方提前退出（break/return/抛错）→ 迭代器 finally 主动断开底层连接
 *
 * @param {Object} params 请求参数，字段与后端 /ai/chat/stream 接口一一对应
 * @param {AbortSignal} signal 中止信号
 * @yields {{ event?: string, data: string }} 解析后的 SSE 事件
 */
export async function* streamChatEvents(params, signal) {
  const response = await fetch(import.meta.env.VITE_APP_BASE_API + '/ai/chat/stream', {
    method: 'post',
    headers: {
      'Authorization': 'Bearer ' + getToken(),
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream'
    },
    body: JSON.stringify(params),
    signal
  })

  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || !contentType.startsWith('text/event-stream')) {
    throw new Error(`对话请求失败（${response.status}）`)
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
