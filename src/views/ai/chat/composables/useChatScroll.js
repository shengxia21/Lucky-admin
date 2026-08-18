import { useChatScrollBus } from './useChatScrollBus'

/**
 * 消息列表滚动 composable
 *
 * 在 Main 组件内调用，持有滚动容器 ref，订阅事件总线接收来自
 * store / Aside / Header 的滚动指令。
 *
 * 说明：
 * - 流式期间的高频滚动节流（20ms）已在 useChatStream 中对 emitScrollBottom 完成，
 *   且仅当本流属于当前激活会话时才触发，切换会话后旧会话流不会驱动滚动，
 *   此处 scrollToBottom 不再重复节流，避免双重节流导致延迟
 * - isAboveBottom 表示"用户是否上滑偏离底部"，用于控制自动滚动与"回到底部"按钮显示
 * - 消息内容可能异步渲染增高（代码高亮/图表/图片等），若只滚动一次位置可能停在中间。为此：
 *   a) 强制锁定底部（forceToBottom）：发送消息/切换对话时锁定，滚动到(接近)底部时重新锁定；
 *      仅当用户滚轮/触摸上滑时才解除锁定，避免流式内容增高瞬间的延迟 scroll 事件被误判为上滑
 *   b) 稳定检测循环 + ResizeObserver：内容增高时持续补滚到底部，直至高度稳定且已到底部，
 *      确保流式渲染完成后滚动条始终位于底部
 *
 * @param {import('vue').Ref<HTMLElement|null>} containerRef 滚动容器 ref
 * @param {import('vue').Ref<HTMLElement|null>} contentRef 消息内容容器 ref（用于监听渲染高度变化）
 */
