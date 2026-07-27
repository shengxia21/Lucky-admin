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

/**
 * 滚动事件总线 composable
 * - emitScrollTop()：触发滚动到顶部
 * - emitScrollBottom(isIgnore)：触发滚动到底部
 *   isIgnore=true 时强制滚动（忽略"用户已上滑"判断），用于发送消息、切换对话等场景
 */
export function useChatScrollBus() {
  const topBus = useEventBus(CHAT_SCROLL_TO_TOP)
  const bottomBus = useEventBus(CHAT_SCROLL_TO_BOTTOM)

  return {
    emitScrollTop: () => topBus.emit(),
    emitScrollBottom: (isIgnore = false) => bottomBus.emit({ isIgnore }),
    onScrollTop: (fn) => topBus.on(fn),
    onScrollBottom: (fn) => bottomBus.on(fn),
    offScrollTop: (fn) => topBus.off(fn),
    offScrollBottom: (fn) => bottomBus.off(fn)
  }
}
