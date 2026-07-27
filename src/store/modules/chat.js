import { sendChatStream } from '@/api/ai/chat/index'
import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import { useChatScrollBus } from '@/views/ai/chat/composables/useChatScrollBus'
import { useTypewriter } from '@/views/ai/chat/composables/useTypewriter'

// 模块级单例：滚动事件总线 emit 与逐字动画引擎
// 这两个 API 不依赖 Vue 实例上下文，模块顶层调用安全
const { emitScrollBottom } = useChatScrollBus()
const typewriter = useTypewriter()

const useChatStore = defineStore('chat', {
  state: () => ({
    // 对话相关
    activeConversation: null,

    // 每个对话的独立状态缓存，key 为 conversationId
    conversationStates: {}
  }),
  getters: {
    // 从 activeConversation 中派生当前对话 ID
    activeConversationId: (state) => state.activeConversation?.id ?? null,
    // 消息列表（含 systemMessage 兜底）
    messageList: (state) => {
      const activeState = state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
      if (activeState?.messageList?.length > 0) {
        return activeState.messageList
      }
      // 没有消息时，如果有 systemMessage 则展示它
      if (state.activeConversation?.systemMessage) {
        return [
          {
            id: 0,
            type: 'system',
            content: state.activeConversation.systemMessage,
            createTime: new Date()
          }
        ]
      }
      // 没有消息也没有 systemMessage 时，返回欢迎语
      return [
        {
          id: 0,
          type: 'system',
          content: '你好！我是 Lucky-AI 助手，有什么问题尽管问我，我会尽力为你解答。',
          createTime: new Date()
        }
      ]
    },
    // 纯消息列表（不含 systemMessage 兜底），供 Header 计数使用
    activeMessageList: (state) => {
      const activeState = state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
      return activeState?.messageList || []
    },
    conversationInProgress: (state) => {
      const activeState = state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
      return activeState?.conversationInProgress || false
    },
    currentPrompt: (state) => {
      const activeState = state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
      return activeState?.prompt || ''
    },
    currentUploadFiles: (state) => {
      const activeState = state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
      return activeState?.uploadFiles || []
    }
  },
  actions: {
    /** 获取或创建对话的状态缓存 */
    getOrCreateConversationState(id) {
      if (!this.conversationStates[id]) {
        this.conversationStates[id] = {
          messageList: [],
          receiveMessageFullText: '',
          receiveMessageDisplayedText: '',
          receiveMessageFullReasoningText: '',
          receiveMessageDisplayedReasoningText: '',
          conversationInProgress: false,
          conversationInAbortController: null,
          prompt: '',
          uploadFiles: []
        }
      }
      return this.conversationStates[id]
    },
    /** 设置当前对话的 prompt */
    setCurrentPrompt(value) {
      if (!this.activeConversationId) return
      const state = this.getOrCreateConversationState(this.activeConversationId)
      state.prompt = value
    },
    /** 设置当前对话的 uploadFiles */
    setCurrentUploadFiles(files) {
      if (!this.activeConversationId) return
      const state = this.getOrCreateConversationState(this.activeConversationId)
      state.uploadFiles = files
    },
    // 设置选中的对话
    setActiveConversation(conversation) {
      this.activeConversation = conversation || null
    },
    // 清空选中的对话
    clearActiveConversation() {
      if (this.activeConversationId) {
        const state = this.conversationStates[this.activeConversationId]
        if (state?.conversationInAbortController) {
          state.conversationInAbortController.abort()
        }
        delete this.conversationStates[this.activeConversationId]
      }
      this.activeConversation = null
    },
    /** 移除指定对话的缓存状态 */
    removeConversationState(id) {
      if (this.conversationStates[id]) {
        if (this.conversationStates[id].conversationInAbortController) {
          this.conversationStates[id].conversationInAbortController.abort()
        }
        delete this.conversationStates[id]
      }
    },
    /** 清除所有对话的缓存状态 */
    clearAllConversationStates() {
      Object.keys(this.conversationStates).forEach(id => {
        const state = this.conversationStates[id]
        if (state.conversationInAbortController) {
          state.conversationInAbortController.abort()
        }
      })
      this.conversationStates = {}
    },
    // 删除消息列表中对应的消息
    deleteMessage(id) {
      const state = this.getOrCreateConversationState(this.activeConversationId)
      const index = state.messageList.findIndex((msg) => msg.id === id)
      if (index !== -1) {
        state.messageList.splice(index, 1)
      }
    },
    // 清空消息列表
    clearMessageList() {
      if (this.activeConversationId) {
        const state = this.conversationStates[this.activeConversationId]
        if (state) {
          state.messageList = []
        }
      }
    },
    // 获取消息列表
    async getMessageList() {
      if (this.activeConversationId === null) {
        return
      }
      const response = await getMyChatMessageListByConversationId(this.activeConversationId)
      // 保存到缓存
      const state = this.getOrCreateConversationState(this.activeConversationId)
      state.messageList = response.data
    },
    // 发送消息
    async sendMessage(content, enableThinking, enableSearch, modelId) {
      // 记录当前对话 ID，后续回调使用此 ID 操作对应缓存，不受对话切换影响
      const conversationId = this.activeConversationId
      const state = this.getOrCreateConversationState(conversationId)

      // 准备附件 URL 数组
      const attachmentUrls = [...state.uploadFiles]
      // 清空输入框和文件列表
      state.prompt = ''
      state.uploadFiles = []

      // 创建 AbortController 实例，以便中止请求
      state.conversationInAbortController = new AbortController()
      state.conversationInProgress = true

      // 重置接收消息状态
      state.receiveMessageFullText = ''
      state.receiveMessageDisplayedText = ''
      state.receiveMessageFullReasoningText = ''
      state.receiveMessageDisplayedReasoningText = ''

      // 1.1 先添加两个假数据，等 stream 返回再替换
      state.messageList.push({
        type: 'user',
        content: content,
        attachmentUrls: attachmentUrls || [],
        createTime: new Date()
      })
      state.messageList.push({
        type: 'assistant',
        content: '思考中...',
        reasoningContent: '',
        createTime: new Date()
      })

      // 1.2 滚动到最下面（通过事件总线通知 Main 内的 useChatScroll）
      emitScrollBottom(true)
      // 1.3 开始动画（动画引擎通过 getState 始终操作对应对话缓存）
      typewriter.startAnimation(() => this.conversationStates[conversationId])

      // 2. 发送 event stream 请求（使用记录的 conversationId，避免切换对话后发送到错误的目标）
      await sendChatStream(
        conversationId,
        content,
        enableThinking,
        enableSearch,
        modelId,
        attachmentUrls,
        state.conversationInAbortController,
        async (response) => {
          const { content, reasoningContent } = JSON.parse(response.data)
          // 始终写入该对话的缓存
          const targetState = this.conversationStates[conversationId]
          if (!targetState) return

          // 处理思考内容
          if (reasoningContent) {
            targetState.receiveMessageFullReasoningText = targetState.receiveMessageFullReasoningText + reasoningContent
          }
          // 处理输出内容
          if (content) {
            targetState.receiveMessageFullText = targetState.receiveMessageFullText + content
          }
        },
        (error) => {
          // 停止该对话的流式传输
          const targetState = this.conversationStates[conversationId]
          if (targetState) {
            targetState.conversationInProgress = false
          }
          // 需要抛出异常，禁止 fetchEventSource 重试
          throw error
        },
        () => {
          // 流式传输完成，标记该对话结束
          const targetState = this.conversationStates[conversationId]
          if (targetState) {
            targetState.conversationInProgress = false
          }
        }
      )
    },
    // 停止流式对话
    stopStream() {
      if (this.activeConversationId) {
        const state = this.conversationStates[this.activeConversationId]
        if (state) {
          if (state.conversationInAbortController) {
            state.conversationInAbortController.abort()
          }
          state.conversationInProgress = false
        }
      }
    }
  }
})

export default useChatStore
