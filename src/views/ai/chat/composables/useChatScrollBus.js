import { useEventBus } from '@vueuse/core'

/**
 * Chat 滚动事件总线
 *
 * 用途：解耦 store / Aside / Header 与 Main 内部的滚动 DOM。
 * Main 订阅事件并执行真正的滚动；其余位置仅 emit 事件。
 *
 * key 使用 Symbol，避免与其它事件冲突。
 */
export const CHAT_SCROLL_TO_TOP = Symbol('chat:scroll-to-top')
export const CHAT_SCROLL_TO_BOTTOM = Symbol('chat:scroll-to-bottom')
export const CHAT_SCROLL_TO_BOTTOM_FINALIZE = Symbol('chat:scroll-to-bottom-finalize')

/**
 * 滚动事件总线 composable
 * - emitScrollTop()：触发滚动到顶部
 * - emitScrollBottom(isIgnore)：触发滚动到底部
 *   isIgnore=true 时强制滚动（忽略"用户已上滑"判断），用于发送消息、切换对话等场景
 * - emitScrollBottomFinalize()：流式完成收尾后的稳健滚动到底部，
 *   用于真实数据替换占位消息 + markstream 最终异步渲染导致内容高度多次变化后的收尾补滚
 */
export function useChatScrollBus() {
  const topBus = useEventBus(CHAT_SCROLL_TO_TOP)
  const bottomBus = useEventBus(CHAT_SCROLL_TO_BOTTOM)
  const bottomFinalizeBus = useEventBus(CHAT_SCROLL_TO_BOTTOM_FINALIZE)

  return {
    emitScrollTop: () => topBus.emit(),
    emitScrollBottom: (isIgnore = false) => bottomBus.emit({ isIgnore }),
    emitScrollBottomFinalize: () => bottomFinalizeBus.emit(),
    onScrollTop: (fn) => topBus.on(fn),
    onScrollBottom: (fn) => bottomBus.on(fn),
    onScrollBottomFinalize: (fn) => bottomFinalizeBus.on(fn),
    offScrollTop: (fn) => topBus.off(fn),
    offScrollBottom: (fn) => bottomBus.off(fn),
    offScrollBottomFinalize: (fn) => bottomFinalizeBus.off(fn)
  }
}
