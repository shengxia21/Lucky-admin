import { ElMessage } from 'element-plus'
import { streamChatEvents } from '@/api/ai/chat/index'
import { addMyChatConversation } from '@/api/ai/chat/conversation'
import { parseStreamEvent } from '../utils/streamParser'
import {
  createUserPlaceholderMessage,
  createAssistantPlaceholderMessage,
  applyMessageUpdate,
  isPlaceholderMessage,
} from '../utils/messageFactory'
import { useChatScrollBus } from './useChatScrollBus'
import useChatStore from '@/store/modules/chat'

/**
 * 流式对话 composable
 *
 * 职责：编排“发送消息 → 流式接收 → 增量渲染（markstream-vue）→ 状态同步”的完整流程。
 *
 * 欢迎页首发（无活动对话）时先按需创建对话并设为活动，再进入发送流程；
 * 创建期间由 store.creatingConversation 守卫，防止连按重复创建。
 *
 * update-message 事件按落库时机推送两次：用户消息在流开始即推送（断连或超时也能拿到真实 ID），
 * 助手消息在流末尾推送；两次均走同一分支按 role 处理。
 *
 * update-conversation 事件在流开始（责任链校验阶段）推送一次：直调 store.applyConversationUpdate
 * 更新对应对话的更新时间，由 conversationGroups 派生自动重新计算时间分组。
 */
