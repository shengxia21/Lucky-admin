import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import { buildMessageListWithFallback } from '@/views/ai/chat/utils/messageFactory'

const useChatStore = defineStore('chat', {
  state: () => ({
    // 当前选中的对话
    activeConversation: null,

    // 每个对话的独立状态缓存，key 为 conversationId
    // 结构：{ messageList, conversationInProgress, conversationInAbortController, prompt, uploadFiles }
    conversationStates: {}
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
     * 消息列表（含 systemMessage / 欢迎语兜底）
     * 兜底逻辑已提取至 messageFactory.buildMessageListWithFallback
     */
    messageList(state) {
      return buildMessageListWithFallback(
        this.activeConversationState?.messageList,
        state.activeConversation?.systemMessage
      )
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
     * 获取或创建对话的状态缓存
     * @param {number|string} id 对话 ID
     * @returns {Object} 对话状态对象
     */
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
     * 移除指定对话的缓存状态
     * 中止进行中的流后删除缓存
     * @param {number|string} id 对话 ID
     */
    removeConversationState(id) {
      const state = this.conversationStates[id]
      if (!state) return
      if (state.conversationInAbortController) {
        state.conversationInAbortController.abort()
      }
      delete this.conversationStates[id]
    },

    /**
     * 清除所有对话的缓存状态
     * 逐一中止进行中的流后清空缓存
     */
    clearAllConversationStates() {
      Object.keys(this.conversationStates).forEach((id) => {
        const state = this.conversationStates[id]
        if (state.conversationInAbortController) {
          state.conversationInAbortController.abort()
        }
      })
      this.conversationStates = {}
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
     * 从 API 获取当前对话的消息列表并写入缓存
     * 流式传输自然完成后调用，用真实数据替换占位消息
     */
    async getMessageList() {
      if (this.activeConversationId === null) return
      const response = await getMyChatMessageListByConversationId(this.activeConversationId)
      const state = this.getOrCreateConversationState(this.activeConversationId)
      state.messageList = response.data
    },

    /**
     * 停止当前对话的流式传输
     * 中止 AbortController 并关闭进行中状态
     * （打字机动画会检测到中止信号后立即补齐剩余文本并停止）
     */
    stopStream() {
      const state = this.activeConversationState
      if (!state) return
      if (state.conversationInAbortController) {
        state.conversationInAbortController.abort()
      }
      state.conversationInProgress = false
    }
  }
})

export default useChatStore
