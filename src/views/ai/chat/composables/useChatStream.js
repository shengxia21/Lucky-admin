import { ElMessage } from 'element-plus'
import { sendChatStream } from '@/api/ai/chat/index'
import { parseStreamEvent } from '../utils/streamParser'
import { createTypewriter } from '../utils/typewriter'
import {
  createUserPlaceholderMessage,
  createAssistantPlaceholderMessage
} from '../utils/messageFactory'
import { useChatScrollBus } from './useChatScrollBus'
import useChatStore from '@/store/modules/chat'

/**
 * 流式对话 composable
 *
 * 职责：编排"发送消息 → 流式接收 → 打字机动画 → 状态同步"的完整流程。
 *
 * 使用方式：
 *   const { sendMessage, stopStream } = useChatStream()
 *   await sendMessage(content, { enableThinking, enableSearch, modelId })
 */
export function useChatStream() {
  const chatStore = useChatStore()
  const { emitScrollBottom } = useChatScrollBus()

  /**
   * 发送消息（流式）
   *
   * 流程：
   * 1. 快照当前对话 ID（防止切换对话后回调操作到错误的缓存）
   * 2. 准备参数：取出附件 URL，清空输入框和文件列表
   * 3. 创建 AbortController 并标记进行中
   * 4. 插入占位消息（用户消息 + assistant 等待消息）
   * 5. 启动打字机动画器
   * 6. 发送 SSE 请求，onMessage 解析后喂给动画器缓冲
   *
   * @param {string} content 用户输入内容
   * @param {Object} [opts={}] 发送选项
   * @param {boolean} [opts.enableThinking=false] 是否启用深度思考
   * @param {boolean} [opts.enableSearch=false] 是否启用联网搜索
   * @param {number|null} [opts.modelId=null] 模型 ID
   */
  async function sendMessage(content, opts = {}) {
    const { enableThinking = false, enableSearch = false, modelId = null } = opts

    // 1. 快照当前对话 ID，后续回调使用此 ID 操作对应缓存，不受对话切换影响
    const conversationId = chatStore.activeConversationId
    const state = chatStore.getOrCreateConversationState(conversationId)
    // 上次滚动到底部的时间戳，用于节流高频揭示回调
    let lastEmitScrollAt = 0

    // 2. 准备发送参数：取出附件 URL，清空输入框和文件列表
    const attachmentUrls = [...state.uploadFiles]
    state.prompt = ''
    state.uploadFiles = []

    // 3. 创建 AbortController 并标记进行中
    state.conversationInAbortController = new AbortController()
    state.conversationInProgress = true

    // 4. 插入占位消息（先添加用户消息和 assistant 等待消息，等流返回再替换）
    state.messageList.push(createUserPlaceholderMessage(content, attachmentUrls))
    state.messageList.push(createAssistantPlaceholderMessage())

    // 滚动到底部（强制，忽略"用户已上滑"判断）
    emitScrollBottom(true)

    // 5. 创建打字机动画器（通过回调桥接到 store 状态）
    const typewriter = createTypewriter({
      // 中止判断：委托给 AbortController 信号（stopStream / 删除对话时触发）
      isAborted: () => state.conversationInAbortController?.signal.aborted,
      // 每帧揭示：更新末尾 assistant 消息的内容和思考过程
      onReveal: ({ text, reasoningContent }) => {
        const lastMessage = state.messageList[state.messageList.length - 1]
        if (!lastMessage || lastMessage.type !== 'assistant') return
        // 首个正文 token 到达即关闭加载动画，切换到打字展示
        if (text.length > 0 || reasoningContent.length > 0) {
          lastMessage.loading = false
        }
        lastMessage.content = text
        lastMessage.reasoningContent = reasoningContent
        // 仅当本流仍属于当前激活会话时才滚动到底部，
        // 避免切换会话后旧会话的流继续通过事件总线驱动 Main 滚动（节流 100ms）
        if (chatStore.activeConversationId === conversationId) {
          const now = Date.now()
          if (now - lastEmitScrollAt >= 100) {
            lastEmitScrollAt = now
            emitScrollBottom()
          }
        }
      },
      // 动画完成：关闭进行中状态，自然完成时刷新列表拉取真实数据
      onComplete: ({ aborted }) => {
        const targetState = chatStore.conversationStates[conversationId]
        if (!targetState) {
          // 对话已被删除，状态不存在则销毁动画器并跳过
          typewriter.destroy()
          return
        }
        targetState.conversationInProgress = false
        // 仅自然完成时刷新列表；被中止时保持已打字内容，避免消息对象被替换导致闪烁
        if (!aborted) {
          if (chatStore.activeConversationId === conversationId) {
            // 当前仍在该对话：立即拉取真实数据
            chatStore.getMessageList()
          } else {
            // 用户已切走：标记需刷新，等切回时拉取，避免显示占位消息
            targetState.needRefreshAfterStream = true
          }
        }
        // 动画真正结束（含中止/出错），主动销毁动画器取消 RAF，防止内存泄漏
        typewriter.destroy()
      }
    })
    typewriter.start()

    // 6. 发送 SSE 请求
    await sendChatStream(
      conversationId,
      content,
      enableThinking,
      enableSearch,
      modelId,
      attachmentUrls,
      state.conversationInAbortController,
      // onMessage: 解析 SSE 命名事件，按事件类型分发到打字机缓冲（不直接写入消息对象）
      (response) => {
        const parsed = parseStreamEvent(response)
        // 思考内容事件：追加到思考缓冲
        if (parsed.type === 'thinking') {
          typewriter.append({ reasoningContent: parsed.content })
          return
        }
        // 正文内容事件：追加到正文缓冲
        if (parsed.type === 'text') {
          typewriter.append({ text: parsed.content })
          return
        }
        // 错误事件：弹出错误提示并结束本次流
        if (parsed.type === 'error') {
          ElMessage.error(parsed.content)
          typewriter.finish()
          return
        }
        // done / ignore：交给 onClose 统一收尾
      },
      // onError: 标记流结束（动画会在积压清空后停止）
      (error) => {
        // 网络/连接层错误：弹出错误提示，便于用户感知失败原因
        ElMessage.error(error?.message || '对话请求失败，请稍后重试')
        typewriter.finish()
        const targetState = chatStore.conversationStates[conversationId]
        if (targetState) {
          targetState.conversationInProgress = false
        }
        // 销毁动画器，连接层错误不会触发 onComplete
        typewriter.destroy()
        // 抛出异常以禁止 fetchEventSource 重试
        throw error
      },
      // onClose: 仅标记流结束，动画清空积压后统一刷新列表
      () => {
        typewriter.finish()
      }
    )
  }

  /** 停止当前对话的流式传输（中止 AbortController，动画会立即补齐剩余文本） */
  function stopStream() {
    chatStore.stopStream()
  }

  return { sendMessage, stopStream }
}
