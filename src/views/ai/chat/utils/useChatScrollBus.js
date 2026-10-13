import { useEventBus } from '@vueuse/core'

export const CHAT_SCROLL_TO_BOTTOM = Symbol('chat:scroll-to-bottom')

/**
 * 滚动事件总线 composable
 * - emitScrollBottom(isIgnore)：触发滚动到底部
 *   isIgnore=true 时强制滚动（忽略"用户已上滑"判断），用于发送消息、切换对话等场景
 */
export function useChatScrollBus() {
  const bottomBus = useEventBus(CHAT_SCROLL_TO_BOTTOM)

  return {
    emitScrollBottom: (isIgnore = false) => bottomBus.emit({ isIgnore }),
    onScrollBottom: fn => bottomBus.on(fn),
    offScrollBottom: fn => bottomBus.off(fn),
  }
}
