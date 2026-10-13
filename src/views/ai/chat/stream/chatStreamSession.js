import { ElMessage } from 'element-plus'
import { streamChatEvents } from '@/api/ai/chat/stream'
import { parseStreamEvent } from '../utils/streamParser'
import { ChatMessageType, FlowStatus, StreamFinishReason } from '@/enums/ai'
import {
  createUserPlaceholderMessage,
  createAssistantPlaceholderMessage,
  isPlaceholderMessage,
} from '../utils/messageFactory'
import { useChatScrollBus } from '../utils/useChatScrollBus'
import { streamEventHandlers } from './streamEventHandlers'

const { emitScrollBottom } = useChatScrollBus()

/**
 * 获取末尾的 assistant 消息（内容累加与最终标记的目标）
 *
 * @param {Object} state 对话状态
 * @returns {Object|null} 末尾 assistant 消息（末尾不是 assistant 时为 null）
 */
function getLastAssistantMessage(state) {
  const lastMessage = state.messageList[state.messageList.length - 1]
  return lastMessage && lastMessage.type === ChatMessageType.ASSISTANT ? lastMessage : null
}

/**
 * 流统一收尾：三种结束原因共用一份实现，行为差异显式参数化
 *
 * @param {Object} state 对话状态
 * @param {number|string} conversationId 对话 ID
 * @param {Object} store chat store
 * @param {StreamFinishReason} reason 结束原因（completed 完成 / error 网络错误 / aborted 手动停止）
 */
function finalizeStream(state, conversationId, store, reason) {
  const lastMessage = getLastAssistantMessage(state)
  if (lastMessage) {
    // 标记最终内容（通知 markstream-vue 结束增量渲染）并关闭思考与加载动画
    lastMessage.streamFinal = true
    lastMessage.thinking = false
    lastMessage.loading = false
    // 未持久化（未收到元数据）且无任何输出的空气泡：完成 / 手动停止时移除（如责任链校验失败、首字未到达即停止）；
    // 错误路径保留气泡与已流出内容（与历史行为一致）
    const isEmptyPlaceholder =
      isPlaceholderMessage(lastMessage) && !lastMessage.content && !lastMessage.reasoningContent
    if (reason !== StreamFinishReason.ERROR && isEmptyPlaceholder) {
      state.messageList.splice(state.messageList.length - 1, 1)
    } else if (reason === StreamFinishReason.ABORTED) {
      // 手动停止且已有真实 id：助手占位行已落库（flowStatus=aborted），本地即时标记用于反馈
      lastMessage.flowStatus = FlowStatus.ABORTED
    }
  }
  const targetState = store.conversationStates[conversationId]
  if (targetState) {
    // 对话已被删除（LRU 淘汰 / 删除会话）时状态不存在，直接跳过
    targetState.conversationInProgress = false
  }
}

/**
 * 发起一次流式会话
 *
 * 流程：
 * 1. 创建 AbortController 并标记进行中
 * 2. 插入占位消息（用户消息 + assistant 等待消息，流期间由 update-message 事件就地补齐）
 * 3. for await 消费 SSE 事件流，经注册表分发到各事件处理器（增量内容由 markstream-vue 渲染）
 * 4. 正常 / 异常结束统一走 finalizeStream 收尾
 *
 * @param {Object} payload 会话参数
 * @param {Object} payload.store chat store
 * @param {number|string} payload.conversationId 对话 ID（发送时已快照，不受对话切换影响）
 * @param {Object} payload.state 对话状态
 * @param {string} payload.content 用户输入内容
 * @param {string[]} payload.attachmentUrls 附件 URL 数组
 * @param {Object} [payload.opts] 发送选项
 * @param {boolean} [payload.opts.enableThinking=false] 是否启用深度思考
 * @param {boolean} [payload.opts.enableSearch=false] 是否启用联网搜索
 * @param {number|null} [payload.opts.modelId=null] 模型 ID
 * @returns {Promise<boolean>} 恒为 true（与历史 sendMessage 语义一致：流消费完毕或中止后 resolve）
 */
export async function runChatStream({
  store,
  conversationId,
  state,
  content,
  attachmentUrls,
  opts = {},
}) {
  const { enableThinking = false, enableSearch = false, modelId = null } = opts

  // 1. 创建 AbortController 并标记进行中
  state.conversationInAbortController = new AbortController()
  state.conversationInProgress = true

  // 2. 插入占位消息（用户消息与 assistant 等待消息）
  state.messageList.push(createUserPlaceholderMessage(content, attachmentUrls))
  state.messageList.push(createAssistantPlaceholderMessage())

  // 滚动到底部（强制，忽略"用户已上滑"判断）
  emitScrollBottom(true)

  // 事件分发上下文：响应式状态引用 + store + 末尾 assistant 消息访问器
  const ctx = { store, state, getLastAssistantMessage: () => getLastAssistantMessage(state) }

  try {
    // 3. 消费 SSE 事件流：解析后经注册表分发，交由 markstream-vue 增量渲染
    for await (const rawEvent of streamChatEvents(
      {
        conversationId,
        modelId,
        content,
        enableThinking,
        enableSearch,
        attachmentUrls: attachmentUrls || [],
      },
      state.conversationInAbortController.signal,
    )) {
      const parsed = parseStreamEvent(rawEvent)
      const handler = streamEventHandlers[parsed.type]
      // 未知事件（ignore）：直接跳过，不抛异常，避免流静默中断
      if (!handler) continue
      // 处理器返回 false（done 终止事件）：主动结束消费
      if (handler(ctx, parsed) === false) break
    }
    // 事件流消费完毕（done 事件或服务端关闭连接），自然完成收尾
    finalizeStream(state, conversationId, store, StreamFinishReason.COMPLETED)
  } catch (error) {
    // 用户主动中止：静默退出，收尾已由 stopChatStream 完成（消息保留已流出内容）
    if (state.conversationInAbortController?.signal.aborted) {
      return true
    }
    // 网络/连接层错误：弹出错误提示并按 error 原因收尾（不刷新列表，保留已流出的内容）
    ElMessage.error(error?.message || '对话请求失败，请稍后重试')
    finalizeStream(state, conversationId, store, StreamFinishReason.ERROR)
  }
  return true
}

/**
 * 停止当前对话的流式会话（中止 AbortController，消息立即标记为最终内容）
 *
 * @param {Object} store chat store
 */
export function stopChatStream(store) {
  const state = store.activeConversationState
  if (!state) return
  if (state.conversationInAbortController) {
    state.conversationInAbortController.abort()
  }
  finalizeStream(state, store.activeConversationId, store, StreamFinishReason.ABORTED)
}
