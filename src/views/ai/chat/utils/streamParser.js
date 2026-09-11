/**
 * SSE 流式响应解析器（命名事件格式）
 *
 * 职责：将后端推送的 SSE 命名事件解析为统一的 { type, ... } 结构。
 *
 * 当后端响应格式变化时只需修改此文件。
 */

/**
 * 安全解析 JSON 事件数据：解析失败回退 null（兼容纯文本或异常数据）
 *
 * @param {string} data 事件原始 data
 * @returns {any|null} 解析结果，失败返回 null
 */
function safeJsonParse(data) {
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

/**
 * 解析后端推送的 SSE 事件
 *
 * 事件协议（与后端 SseEventFactory 约定，全部为结构化 JSON 负载）：
 * - event=thinking             → 思考内容，{ delta }，content 为思考文本增量片段
 * - event=text                 → 正文内容，{ delta }，content 为正文文本增量片段
 * - event=error                → 错误，{ message }，content 为错误消息
 * - event=done                 → 流结束，{ reason }
 * - event=update-conversation  → 对话更新（更新对应对话的更新时间并重新计算时间分组），{ id, updateTime }，
 *                                在责任链校验阶段推送（t0，先于内容事件）
 * - event=update-message       → 消息更新（就地补齐前端占位消息的 id / 创建时间等），{ role, id, createTime, ... }，
 *                                role 区分 user/assistant，按落库时机分两次到达（t0 用户、tN 助手）
 *
 * @param {{ event?: string, data: string }} rawEvent eventsource-parser 解析出的 SSE 事件
 * @returns {{ type: 'thinking'|'text'|'error'|'done'|'update-conversation'|'update-message'|'ignore', content?: string, update?: Object }} 解析结果，type=ignore 表示未知事件需忽略
 */
export function parseStreamEvent(rawEvent) {
  // 兼容异常参数：rawEvent 可能为 undefined 或缺少字段，统一取默认值
  const eventType = rawEvent?.event ?? ''
  const data = rawEvent?.data ?? ''
  switch (eventType) {
    // 思考 / 正文内容事件：负载为 { delta }，提取增量文本
    case 'thinking':
    case 'text': {
      const payload = safeJsonParse(data)
      const delta = typeof payload?.delta === 'string' ? payload.delta : ''
      return { type: eventType, content: delta }
    }
    // 错误事件：负载为 { message }
    case 'error': {
      const payload = safeJsonParse(data)
      const message = typeof payload?.message === 'string' ? payload.message : ''
      return { type: 'error', content: message || 'AI 服务异常' }
    }
    // 流结束事件
    case 'done':
      return { type: 'done' }
    // 对话更新事件：负载为 { id, updateTime }，更新对应对话的更新时间并重新计算时间分组
    case 'update-conversation': {
      const payload = safeJsonParse(data)
      return payload ? { type: 'update-conversation', update: payload } : { type: 'ignore' }
    }
    // 消息更新事件：负载为 { role, id, createTime, ... }，按角色就地补齐占位消息
    case 'update-message': {
      const payload = safeJsonParse(data)
      return payload ? { type: 'update-message', update: payload } : { type: 'ignore' }
    }
    // 未知/非标准事件：直接忽略，不抛异常，避免流静默中断
    default:
      return { type: 'ignore' }
  }
}
