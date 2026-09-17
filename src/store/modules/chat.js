import { nextTick } from 'vue'
import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import { getMyChatMessageListByConversationId } from '@/api/ai/chat/message'
import { getMyChatConversationList } from '@/api/ai/chat/conversation'
import { optionSelect as getModelOptionSelect } from '@/api/ai/console/model'
import {
  buildMessageListWithFallback,
  buildMessageGroupMap,
  isPlaceholderMessage,
} from '@/views/ai/chat/utils/messageFactory'
import { groupByUpdateTime } from '@/views/ai/chat/utils/conversationGroup'
import { useChatScrollBus } from '@/views/ai/chat/composables/useChatScrollBus'
import { ModelType } from '@/enums/ai'

/**
 * 缓存的对话状态数量上限
 * 超过时按 LRU（最近最少使用）策略淘汰最久未访问的对话，并中止其进行中的流
 */
const MAX_CACHED_CONVERSATIONS = 20

// 滚动事件总线：切换对话、发送消息后通知 Main 滚动到底部
const { emitScrollBottom } = useChatScrollBus()

const useChatStore = defineStore('chat', {
  state: () => ({
    // 当前选中的对话
    activeConversation: null,

    // 对话列表（全集，侧边栏分组展示与搜索匹配均以此为准）
    conversationList: [],
    // 对话列表是否正在加载
    conversationListLoading: false,
    // 欢迎页是否正在创建新对话（防止创建期间重复触发发送）
    creatingConversation: false,

    // 每个对话的独立状态缓存，key 为 conversationId
    // 结构：{ messageList, messageListLoading, conversationInProgress, conversationInAbortController, prompt, uploadFiles, messageSelectMode, selectedMessageIds }
    conversationStates: {},

    // 对话访问顺序（LRU）：最旧在前，最新在后，用于淘汰策略
    conversationStateOrder: [],

    // 聊天模型下拉列表（进入聊天模块后仅请求一次，供欢迎页/对话页复用）
    modelOptions: [],
    // 聊天模型下拉列表是否已加载成功
    modelOptionsLoaded: false,
  }),

  getters: {
    /** 从 activeConversation 中派生当前对话 ID */
    activeConversationId: state => state.activeConversation?.id ?? null,

    /**
     * 当前对话的状态缓存对象
     */
    activeConversationState(state) {
      return state.activeConversationId
        ? state.conversationStates[state.activeConversationId]
        : null
    },

    /** 对话列表分组（置顶、今天、昨天、7天内、30天内、年-月）：纯函数派生，updateTime 变更后自动重新分组 */
    conversationGroups(state) {
      return groupByUpdateTime(state.conversationList)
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

    /** 纯消息列表（不含兜底） */
    activeMessageList() {
      return this.activeConversationState?.messageList || []
    },

    /** 消息编号 → 组编号映射（一组 = 用户消息 + 其助手回复，供消息删除勾选使用） */
    messageGroupMap() {
      return buildMessageGroupMap(this.messageList)
    },

    /**
     * 每条消息所属的组编号数组（下标与 messageList 一一对应）
     * 系统消息及未持久化的占位消息为 null（不参与分组与勾选）
     */
    messageGroupIds() {
      const groupMap = this.messageGroupMap
      const ids = []
      let lastUserId = null
      for (const item of this.messageList) {
        let groupId = null
        if (item.type === 'user' && item.id > 0) {
          groupId = item.id
          lastUserId = item.id
        } else if (item.type === 'assistant') {
          groupId = groupMap.get(item.id) ?? lastUserId
        }
        ids.push(groupId)
      }
      return ids
    },

    /** 全部组编号列表（每组即用户消息编号，去重，占位/系统消息不参与勾选） */
    activeMessageGroupIds() {
      return [...new Set(this.messageGroupIds.filter(id => id != null))]
    },

    /** 当前对话是否正在流式接收中 */
    conversationInProgress() {
      return this.activeConversationState?.conversationInProgress || false
    },

    /** 当前对话的输入框内容 */
    currentPrompt() {
      return this.activeConversationState?.prompt || ''
    },

    /** 当前对话是否处于消息勾选模式（批量删除） */
    messageSelectMode() {
      return this.activeConversationState?.messageSelectMode || false
    },

    /** 当前对话勾选的组编号列表（每组即用户消息编号） */
    selectedMessageIds() {
      return this.activeConversationState?.selectedMessageIds || []
    },
  },

  actions: {
    /**
     * 确保聊天模型下拉列表已加载
     *
     * 首次调用时请求接口并写入缓存，后续调用直接复用；
     * 请求失败时不置成功标记，下次调用会重新尝试
     */
    async ensureModelOptions() {
      if (this.modelOptionsLoaded) return
      const { data } = await getModelOptionSelect(ModelType.CHAT)
      this.modelOptions = data || []
      this.modelOptionsLoaded = true
    },

    /**
     * 获取对话列表并写入 state
     * 无任何对话时清空当前选中；返回最新列表供调用方按 id 定位
     * @returns {Array} 最新对话列表
     */
    async fetchConversationList() {
      try {
        this.conversationListLoading = true
        const { data } = await getMyChatConversationList()
        this.conversationList = data
        if (this.conversationList.length === 0) {
          this.clearActiveConversation()
        }
        return this.conversationList
      } finally {
        this.conversationListLoading = false
      }
    },

    /**
     * 选中对话：更新当前对话、无缓存时加载消息并滚动到底部
     * 流式期间切走的对话，其占位消息已由 update-message 事件就地补齐缓存，有缓存时不重新加载
     * @param {number|string} id 对话 ID
     */
    async selectConversation(id) {
      const conversation = this.conversationList.find(item => item.id === id)
      this.setActiveConversation(conversation)
      if (!this.conversationStates[id]) {
        await this.getMessageList()
      }
      // 等待 DOM 渲染完成后滚动到底部（有缓存时不走 API 请求，需主动等待渲染）
      await nextTick()
      emitScrollBottom(true)
    },

    /**
     * 开启新对话：仅取消选中当前对话以展示欢迎页（实际对话在首次发送消息时按需创建）
     * 保留原对话缓存与进行中的流：流式期间切走时流继续在后台执行，
     * 流结束时由 update-message 事件就地补齐缓存中的占位消息，切回后直接展示真实数据
     */
    startNewConversation() {
      if (this.activeConversationId == null) {
        ElMessage.success('已是最新对话')
        return
      }
      this.deactivateActiveConversation()
    },

    /**
     * 应用对话更新事件（流式期间由 useChatStream 调用）：
     * 就地更新对应对话的更新时间，conversationGroups 派生自动重新计算时间分组
     * @param {Object} update 对话更新负载：{ id, updateTime }
     */
    applyConversationUpdate({ id, updateTime }) {
      // 编号统一为字符串比较，兼容前后端类型差异
      const conversation = this.conversationList.find(item => String(item.id) === String(id))
      if (!conversation || !updateTime) return
      conversation.updateTime = updateTime
    },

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
        uploadFiles: [],
        // 消息勾选模式（批量删除）：用户/助手回复为一组，勾选状态按组联动
        messageSelectMode: false,
        // 勾选的组编号列表（每组即用户消息编号）
        selectedMessageIds: [],
      }
      this.conversationStateOrder.push(key)
      return this.conversationStates[key]
    },

    /** 设置当前对话的 prompt */
    setCurrentPrompt(value) {
      if (!this.activeConversationId) return
      this.getOrCreateConversationState(this.activeConversationId).prompt = value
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
     * 流结束时由 update-message 事件就地补齐缓存中的占位消息，切回后直接展示真实数据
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
     * 进入消息勾选模式（批量删除），可携带预选的组编号
     * @param {any} [groupUserId] 预选组编号（用户消息编号）
     */
    enterMessageSelectMode(groupUserId) {
      const state = this.getOrCreateConversationState(this.activeConversationId)
      state.messageSelectMode = true
      state.selectedMessageIds = groupUserId != null ? [groupUserId] : []
    },

    /** 退出消息勾选模式并清空勾选 */
    exitMessageSelectMode() {
      const state = this.activeConversationState
      if (!state) return
      state.messageSelectMode = false
      state.selectedMessageIds = []
    },

    /**
     * 切换指定组的勾选状态
     * @param {any} groupUserId 组编号（用户消息编号）
     */
    toggleMessageGroup(groupUserId) {
      const state = this.activeConversationState
      if (!state) return
      const index = state.selectedMessageIds.indexOf(groupUserId)
      if (index > -1) {
        state.selectedMessageIds.splice(index, 1)
      } else {
        state.selectedMessageIds.push(groupUserId)
      }
    },

    /**
     * 全选/清空所有组
     * @param {Array} groupIds 全部组编号列表（用户消息编号）
     * @param {boolean} selected true 全选，false 清空
     */
    setMessageGroupsSelected(groupIds, selected) {
      const state = this.activeConversationState
      if (!state) return
      state.selectedMessageIds = selected ? [...groupIds] : []
    },

    /**
     * 本地移除勾选组的消息并退出勾选模式
     * 一组 = 用户消息 + 其助手回复（reply_id 指向该用户消息；旧数据缺失 reply_id 时由组映射兜底）
     * @param {Map<any, any>} groupMap 消息编号 → 组编号映射
     */
    removeSelectedMessageGroups(groupMap) {
      const state = this.activeConversationState
      if (!state) return
      const ids = state.selectedMessageIds
      state.messageList = state.messageList.filter(m => {
        const group = groupMap.get(m.id)
        return group == null || !ids.includes(group)
      })
      state.messageSelectMode = false
      state.selectedMessageIds = []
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
      // 重新加载消息列表时重置勾选状态，避免残留上一轮的选中
      state.messageSelectMode = false
      state.selectedMessageIds = []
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
     * 同时将末尾 assistant 消息标记为最终内容（markstream-vue 据此结束增量渲染）
     *
     * 后端会在取消时把该轮次终结为 aborted（已生成内容一并落库），
     * 但连接已断推不回来，故此处本地标记状态用于即时反馈；
     * 刷新后由消息列表接口返回的 status 覆盖。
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
        // 注意：占位消息（负数 id）表示轮次从未开启，后端没有对应记录，可以直接移除；
        // 已有真实 id 说明助手占位行已落库（status=aborted），必须保留
        if (
          isPlaceholderMessage(lastMessage) &&
          !lastMessage.content &&
          !lastMessage.reasoningContent
        ) {
          state.messageList.splice(state.messageList.length - 1, 1)
        } else {
          lastMessage.status = 'aborted'
        }
      }
    },
  },
})

export default useChatStore
