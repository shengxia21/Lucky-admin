/**
 * SSE 流式响应解析器（命名事件格式）
 *
 * 职责：将后端推送的 SSE 命名事件解析为统一的 { type, content } 结构。
 *
 * 当后端响应格式变化时只需修改此文件。
 */

/**
 * 解析后端推送的 SSE 事件
 *
 * 事件协议（与后端 ChatServiceFacade 约定）：
 * - event=thinking → 思考内容事件，content 为思考文本片段
 * - event=text     → 正文内容事件，content 为正文文本片段
 * - event=error    → 错误事件，content 为错误消息
 * - event=done     → 流结束事件，data 固定为 [DONE]
 *
 * @param {{ event: string, data: string }} rawEvent fetch-event-source 的 onmessage 回调参数
 * @returns {{ type: 'thinking'|'text'|'error'|'done'|'ignore', content?: string }} 解析结果，type=ignore 表示未知事件需忽略
 */
export function parseStreamEvent(rawEvent) {
  // 兼容异常参数：rawEvent 可能为 undefined 或缺少字段，统一取默认值
  const eventType = rawEvent?.event ?? ''
  const data = rawEvent?.data ?? ''
  switch (eventType) {
    // 思考内容事件
    case 'thinking':
      return { type: 'thinking', content: data }
    // 正文内容事件
    case 'text':
      return { type: 'text', content: data }
    // 错误事件
    case 'error':
      return { type: 'error', content: data || 'AI 服务异常' }
    // 流结束事件
    case 'done':
      return { type: 'done' }
    // 未知/非标准事件：直接忽略，不抛异常，避免流静默中断
    default:
      return { type: 'ignore' }
  }
}
