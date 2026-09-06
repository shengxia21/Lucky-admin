import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import { buildMessageListWithFallback, isPlaceholderMessage } from '@/views/ai/chat/utils/messageFactory'

/**
 * 缓存的对话状态数量上限
 * 超过时按 LRU（最近最少使用）策略淘汰最久未访问的对话，并中止其进行中的流
 */
const MAX_CACHED_CONVERSATIONS = 20

const useChatStore = defineStore('chat', {
  state: () => ({
    // 当前选中的对话
    activeConversation: null,

    // 每个对话的独立状态缓存，key 为 conversationId
    // 结构：{ messageList, messageListLoading, conversationInProgress, conversationInAbortController, prompt, uploadFiles }
    conversationStates: {},

    // 对话访问顺序（LRU）：最旧在前，最新在后，用于淘汰策略
    conversationStateOrder: []
  }),

  getters: {
    /** 从 activeConversation 中派生当前对话 ID */
    activeConversationId: (state) => state.activeConversation?.id ?? null,

    /**
     * 当前对话的状态缓存对象
     */
    activeConversationState(state) {
      return state.activeConversationId ? state.conversationStates[state.activeConversationId] : null
    },

    /**
     * 消息列表（含 persona 兜底）
     * 无缓存或正在加载且当前无内容时返回空数组，避免加载完成前 persona 闪烁；
     * 其余情况交由 messageFactory.buildMessageListWithFallback 处理
     */
    messageList(state) {
      const convState = this.activeConversationState
      if (!convState || (convState.messageListLoading && convState.messageList.length === 0)) {
        return []
      }
      return buildMessageListWithFallback(convState.messageList, state.activeConversation?.persona)
    },

    /** 纯消息列表（不含兜底），供 Header 计数使用 */
    activeMessageList() {
      return this.activeConversationState?.messageList || []
    },

    /** 当前对话是否正在流式接收中 */
    conversationInProgress() {
      return this.activeConversationState?.conversationInProgress || false
    },

    /** 当前对话的输入框内容 */
    currentPrompt() {
      return this.activeConversationState?.prompt || ''
    },

    /** 当前对话的附件文件列表 */
    currentUploadFiles() {
      return this.activeConversationState?.uploadFiles || []
    }
  },

  actions: {
    /**
     * 获取或创建对话的状态缓存（带 LRU 淘汰）
     *
     * - 已存在：将该对话移到 LRU 末尾（标记为最近访问）
     * - 新建：若缓存数量达到上限，淘汰最久未访问的对话（中止其进行中的流后删除缓存）
     *
     * @param {number|string} id 对话 ID
     * @returns {Object} 对话状态对象
     */
    getOrCreateConversationState(id) {
      const key = String(id)
      if (this.conversationStates[key]) {
        // 已存在：移到 LRU 末尾
        const idx = this.conversationStateOrder.indexOf(key)
        if (idx >= 0) {
          this.conversationStateOrder.splice(idx, 1)
        }
        this.conversationStateOrder.push(key)
        return this.conversationStates[key]
      }
      // 新建：超过上限时淘汰最久未访问的对话
      while (this.conversationStateOrder.length >= MAX_CACHED_CONVERSATIONS) {
        const evictKey = this.conversationStateOrder.shift()
        const evictState = this.conversationStates[evictKey]
        if (evictState?.conversationInAbortController) {
          evictState.conversationInAbortController.abort()
        }
        delete this.conversationStates[evictKey]
      }
      this.conversationStates[key] = {
        messageList: [],
        // 消息列表是否正在加载（加载完成前 messageList getter 返回空数组，避免 persona 闪烁）
        messageListLoading: false,
        conversationInProgress: false,
        conversationInAbortController: null,
        prompt: '',
        uploadFiles: []
      }
      this.conversationStateOrder.push(key)
      return this.conversationStates[key]
    },

    /** 设置当前对话的 prompt */
    setCurrentPrompt(value) {
      if (!this.activeConversationId) return
      this.getOrCreateConversationState(this.activeConversationId).prompt = value
    },

    /** 设置当前对话的 uploadFiles */
    setCurrentUploadFiles(files) {
      if (!this.activeConversationId) return
      this.getOrCreateConversationState(this.activeConversationId).uploadFiles = files
    },

    /** 设置选中的对话 */
    setActiveConversation(conversation) {
      this.activeConversation = conversation || null
    },

    /**
     * 清空当前选中的对话
     * 同时中止进行中的流并移除对应缓存
     */
    clearActiveConversation() {
      if (this.activeConversationId) {
        this.removeConversationState(this.activeConversationId)
      }
      this.activeConversation = null
    },

    /**
     * 仅取消选中当前对话（展示欢迎页），保留对话缓存与进行中的流
     * 用于"开启新对话"等场景：流式期间切走时，流继续在后台执行，
     * 流结束时由 meta 事件就地补齐缓存中的占位消息，切回后直接展示真实数据
     */
    deactivateActiveConversation() {
      this.activeConversation = null
    },

    /**
     * 移除指定对话的缓存状态
     * 中止进行中的流后删除缓存，并从 LRU 顺序中移除
     * @param {number|string} id 对话 ID
     */
    removeConversationState(id) {
      const key = String(id)
      const state = this.conversationStates[key]
      if (!state) return
      if (state.conversationInAbortController) {
        state.conversationInAbortController.abort()
      }
      delete this.conversationStates[key]
      const idx = this.conversationStateOrder.indexOf(key)
      if (idx >= 0) {
        this.conversationStateOrder.splice(idx, 1)
      }
    },

    /**
     * 清除所有对话的缓存状态
     * 逐一中止进行中的流后清空缓存与 LRU 顺序
     */
    clearAllConversationStates() {
      Object.keys(this.conversationStates).forEach((id) => {
        const state = this.conversationStates[id]
        if (state.conversationInAbortController) {
          state.conversationInAbortController.abort()
        }
      })
      this.conversationStates = {}
      this.conversationStateOrder = []
    },

    /**
     * 删除消息列表中指定 ID 的消息
     * @param {number} id 消息 ID
     */
    deleteMessage(id) {
      const state = this.getOrCreateConversationState(this.activeConversationId)
      const index = state.messageList.findIndex((msg) => msg.id === id)
      if (index !== -1) {
        state.messageList.splice(index, 1)
      }
    },

    /** 清空当前对话的消息列表 */
    clearMessageList() {
      const state = this.activeConversationState
      if (state) {
        state.messageList = []
      }
    },

    /**
     * 获取指定（或当前）对话的消息列表并写入缓存
     * 用于首次加载对话 / 切换对话 / 网络异常兜底刷新等场景
     * @param {number|string} [id] 对话 ID；缺省时使用当前选中对话
     */
    async getMessageList(id) {
      const key = id ?? this.activeConversationId
      if (key == null) return
      const state = this.getOrCreateConversationState(key)
      // 标记加载中：加载完成前 messageList getter 返回空数组，避免 persona 闪烁
      state.messageListLoading = true
      try {
        const response = await getMyChatMessageListByConversationId(key)
        state.messageList = response.data
      } finally {
        state.messageListLoading = false
      }
    },

    /**
     * 停止当前对话的流式传输
     * 中止 AbortController 并关闭进行中状态，
     * 同时将末尾 assistant 占位消息标记为最终内容（markstream-vue 据此结束增量渲染）
     */
    stopStream() {
      const state = this.activeConversationState
      if (!state) return
      if (state.conversationInAbortController) {
        state.conversationInAbortController.abort()
      }
      state.conversationInProgress = false
      const lastMessage = state.messageList[state.messageList.length - 1]
      if (lastMessage && lastMessage.type === 'assistant') {
        lastMessage.streamFinal = true
        lastMessage.thinking = false
        lastMessage.loading = false
        // 首字未到达即被中止：移除完全空的 assistant 占位消息，避免残留空气泡
        if (isPlaceholderMessage(lastMessage) && !lastMessage.content && !lastMessage.reasoningContent) {
          state.messageList.splice(state.messageList.length - 1, 1)
        }
      }
    }
  }
})

export default useChatStore
