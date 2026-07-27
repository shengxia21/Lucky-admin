import { useChatScrollBus } from './useChatScrollBus'

/**
 * 逐字动画引擎 composable
 *
 * 流式渲染 assistant 消息：依据 receiveMessageFullText / receiveMessageFullReasoningText
 * 增量更新 messageList 末尾 assistant 消息的 content / reasoningContent。
 *
 * 设计要点：
 * - 不直接持有状态，通过 getState() 取目标对话的 state 引用，
 *   以便在对话切换或被删除时安全退出。
 * - 滚动通过事件总线 emit，由 Main 内的 useChatScroll 订阅执行，
 *   避免 store / 动画引擎感知 DOM。
 *
 * @returns {{ startAnimation: (getState: () => object|null) => void }}
 */
export function useTypewriter() {
  const { emitScrollBottom } = useChatScrollBus()

  /**
   * 启动动画
   * @param {() => object|null} getState 返回当前对话的 state 缓存引用
   */
  function startAnimation(getState) {
    // 动画更新流式文本
    const animateResponseText = () => {
      const state = getState()
      // 对话缓存已被清除（如删除对话），结束动画
      if (!state) return

      // 如果请求已被中止，结束动画
      if (state.conversationInAbortController?.signal.aborted) {
        // 显示所有正常消息剩余文本
        state.receiveMessageDisplayedText = state.receiveMessageFullText
        // 显示所有思考消息剩余文本
        state.receiveMessageDisplayedReasoningText = state.receiveMessageFullReasoningText
        updateLastMessageContent(state)
        return
      }

      // 思考内容是否渲染完成（无思考内容时直接视为完成）
      let isReasoningComplete = state.receiveMessageFullReasoningText.length === 0

      // 计算思考消息剩余文本
      const remainingReasoningText = state.receiveMessageFullReasoningText.slice(state.receiveMessageDisplayedReasoningText.length)
      if (remainingReasoningText.length > 0) {
        // 动态计算每次显示的字符数，根据剩余文本长度调整
        const chunkSize = Math.max(1, Math.ceil(remainingReasoningText.length / 60))
        const chunk = remainingReasoningText.slice(0, chunkSize)
        state.receiveMessageDisplayedReasoningText += chunk
        // 更新 message
        updateLastMessageContent(state)
      } else {
        isReasoningComplete = true
      }

      // 计算正常消息剩余文本
      const remainingText = state.receiveMessageFullText.slice(state.receiveMessageDisplayedText.length)
      // 思考内容渲染完成并且正常消息有剩余文本，进行文本动画更新
      if (isReasoningComplete && remainingText.length > 0) {
        // 动态计算每次显示的字符数，根据剩余文本长度调整
        const chunkSize = Math.max(1, Math.ceil(remainingText.length / 60))
        const chunk = remainingText.slice(0, chunkSize)
        state.receiveMessageDisplayedText += chunk
        // 更新 message
        updateLastMessageContent(state)
      }

      // 如果对话还在进行中或者还有文本未显示，继续动画
      if (state.conversationInProgress || remainingReasoningText.length > 0 || remainingText.length > 0) {
        requestAnimationFrame(animateResponseText)
      }
    }

    // 更新 assistant 消息（最后一条消息）的内容
    const updateLastMessageContent = (state) => {
      const lastMessage = state.messageList[state.messageList.length - 1]
      if (lastMessage && lastMessage.type === 'assistant') {
        lastMessage.content = state.receiveMessageDisplayedText
        lastMessage.reasoningContent = state.receiveMessageDisplayedReasoningText
        // 通过事件总线通知 Main 滚动到底部
        emitScrollBottom()
      }
    }

    // 开始动画响应文本
    animateResponseText()
  }

  return { startAnimation }
}
