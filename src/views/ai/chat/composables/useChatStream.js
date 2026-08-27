import { ElMessage } from 'element-plus'
import { nextTick } from 'vue'
import { streamChatEvents } from '@/api/ai/chat/index'
import { parseStreamEvent } from '../utils/streamParser'
import {
  createUserPlaceholderMessage,
  createAssistantPlaceholderMessage
} from '../utils/messageFactory'
import { useChatScrollBus } from './useChatScrollBus'
import useChatStore from '@/store/modules/chat'

/**
 * 流式对话 composable
 *
 * 职责：编排“发送消息 → 流式接收 → 增量渲染（markstream-vue）→ 状态同步”的完整流程。
 *
 * 使用方式：
 *   const { sendMessage, stopStream } = useChatStream()
 *   await sendMessage(content, { enableThinking, enableSearch, modelId })
 */
export function useChatStream() {
  const chatStore = useChatStore()
  const { emitScrollBottom, emitScrollBottomFinalize } = useChatScrollBus()

  /**
   * 发送消息（流式）
   *
   * 流程：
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
   */
  async function sendMessage(content, opts = {}) {
    const { enableThinking = false, enableSearch = false, modelId = null } = opts

    // 1. 快照当前对话 ID，后续流处理均使用此 ID 操作对应缓存，不受对话切换影响
    const conversationId = chatStore.activeConversationId
    const state = chatStore.getOrCreateConversationState(conversationId)
    // 上次滚动到底部的时间戳，用于节流高频内容更新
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

    // 滚动到底部（强制，忽略“用户已上滑”判断）
    emitScrollBottom(true)

    // 获取末尾的 assistant 占位消息（内容累加与最终标记的目标）
    const getLastAssistantMessage = () => {
      const lastMessage = state.messageList[state.messageList.length - 1]
      return lastMessage && lastMessage.type === 'assistant' ? lastMessage : null
    }

    /**
     * 流结束统一收尾：
     * - 将末尾 assistant 消息标记为最终内容（通知 markstream-vue 结束增量渲染）
     * - 关闭进行中状态
     * - 仅自然完成时刷新列表拉取真实数据（被中止时保留已流出的内容，避免替换闪烁）
     * - 刷新完成后重新滚动到底部：真实数据替换占位消息会触发整段重新渲染，
     *   若不在此重新锁定底部，滚动条可能停在替换前的旧位置，出现"跳到中部"的跳动
     */
    const finalizeStream = async ({ aborted }) => {
      const lastMessage = getLastAssistantMessage()
      if (lastMessage) {
        lastMessage.streamFinal = true
        // 流已结束：无论是否输出过正文，思考状态一律结束
        lastMessage.thinking = false
      }
      const targetState = chatStore.conversationStates[conversationId]
      if (!targetState) {
        // 对话已被删除（LRU 淘汰 / 删除会话），状态不存在则直接跳过
        return
      }
      targetState.conversationInProgress = false
      if (!aborted) {
        if (chatStore.activeConversationId === conversationId) {
          // 当前仍在该对话：立即拉取真实数据替换占位消息
          try {
            await chatStore.getMessageList(conversationId)
          } catch {
            // 刷新失败：保留已流出的占位内容，仅跳过列表替换，不阻断后续滚动收尾
          }
          // 等待真实数据渲染完成后再滚动，避免在 DOM 更新前滚动导致位置偏移；
          // 使用"流式收尾"滚动：真实数据替换占位消息会重建整段 DOM，且 markstream 最终渲染
          //（高亮 / Mermaid / KaTeX 等）为异步完成，内容高度会在之后多次变化，需持续补滚到底部
          await nextTick()
          // 仍停留在该对话时再滚动到底部（等待期间可能已切换到其它对话）
          if (chatStore.activeConversationId === conversationId) {
            emitScrollBottomFinalize()
          }
        } else {
          // 用户已切走：标记需刷新，等切回时拉取，避免显示占位消息
          targetState.needRefreshAfterStream = true
        }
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
          attachmentUrls: attachmentUrls || []
        },
        state.conversationInAbortController.signal
      )) {
        const parsed = parseStreamEvent(rawEvent)
        const lastMessage = getLastAssistantMessage()
        if (!lastMessage) continue
        // 思考内容事件：追加到推理内容
        if (parsed.type === 'thinking') {
          lastMessage.reasoningContent += parsed.content
        } else if (parsed.type === 'text') {
          // 正文内容事件：追加到正文，正文首字到达即思考完成
          lastMessage.thinking = false
          lastMessage.content += parsed.content
        } else if (parsed.type === 'error') {
          // 错误事件：弹出错误提示并结束本次流（迭代器 finally 会主动断开连接）
          ElMessage.error(parsed.content)
          await finalizeStream({ aborted: false })
          return
        } else if (parsed.type === 'done') {
          // 流结束事件：done 为终止事件，主动结束消费，无需等待服务端关闭连接
          break
        } else {
          // ignore：未知事件直接跳过，不抛异常，避免流静默中断
          continue
        }
        // 首个 token 到达即关闭加载动画
        if (lastMessage.loading) {
          lastMessage.loading = false
        }
        // 仅当本流仍属于当前激活会话时才滚动到底部，
        // 避免切换会话后旧会话的流继续通过事件总线驱动 Main 滚动（节流 20ms）
        if (chatStore.activeConversationId === conversationId) {
          const now = Date.now()
          if (now - lastEmitScrollAt >= 20) {
            lastEmitScrollAt = now
            emitScrollBottom()
          }
        }
      }
      // 事件流消费完毕（done 事件或服务端关闭连接），自然完成收尾
      await finalizeStream({ aborted: false })
    } catch (error) {
      // 用户主动中止：静默退出，收尾由 store.stopStream 负责（消息保留已流出内容）
      if (state.conversationInAbortController?.signal.aborted) {
        return
      }
      // 网络/连接层错误：弹出错误提示并标记流结束（不刷新列表，保留已流出的内容）
      ElMessage.error(error?.message || '对话请求失败，请稍后重试')
      const lastMessage = getLastAssistantMessage()
      if (lastMessage) {
        lastMessage.streamFinal = true
        lastMessage.thinking = false
      }
      const targetState = chatStore.conversationStates[conversationId]
      if (targetState) {
        targetState.conversationInProgress = false
      }
      // 流提前结束但已流出部分内容：markstream 最终渲染仍可能异步增高内容，
      // 若用户当前仍在该对话且跟随底部，补一次稳健滚动，避免滚动条停在中间
      if (chatStore.activeConversationId === conversationId) {
        emitScrollBottomFinalize()
      }
    }
  }

  /** 停止当前对话的流式传输（中止 AbortController，消息立即标记为最终内容） */
  function stopStream() {
    chatStore.stopStream()
  }

  return { sendMessage, stopStream }
}