export function useChatStream() {
  const chatStore = useChatStore()
  const { emitScrollBottom } = useChatScrollBus()

  /**
   * 欢迎页首发：创建新对话并设为活动对话（首次发送时按需创建，避免"开启新对话"即落库）
   *
   * @param {string} content 用户输入内容
   * @returns {Promise<boolean>} 是否创建成功并可以继续发送
   */
  async function createConversationForFirstMessage(content) {
    // 创建期间守卫：连按 Enter / 重复点击只创建一次
    if (chatStore.creatingConversation) return false
    chatStore.creatingConversation = true
    try {
      // 1. 创建新对话，后端返回创建后的对话 id
      const { data: newId } = await addMyChatConversation({ content })
      // 2. 拉取对话列表（含刚创建的新对话），并依据返回的新对话 id 定位
      const conversationList = await chatStore.fetchConversationList()
      const conversation = conversationList?.find(item => item.id === newId)
      if (!conversation) return false
      // 3. 设为当前活动对话（触发视图从欢迎页切换到对话页）
      chatStore.setActiveConversation(conversation)
      return true
    } catch {
      // 创建失败（网络异常等）：错误提示由请求拦截器统一处理，此处仅阻断发送
      return false
    } finally {
      chatStore.creatingConversation = false
    }
  }

  /**
   * 发送消息（流式）
   *
   * 流程：
   * 0. 欢迎页首发：无活动对话时先创建新对话并设为活动
   * 1. 快照当前对话 ID（防止切换对话后流处理操作到错误的缓存）
   * 2. 准备参数：取出附件 URL，清空输入框和文件列表
   * 3. 创建 AbortController 并标记进行中
   * 4. 插入占位消息（用户消息 + assistant 等待消息）
   * 5. for await 消费 SSE 事件流，解析后直接累加到消息对象（由 markstream-vue 负责流式增量渲染）
   *
   * @param {string} content 用户输入内容
   * @param {Object} [opts={}] 发送选项
   * @param {boolean} [opts.enableThinking=false] 是否启用深度思考
   * @param {boolean} [opts.enableSearch=false] 是否启用联网搜索
   * @param {number|null} [opts.modelId=null] 模型 ID
   * @returns {Promise<boolean>} 是否进入发送流程（false 表示对话创建失败或正在创建中，调用方可据此回填输入）
   */
  async function sendMessage(content, opts = {}) {
    const { enableThinking = false, enableSearch = false, modelId = null } = opts

    // 0. 欢迎页首发：无活动对话时先按需创建对话（须在快照 conversationId 之前完成）
    if (chatStore.activeConversationId == null) {
      const created = await createConversationForFirstMessage(content)
      if (!created) return false
    }

    // 1. 快照当前对话 ID，后续流处理均使用此 ID 操作对应缓存，不受对话切换影响
    const conversationId = chatStore.activeConversationId
    const state = chatStore.getOrCreateConversationState(conversationId)

    // 2. 准备发送参数：取出附件 URL，清空输入框和文件列表
    const attachmentUrls = [...state.uploadFiles]
    state.prompt = ''
    state.uploadFiles = []

    // 3. 创建 AbortController 并标记进行中
    state.conversationInAbortController = new AbortController()
    state.conversationInProgress = true

    // 4. 插入占位消息（用户消息与 assistant 等待消息，流结束时由 update-message 事件就地补齐）
    state.messageList.push(createUserPlaceholderMessage(content, attachmentUrls))
    state.messageList.push(createAssistantPlaceholderMessage())

    // 滚动到底部（强制，忽略“用户已上滑”判断）
    emitScrollBottom(true)

    // 获取末尾的 assistant 占位消息（内容累加与最终标记的目标）
    const getLastAssistantMessage = () => {
      const lastMessage = state.messageList[state.messageList.length - 1]
      return lastMessage && lastMessage.type === 'assistant' ? lastMessage : null
    }

    /**
     * 流结束统一收尾：
     * - 将末尾 assistant 消息标记为最终内容（通知 markstream-vue 结束增量渲染）并关闭加载动画
     * - 关闭进行中状态（占位消息已由 update-message 事件补齐或保留已流出内容）
     * - 无需补偿滚动：内容增高由滚动组件的 ResizeObserver 统一跟随
     */
    const finalizeStream = () => {
      const lastMessage = getLastAssistantMessage()
      if (lastMessage) {
        lastMessage.streamFinal = true
        // 流已结束：无论是否输出过正文，思考与加载状态一律结束
        lastMessage.thinking = false
        lastMessage.loading = false
        // 未持久化（未收到元数据）且无任何输出：移除空气泡（如责任链校验失败的场景）
        if (
          isPlaceholderMessage(lastMessage) &&
          !lastMessage.content &&
          !lastMessage.reasoningContent
        ) {
          state.messageList.splice(state.messageList.length - 1, 1)
        }
      }
      const targetState = chatStore.conversationStates[conversationId]
      if (targetState) {
        // 对话已被删除（LRU 淘汰 / 删除会话）时状态不存在，直接跳过
        targetState.conversationInProgress = false
      }
    }

    try {
      // 5. 消费 SSE 事件流：解析后直接累加到消息对象，交由 markstream-vue 增量渲染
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
        const lastMessage = getLastAssistantMessage()
        if (!lastMessage) continue
        // 思考内容事件：追加到推理内容，首个 token 到达即关闭加载动画
        if (parsed.type === 'thinking') {
          lastMessage.reasoningContent += parsed.content
          lastMessage.loading = false
        } else if (parsed.type === 'text') {
          // 正文内容事件：追加到正文，正文首字到达即思考完成、关闭加载动画
          lastMessage.thinking = false
          lastMessage.content += parsed.content
          lastMessage.loading = false
        } else if (parsed.type === 'update-conversation') {
          // 对话更新事件：就地更新对应对话的更新时间，由 conversationGroups 派生自动重新分组
          chatStore.applyConversationUpdate(parsed.update)
        } else if (parsed.type === 'update-message') {
          // 消息更新事件：就地补齐占位消息的真实 ID 与创建时间（不改动已渲染内容）
          // 按 role 区分 user/assistant，用户消息在流开始即到达，助手消息在流末尾到达，此处统一处理
          // 注意：该事件不是内容 token，不可关闭加载动画，否则 t0 用户消息落库即吞掉动画
          applyMessageUpdate(state.messageList, parsed.update)
        } else if (parsed.type === 'error') {
          // 错误事件：弹出错误提示，继续消费后续事件（后端保证 error 后仍推送 update-message / done）
          ElMessage.error(parsed.content)
        } else if (parsed.type === 'done') {
          // 流结束事件：done 为终止事件，主动结束消费，无需等待服务端关闭连接
          break
        } else {
          // ignore：未知事件直接跳过，不抛异常，避免流静默中断
          continue
        }
      }
      // 事件流消费完毕（done 事件或服务端关闭连接），自然完成收尾
      finalizeStream()
    } catch (error) {
      // 用户主动中止：静默退出，收尾由 store.stopStream 负责（消息保留已流出内容）
      if (state.conversationInAbortController?.signal.aborted) {
        return true
      }
      // 网络/连接层错误：弹出错误提示并标记流结束（不刷新列表，保留已流出的内容）
      ElMessage.error(error?.message || '对话请求失败，请稍后重试')
      const lastMessage = getLastAssistantMessage()
      if (lastMessage) {
        lastMessage.streamFinal = true
        lastMessage.thinking = false
        lastMessage.loading = false
      }
      const targetState = chatStore.conversationStates[conversationId]
      if (targetState) {
        targetState.conversationInProgress = false
      }
    }
    return true
  }

  /** 停止当前对话的流式传输（中止 AbortController，消息立即标记为最终内容） */
  function stopStream() {
    chatStore.stopStream()
  }

  return { sendMessage, stopStream }
}
