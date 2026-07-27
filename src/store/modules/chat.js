import { sendChatStream } from '@/api/ai/chat/index'
import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import { useChatScrollBus } from '@/views/ai/chat/composables/useChatScrollBus'
// 模块级单例：滚动事件总线 emit
// 该 API 不依赖 Vue 实例上下文，模块顶层调用安全
const { emitScrollBottom } = useChatScrollBus()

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

      // 1.1 先添加两个假数据，等 stream 返回再替换
      state.messageList.push({
        id: -1,
        type: 'user',
        content: content,
        attachmentUrls: attachmentUrls || [],
        createTime: new Date()
      })
      state.messageList.push({
        id: -2,
        type: 'assistant',
        content: '',
        reasoningContent: '',
        loading: true,
        createTime: new Date()
      })

      // 1.2 滚动到最下面（通过事件总线通知 Main 内的 useChatScroll）
      emitScrollBottom(true)

      // 1.3 启动逐字动画
      // 设计：不再把“已接收/已显示”文本存为 store 字段，改用闭包局部缓冲。
      // pending* 表示已收到但尚未显示的内容，displayed* 表示已写入消息的内容。
      // 动画每帧把 pending 中未显示部分按自适应步长揭示到消息对象（本身响应式），
      // 既避免额外响应式字段，又保证打字机平滑效果；且只有积压清空后才把
      // conversationInProgress 置 false，消除“状态已完成但仍在打字”的不一致。
      let pendingText = ''
      let pendingReasoning = ''
      let displayedText = ''
      let displayedReasoning = ''
      let streamDone = false
      const getLastMessage = () => state.messageList[state.messageList.length - 1]

      const tick = () => {
        // 对话已被中止（停止/删除）：直接补齐剩余文本并结束
        if (state.conversationInAbortController?.signal.aborted) {
          displayedText = pendingText
          displayedReasoning = pendingReasoning
        } else {
          // 思考内容优先展示，完成后再展示正文
          if (displayedReasoning.length < pendingReasoning.length) {
            const size = Math.max(1, Math.ceil((pendingReasoning.length - displayedReasoning.length) / 60))
            displayedReasoning = pendingReasoning.slice(0, displayedReasoning.length + size)
          } else if (displayedText.length < pendingText.length) {
            const size = Math.max(1, Math.ceil((pendingText.length - displayedText.length) / 60))
            displayedText = pendingText.slice(0, displayedText.length + size)
          }
        }

        // 把已揭示文本写入末尾 assistant 消息
        const lastMessage = getLastMessage()
        if (lastMessage && lastMessage.type === 'assistant') {
          // 首个正文 token 到达即关闭加载动画，切换到打字展示
          if (displayedText.length > 0 || displayedReasoning.length > 0) {
            lastMessage.loading = false
          }
          lastMessage.content = displayedText
          lastMessage.reasoningContent = displayedReasoning
          emitScrollBottom()
        }

        // 结束条件：流已结束（自然完成或被中止）且积压文本已全部显示
        const hasPending = displayedReasoning.length < pendingReasoning.length || displayedText.length < pendingText.length
        const aborted = state.conversationInAbortController?.signal.aborted
        const finished = (streamDone || aborted) && !hasPending
        if (finished) {
          state.conversationInProgress = false
          // 仅自然完成时刷新列表；被中止/出错时保持已打字内容，避免消息对象被替换导致闪烁
          if (streamDone && !aborted) {
            this.getMessageList()
          }
        } else {
          requestAnimationFrame(tick)
        }
      }
      requestAnimationFrame(tick)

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
          // 解析 Spring AI 响应：正文在 result.output.text；思考内容位置因厂商而异：
          // - deepseek 等直接在 result.output.reasoningContent
          // - 阿里百炼 在 result.output.metadata.reasoningContent
          const data = JSON.parse(response.data)
          const output = data?.result?.output ?? {}
          const text = output.text ?? ''
          const reasoningContent = output.reasoningContent ?? output.metadata?.reasoningContent ?? ''
          // 累积到闭包缓冲（不再写入 store 字段），由动画负责逐字揭示
          if (reasoningContent) pendingReasoning += reasoningContent
          if (text) pendingText += text
        },
        (error) => {
          // 标记流结束（动画会在积压清空后停止并刷新列表）
          streamDone = true
          const targetState = this.conversationStates[conversationId]
          if (targetState) {
            targetState.conversationInProgress = false
          }
          // 需要抛出异常，禁止 fetchEventSource 重试
          throw error
        },
        async () => {
          // 流式传输完成：仅标记流结束，动画清空积压后再统一拉取列表，
          // 保证“状态已完成 == 屏幕上已停止打字”，消除流结束后仍有尾巴动画的问题
          streamDone = true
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
