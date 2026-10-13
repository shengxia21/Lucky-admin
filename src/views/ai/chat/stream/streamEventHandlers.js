import { ElMessage } from 'element-plus'
import { applyMessageUpdate } from '../utils/messageFactory'
import { SseEventType } from '@/enums/ai'

/**
 * SSE 事件处理器注册表
 *
 * 新增事件类型只需在 streamParser 中解析、并在此注册处理函数，会话循环不感知事件类型。
 *
 * 处理函数签名：(ctx, parsed) => void | false
 * - ctx.state：当前对话状态（含 messageList）
 * - ctx.store：chat store
 * - ctx.getLastAssistantMessage()：获取末尾 assistant 消息（可能为 null）
 * - 返回 false 表示终止事件（done），会话循环主动结束消费
 */
export const streamEventHandlers = {
  // 思考内容事件：追加到推理内容，首个 token 到达即关闭加载动画
  [SseEventType.THINKING](ctx, parsed) {
    const lastMessage = ctx.getLastAssistantMessage()
    if (!lastMessage) return
    lastMessage.reasoningContent += parsed.content
    lastMessage.loading = false
  },

  // 正文内容事件：追加到正文，正文首字到达即思考完成、关闭加载动画
  [SseEventType.TEXT](ctx, parsed) {
    const lastMessage = ctx.getLastAssistantMessage()
    if (!lastMessage) return
    lastMessage.thinking = false
    lastMessage.content += parsed.content
    lastMessage.loading = false
  },

  // 对话更新事件：就地更新对应对话的更新时间，由 conversationGroups 派生自动重新分组
  [SseEventType.UPDATE_CONVERSATION](ctx, parsed) {
    ctx.store.applyConversationUpdate(parsed.update)
  },

  // 消息更新事件：就地补齐占位消息的真实 ID 与创建时间（不改动已渲染内容）
  // 按 role 区分 user/assistant，用户消息在流开始即到达，助手消息在流末尾到达，此处统一处理
  // 注意：该事件不是内容 token，不可关闭加载动画，否则 t0 用户消息落库即吞掉动画
  [SseEventType.UPDATE_MESSAGE](ctx, parsed) {
    applyMessageUpdate(ctx.state.messageList, parsed.update)
  },

  // 错误事件：弹出错误提示，继续消费后续事件（后端保证 error 后仍推送 update-message / done）
  [SseEventType.ERROR](ctx, parsed) {
    ElMessage.error(parsed.content)
  },

  // 流结束事件：done 为终止事件，返回 false 通知会话循环主动结束消费，无需等待服务端关闭连接
  [SseEventType.DONE]() {
    return false
  },
}
