import { useEventBus } from '@vueuse/core'

/**
 * Chat 对话更新事件总线
 *
 * 用途：解耦流式事件处理（useChatStream）与侧边栏对话列表（Aside）。
 * useChatStream 收到 update-conversation 事件后 emit；Aside 订阅并更新对应对话的更新时间、重新计算时间分组。
 *
 * key 使用 Symbol，避免与其它事件冲突。
 */
export const CHAT_CONVERSATION_UPDATED = Symbol('chat:conversation-updated')

/**
 * 对话更新事件总线 composable
 * - emitConversationUpdate({ id, updateTime })：通知对话更新时间变化
 * - onConversationUpdate(fn)：订阅对话更新（fn 收到 { id, updateTime }）
 * - offConversationUpdate(fn)：取消订阅
 */
export function useConversationUpdateBus() {
  const bus = useEventBus(CHAT_CONVERSATION_UPDATED)

  return {
    emitConversationUpdate: (update) => bus.emit(update),
    onConversationUpdate: (fn) => bus.on(fn),
    offConversationUpdate: (fn) => bus.off(fn)
  }
}
