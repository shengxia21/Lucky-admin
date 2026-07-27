import { useChatScrollBus } from './useChatScrollBus'

/**
 * 消息列表滚动 composable
 *
 * 在 Main 组件内调用，持有滚动容器 ref，订阅事件总线接收来自
 * store / Aside / Header 的滚动指令。
 *
 * @param {import('vue').Ref<HTMLElement|null>} containerRef 滚动容器 ref
 */
export function useChatScroll(containerRef) {
  const isScrolling = ref(false)
  const { onScrollTop, onScrollBottom, offScrollTop, offScrollBottom } = useChatScrollBus()

  /** 滚动到顶部（平滑动画） */
  const scrollToTop = () => {
    containerRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /**
   * 滚动到底部（无动画，立即跳转）
   * @param {boolean} isIgnore true 时强制滚动，忽略"用户已上滑"的判断
   */
  const scrollToBottom = async (isIgnore = false) => {
    await nextTick()
    const el = containerRef.value
    if (!el) return
    if (isIgnore || !isScrolling.value) {
      el.scrollTop = el.scrollHeight - el.offsetHeight
    }
  }

  /** 监听滚动：判断是否偏离底部（用于显示"回到底部"按钮） */
  const handleScroll = () => {
    const el = containerRef.value
    if (!el) return
    const { scrollTop, scrollHeight, offsetHeight } = el
    isScrolling.value = scrollTop + offsetHeight < scrollHeight - 10
  }

  // 订阅事件总线（来自 store / Aside / Header 的滚动指令）
  onScrollTop(scrollToTop)
  onScrollBottom(({ isIgnore }) => scrollToBottom(isIgnore))

  onMounted(() => {
    containerRef.value?.addEventListener('scroll', handleScroll)
  })

  onUnmounted(() => {
    containerRef.value?.removeEventListener('scroll', handleScroll)
    offScrollTop(scrollToTop)
    offScrollBottom(scrollToBottom)
  })

  return { isScrolling, scrollToTop, scrollToBottom, handleScroll }
}