export function useChatScroll(containerRef, contentRef) {
  // 是否偏离底部（用户上滑时为 true，此时暂停自动滚动并显示"回到底部"按钮）
  const isAboveBottom = ref(false)
  // 是否锁定底部：强制滚动后内容异步增高期间持续回到底部，仅用户主动上滑解除
  const forceToBottom = ref(false)
  const {
    onScrollTop,
    onScrollBottom,
    onScrollBottomFinalize,
    offScrollTop,
    offScrollBottom,
    offScrollBottomFinalize
  } = useChatScrollBus()

  // 高度稳定后再保持补滚的静默时长：流结束后 markstream 会做一次最终全量渲染
  //（代码高亮 / Mermaid / KaTeX 等异步完成），若循环过早退出，滚动条会停在旧位置出现跳动
  const SETTLE_QUIET_MS = 200
  // 流式完成收尾后的静默时长：getMessageList 会用真实数据整体替换占位消息，触发整段消息 DOM 重建，
  // 且 markstream 最终全量渲染（代码高亮 / Mermaid / KaTeX / 图片等）为异步完成，
  // 内容高度在收尾后仍可能多次变化（先收缩再增高），用更长静默时长确保稳定检测覆盖这些延迟渲染
  const SETTLE_QUIET_FINALIZE_MS = 500
  // 流式完成收尾后额外的延迟补滚时间点（ms）：兜底覆盖比静默期更晚才完成的异步渲染（网络图片 / Mermaid 等）
  const FINALIZE_RE_SCROLL_DELAYS = [120, 350, 800]

  // 稳定检测循环状态（rAF 驱动，内容增高时持续补滚，稳定后自动结束）
  let settleRafId = null
  let settleLastHeight = -1
  // 高度安静（不再变化）的截止时间戳：到达前持续补滚到底部，覆盖延迟的异步渲染
  let settleQuietUntil = 0
  // 当前稳定检测循环使用的静默时长（流式完成收尾场景会临时延长，覆盖更晚完成的延迟渲染）
  let settleQuietMs = SETTLE_QUIET_MS
  // 流式完成收尾后延迟补滚的定时器句柄，卸载时统一清理
  let finalizeRescrollTimers = []

  /** 结束稳定检测循环 */
  const stopSettleLoop = () => {
    if (settleRafId) {
      cancelAnimationFrame(settleRafId)
      settleRafId = null
    }
  }

  /**
   * 稳定检测循环
   * 在锁定底部期间，每帧检查滚动位置：内容因异步渲染增高时持续补滚到底部；
   * 内容高度停止变化达到静默时长且已到底部时结束；用户上滑（forceToBottom 变 false）时立即退出
   * @param {number} quietMs 静默时长（ms）：流式完成收尾场景传入更长时长，覆盖延迟的异步渲染
   */
  const startSettleLoop = (quietMs = SETTLE_QUIET_MS) => {
    // 已在运行则直接复用，避免滚动事件互相触发造成循环反复重启；
    // 若传入更长的静默时长，则延长当前循环的静默期，避免在延迟渲染完成前过早退出
    if (settleRafId) {
      settleQuietMs = Math.max(settleQuietMs, quietMs)
      return
    }
    settleQuietMs = quietMs
    settleLastHeight = -1
    settleQuietUntil = Date.now() + settleQuietMs
    const tick = () => {
      settleRafId = requestAnimationFrame(() => {
        const el = containerRef.value
        if (!el || !forceToBottom.value) {
          settleRafId = null
          return
        }
        const { scrollHeight, offsetHeight, scrollTop } = el
        const atBottom = scrollTop + offsetHeight >= scrollHeight - 1
        const heightChanged = scrollHeight !== settleLastHeight
        if (heightChanged) {
          settleLastHeight = scrollHeight
          // 高度仍在变化：延长静默截止时间，持续补滚到底部
          settleQuietUntil = Date.now() + settleQuietMs
        }
        if (!atBottom) {
          el.scrollTop = scrollHeight - offsetHeight
        }
        // 高度稳定且静默期已过且已到底部，结束循环
        if (!heightChanged && Date.now() >= settleQuietUntil && atBottom) {
          settleRafId = null
          return
        }
        tick()
      })
    }
    tick()
  }

  /** 滚动到顶部（平滑动画） */
  const scrollToTop = () => {
    // 点击滚动到顶部时强制解除底部锁定，避免稳定检测循环 / handleScroll
    // 把正在向上滚动的滚动条拉回底部，导致"滚动到顶部"按钮不生效
    forceToBottom.value = false
    containerRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /**
   * 滚动到底部（无动画，立即跳转）
   * @param {boolean} isIgnore true 时强制滚动，忽略"用户已上滑"的判断
   * @param {number} quietMs 稳定检测循环使用的静默时长（ms）
   */
  const scrollToBottom = async (isIgnore = false, quietMs = SETTLE_QUIET_MS) => {
    await nextTick()
    const el = containerRef.value
    if (!el) return
    // 强制滚动（切换对话/发送消息）或用户当前位于底部时，滚动到底部并重新锁定底部：
    // 流结束收尾阶段真实数据替换占位消息会触发整段重渲染与瞬态高度变化（先缩后增），
    // 若不在此重新锁定，滚动条可能被高度收缩瞬间夹持到中部，且 ResizeObserver
    // 依赖 forceToBottom 才能补滚到底部，导致"跳到中部"的跳动
    if (isIgnore || !isAboveBottom.value) {
      forceToBottom.value = true
      el.scrollTop = el.scrollHeight - el.offsetHeight
    }
    // 锁定底部时启动稳定检测循环
    if (forceToBottom.value) {
      startSettleLoop(quietMs)
    }
  }

  /** 清理流式完成收尾的延迟补滚定时器 */
  const clearFinalizeRescrollTimers = () => {
    finalizeRescrollTimers.forEach((timer) => clearTimeout(timer))
    finalizeRescrollTimers = []
  }

  /**
   * 流式完成收尾后的滚动到底部（比普通 scrollToBottom 更稳健）：
   * - 流结束时 getMessageList 会用真实数据整体替换占位消息，触发整段消息 DOM 重建；
   *   同时 markstream 最终全量渲染（代码高亮 / Mermaid / KaTeX / 图片等）为异步完成，
   *   内容高度会在收尾后多次变化（先收缩再增高），若只滚动一次，滚动条可能停在中间位置。
   * - 因此：若用户仍在跟随底部则强制锁定底部并滚动，并启动更长静默期的稳定检测循环；
   *   再在若干延迟时间点兜底补滚，确保无论延迟渲染何时完成，最终都稳定在底部。
   * - 用户已主动上滑阅读历史时不打扰（保持现有位置）。
   */
  const scrollToBottomFinalize = async () => {
    // 清理上一次收尾遗留的兜底定时器，避免叠加
    clearFinalizeRescrollTimers()
    // 用户已主动上滑阅读历史（forceToBottom=false 且 isAboveBottom=true）时不打断阅读
    if (!forceToBottom.value && isAboveBottom.value) return
    forceToBottom.value = true
    await scrollToBottom(false, SETTLE_QUIET_FINALIZE_MS)
    // 延迟兜底补滚：覆盖比静默期更晚才完成的异步渲染（网络图片 / Mermaid 等）
    FINALIZE_RE_SCROLL_DELAYS.forEach((delay) => {
      const timer = setTimeout(() => {
        const el = containerRef.value
        // 用户中途上滑则停止兜底补滚，避免打扰阅读
        if (!el || !forceToBottom.value || isAboveBottom.value) return
        el.scrollTop = el.scrollHeight - el.offsetHeight
        startSettleLoop(SETTLE_QUIET_FINALIZE_MS)
      }, delay)
      finalizeRescrollTimers.push(timer)
    })
  }

  /** 监听滚动：判断是否偏离底部（用于显示"回到底部"按钮）；已锁定底部且仍在底部时维持锁定 */
  const handleScroll = () => {
    const el = containerRef.value
    if (!el) return
    const { scrollTop, scrollHeight, offsetHeight } = el
    const above = scrollTop + offsetHeight < scrollHeight - 5
    isAboveBottom.value = above
    // 仅在"已锁定底部（forceToBottom 为 true）"且仍位于（接近）底部时才维持锁定并继续稳定检测：
    // 用户滚轮/触摸上滑触发 releaseBottomLock 已把 forceToBottom 置为 false，
    // 此时即使滚动位置仍处于底部附近也不重新锁定，否则稳定检测循环会把滚动条拉回底部，
    // 导致"需多次向上滚动才能脱离底部"以及"滚动到顶部按钮不生效"的问题
    if (!above && forceToBottom.value) {
      startSettleLoop()
    }
  }

  /** 用户主动上滑（滚轮向上/触摸下滑）：解除底部锁定，停止自动补滚 */
  const releaseBottomLock = () => {
    forceToBottom.value = false
  }

  // 订阅事件总线（来自 store / Aside / Header 的滚动指令）
  onScrollTop(scrollToTop)
  onScrollBottom(({ isIgnore }) => scrollToBottom(isIgnore))
  onScrollBottomFinalize(scrollToBottomFinalize)

  // 内容尺寸变化监听：异步渲染使内容增高时，若在底部或锁定底部则自动补齐滚动
  let resizeObserver = null
  const initResizeObserver = () => {
    const contentEl = contentRef.value
    if (!contentEl || resizeObserver) return
    resizeObserver = new ResizeObserver(() => {
      const el = containerRef.value
      if (!el) return
      if (forceToBottom.value || !isAboveBottom.value) {
        el.scrollTop = el.scrollHeight - el.offsetHeight
        if (forceToBottom.value) {
          startSettleLoop()
        }
      }
    })
    resizeObserver.observe(contentEl)
  }

  onMounted(() => {
    const el = containerRef.value
    el?.addEventListener('scroll', handleScroll)
    // 用户滚轮/触摸上滑视为主动阅读，解除底部锁定（解除后由 handleScroll 按实际位置决定是否重新锁定）
    el?.addEventListener('wheel', releaseBottomLock, { passive: true })
    el?.addEventListener('touchmove', releaseBottomLock, { passive: true })
    initResizeObserver()
  })

  onUnmounted(() => {
    const el = containerRef.value
    el?.removeEventListener('scroll', handleScroll)
    el?.removeEventListener('wheel', releaseBottomLock)
    el?.removeEventListener('touchmove', releaseBottomLock)
    resizeObserver?.disconnect()
    stopSettleLoop()
    clearFinalizeRescrollTimers()
    offScrollTop(scrollToTop)
    offScrollBottom(scrollToBottom)
    offScrollBottomFinalize(scrollToBottomFinalize)
  })

  return { isAboveBottom, scrollToTop, scrollToBottom, scrollToBottomFinalize, handleScroll }
}
