import { sendChatStream } from '@/api/ai/chat/index'
import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import cache from '@/plugins/cache'

const useChatStore = defineStore('chat',{
  state: () => ({
    // 对话相关
    activeConversation: null,

    // 发送消息输入框相关（全局设置，不区分对话）
    enableThinking: cache.local.getJSON('chat_enableThinking') ?? false,
    enableSearch: cache.local.getJSON('chat_enableSearch') ?? false,
    activeModelId: cache.local.getJSON('chat_activeModelId') ?? null, // 当前选中的模型 ID
    isComposing: false,

    // 消息滚动回调相关
    scrollTopCallback: null,
    scrollBottomCallback: null,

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
    // 设置滚动到顶部回调
    setScrollTopCallback(callback) {
      this.scrollTopCallback = callback
    },
    // 调用滚动到顶部
    scrollToTop() {
      if (this.scrollTopCallback) {
        this.scrollTopCallback()
      }
    },
    // 设置滚动到底部回调
    setScrollBottomCallback(callback) {
      this.scrollBottomCallback = callback
    },
    // 调用滚动到底部
    scrollToBottom(isIgnore = false) {
      if (this.scrollBottomCallback) {
        this.scrollBottomCallback(isIgnore)
      }
    },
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
    /** 切换深度思考开关 */
    toggleEnableThinking() {
      this.enableThinking = !this.enableThinking
    },
    /** 切换联网搜索开关 */
    toggleEnableSearch() {
      this.enableSearch = !this.enableSearch
    },
    /** 设置当前选中的模型 ID */
    setActiveModelId(value) {
      this.activeModelId = value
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
    async sendMessage(content) {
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

      // 1.2 滚动到最下面
      this.scrollToBottom(true)
      // 1.3 开始动画（传入对话 ID，使动画始终操作对应缓存）
      this.startAnimation(conversationId)

      // 2. 发送 event stream 请求（使用记录的 conversationId，避免切换对话后发送到错误的目标）
      await sendChatStream(
        conversationId,
        content,
        this.enableThinking,
        this.enableSearch,
        this.activeModelId,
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
    // 开始动画
    startAnimation(conversationId) {
      // 获取该对话缓存的引用，动画直接操作缓存
      const getState = () => this.conversationStates[conversationId]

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
          updateLastMessageContent()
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
          updateLastMessageContent()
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
          updateLastMessageContent()
        }

        // 如果对话还在进行中或者还有文本未显示，继续动画
        if (state.conversationInProgress || remainingReasoningText.length > 0 || remainingText.length > 0) {
          requestAnimationFrame(animateResponseText)
        }
      }

      // 更新 assistant 消息（最后一条消息）的内容
      const updateLastMessageContent = () => {
        const state = getState()
        if (!state) return
        const lastMessage = state.messageList[state.messageList.length - 1]
        if (lastMessage && lastMessage.type === 'assistant') {
          lastMessage.content = state.receiveMessageDisplayedText
          lastMessage.reasoningContent = state.receiveMessageDisplayedReasoningText
          // 滚动到最下面
          this.scrollToBottom()
        }
      }

      // 开始动画响应文本
      animateResponseText()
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
