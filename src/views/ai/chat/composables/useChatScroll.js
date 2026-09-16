import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useChatScrollBus } from './useChatScrollBus'

/**
 * 消息列表滚动 composable
 *
 * 在 Main 组件内调用，持有滚动容器 ref，订阅事件总线接收来自
 * store / Aside / Header 的滚动指令。
 *
 * 说明：
 * - isAboveBottom 表示"是否偏离底部"，用于控制自动跟随与"回到底部"按钮显示；
 *   用户上滑后暂停跟随，滚回底部后自动恢复
 * - 流式内容为实时增量渲染（占位消息由 update-message 事件就地补齐 id，
 *   消息对象引用不变、DOM 不重建），不存在流末尾整段重渲染导致的高度突跳，
 *   因此无需底部锁定与稳定检测循环：内容增高（流式输出 / 代码高亮 / Mermaid / 图片等
 *   异步渲染）统一由 ResizeObserver 监听，位于底部时直接跳转跟随
 * - 所有滚动到底部均为无动画直接跳转，不做平滑滚动
 *
 * @param {import('vue').Ref<HTMLElement|null>} containerRef 滚动容器 ref
 * @param {import('vue').Ref<HTMLElement|null>} contentRef 消息内容容器 ref（用于监听渲染高度变化）
 */
export function useChatScroll(containerRef, contentRef) {
  // 是否偏离底部（用户上滑时为 true，此时暂停自动跟随并显示"回到底部"按钮）
  const isAboveBottom = ref(false)
  const { onScrollBottom, offScrollBottom } = useChatScrollBus()

  /** 直接跳转到滚动容器底部（无动画） */
  const jumpToBottom = () => {
    const el = containerRef.value
    if (!el) return
    el.scrollTop = el.scrollHeight - el.offsetHeight
  }

  /**
   * 滚动到底部（无动画，直接跳转）
   * @param {boolean} isIgnore true 时强制滚动，忽略"用户已上滑"的判断（发送消息、切换对话等场景）
   */
  const scrollToBottom = async (isIgnore = false) => {
    // 等待 DOM 更新后再读取实际高度（如发送消息后占位消息刚入列）
    await nextTick()
    if (!containerRef.value) return
    if (isIgnore || !isAboveBottom.value) {
      jumpToBottom()
    }
  }

  /** 监听滚动：实时判断是否偏离底部（容差 5px，避免亚像素抖动误判） */
  const handleScroll = () => {
    const el = containerRef.value
    if (!el) return
    const { scrollTop, scrollHeight, offsetHeight } = el
    isAboveBottom.value = scrollTop + offsetHeight < scrollHeight - 5
  }

  // 订阅事件总线（来自 store / Aside / Header 的滚动指令）
  onScrollBottom(({ isIgnore }) => scrollToBottom(isIgnore))

  // 内容尺寸变化监听：流式输出或异步渲染（代码高亮 / Mermaid / 图片等）使内容增高时，
  // 若用户位于底部则直接跳转跟随；已偏离底部则不干扰阅读
  let resizeObserver = null
  const initResizeObserver = () => {
    const contentEl = contentRef.value
    if (!contentEl || resizeObserver) return
    resizeObserver = new ResizeObserver(() => {
      if (!isAboveBottom.value) {
        jumpToBottom()
      }
    })
    resizeObserver.observe(contentEl)
  }

  onMounted(() => {
    containerRef.value?.addEventListener('scroll', handleScroll, {
      passive: true,
    })
    initResizeObserver()
  })

  onUnmounted(() => {
    containerRef.value?.removeEventListener('scroll', handleScroll)
    resizeObserver?.disconnect()
    resizeObserver = null
    offScrollBottom(scrollToBottom)
  })

  return { isAboveBottom, scrollToBottom }
}
