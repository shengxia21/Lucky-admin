/**
 * 打字机动画器
 *
 * 职责：将流式接收到的文本通过 requestAnimationFrame 按自适应步长逐字揭示，
 * 实现平滑的打字机效果。
 *
 * 设计要点：
 * - pending* 表示已收到但尚未显示的内容（缓冲区）
 * - displayed* 表示已揭示到消息对象的内容
 * - 思考内容(reasoning)优先于正文(text)展示，思考完成后再揭示正文
 * - 自适应步长：剩余文本越多，每帧揭示越多，避免长文本积压时动画过慢
 * - 仅当流已结束(streamDone)且积压清空时才触发 onComplete，
 *   消除"状态已完成但仍在打字"的不一致
 */

/**
 * 创建打字机动画器实例
 *
 * @param {Object} options 配置项
 * @param {() => boolean} options.isAborted 返回当前流是否已被中止（用于中止时立即补齐剩余文本）
 * @param {({ text: string, reasoningContent: string }) => void} options.onReveal 每帧揭示内容时的回调
 * @param {({ aborted: boolean }) => void} options.onComplete 动画全部完成时的回调
 * @returns {{ append: Function, finish: Function, start: Function, destroy: Function }} 动画器控制接口
 */
export function createTypewriter({ isAborted, onReveal, onComplete }) {
  // 缓冲区：已接收但尚未显示
  let pendingText = ''
  let pendingReasoning = ''
  // 已揭示到消息对象的内容
  let displayedText = ''
  let displayedReasoning = ''
  // 流式传输是否已结束（自然完成或出错）
  let streamDone = false
  // RAF 帧句柄
  let rafId = null

  /**
   * 累积流式返回的文本到缓冲区
   * @param {{ text?: string, reasoningContent?: string }} chunk 解析后的流数据块
   */
  function append({ text = '', reasoningContent = '' }) {
    if (reasoningContent) pendingReasoning += reasoningContent
    if (text) pendingText += text
  }

  /** 标记流式传输已结束，动画将在积压清空后触发 onComplete */
  function finish() {
    streamDone = true
  }

  /**
   * 揭示一部分缓冲文本到 displayed
   * - 思考内容优先，完成后再揭示正文
   * - 步长按剩余量自适应（每帧揭示剩余量的 1/60，最少 1 字符）
   */
  function revealStep() {
    // 思考内容优先展示
    if (displayedReasoning.length < pendingReasoning.length) {
      const remaining = pendingReasoning.length - displayedReasoning.length
      const step = Math.max(1, Math.ceil(remaining / 60))
      displayedReasoning = pendingReasoning.slice(0, displayedReasoning.length + step)
    } else if (displayedText.length < pendingText.length) {
      // 思考完成后再揭示正文
      const remaining = pendingText.length - displayedText.length
      const step = Math.max(1, Math.ceil(remaining / 60))
      displayedText = pendingText.slice(0, displayedText.length + step)
    }
  }

  /** 单帧动画 */
  function tick() {
    const aborted = isAborted()

    // 被中止时立即补齐所有剩余文本，不再逐字揭示
    if (aborted) {
      displayedText = pendingText
      displayedReasoning = pendingReasoning
    } else {
      revealStep()
    }

    // 通知外部更新消息对象（由 composable 桥接到 store）
    onReveal({ text: displayedText, reasoningContent: displayedReasoning })

    // 结束条件：流已结束（自然完成或被中止）且积压文本已全部显示
    const hasPending =
      displayedReasoning.length < pendingReasoning.length ||
      displayedText.length < pendingText.length
    const finished = (streamDone || aborted) && !hasPending

    if (finished) {
      rafId = null
      onComplete({ aborted })
    } else {
      rafId = requestAnimationFrame(tick)
    }
  }

  /** 启动动画循环 */
  function start() {
    rafId = requestAnimationFrame(tick)
  }

  /** 销毁动画器，取消未完成的 RAF（防止内存泄漏） */
  function destroy() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  return { append, finish, start, destroy }
}
