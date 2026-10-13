import { addMyChatConversation } from '@/api/ai/chat/conversation'
import { runChatStream } from '../stream/chatStreamSession'
import useChatStore from '@/store/modules/chat'

/**
 * 流式对话 composable（薄壳）
 *
 * 欢迎页首发（无活动对话）时先按需创建对话并设为活动，再进入发送流程；
 * 创建期间由 store.creatingConversation 守卫，防止连按重复创建。
 */
export function useChatStream() {
  const chatStore = useChatStore()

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
   * 3. 委托流会话执行（流控 / 占位 / 事件分发 / 收尾）
   *
   * @param {string} content 用户输入内容
   * @param {Object} [opts={}] 发送选项
   * @param {boolean} [opts.enableThinking=false] 是否启用深度思考
   * @param {boolean} [opts.enableSearch=false] 是否启用联网搜索
   * @param {number|null} [opts.modelId=null] 模型 ID
   * @returns {Promise<boolean>} 是否进入发送流程（false 表示对话创建失败或正在创建中，调用方可据此回填输入）
   */
  async function sendMessage(content, opts = {}) {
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

    // 3. 委托流会话执行（resolve 语义与历史一致：流消费完毕或中止后返回 true）
    await runChatStream({ store: chatStore, conversationId, state, content, attachmentUrls, opts })
    return true
  }

  /** 停止当前对话的流式传输（中止 AbortController，消息立即标记为最终内容） */
  function stopStream() {
    chatStore.stopStream()
  }

  return { sendMessage, stopStream }
}
