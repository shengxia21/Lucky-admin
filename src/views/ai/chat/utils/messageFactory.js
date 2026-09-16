/**
 * 消息对象工厂
 *
 * 职责：集中创建各类消息对象（用户、assistant 占位、系统消息），
 * 保证字段结构和默认值的一致性。
 */

/** 占位消息使用的临时 ID（负数，避免与后端真实 ID 冲突） */
const PLACEHOLDER_USER_ID = -1
const PLACEHOLDER_ASSISTANT_ID = -2
/** 系统消息使用的固定 ID */
const SYSTEM_MESSAGE_ID = 0

/** 占位消息本地 key 自增序列（与后端无关，保证 v-for 的 key 在补齐真实 ID 前后保持稳定） */
let localKeySeed = 0

/**
 * 判断消息是否为占位消息（尚未被后端持久化，临时 ID 为负数）
 * @param {Object} message 消息对象
 * @returns {boolean} 是否为占位消息
 */
export function isPlaceholderMessage(message) {
  return message?.id != null && message.id < 0
}

/**
 * 创建用户占位消息（发送时立即插入，流开始时由 update(role=user) 事件携带的元数据就地补齐真实 ID 与时间）
 * @param {string} content 用户输入内容
 * @param {string[]} attachmentUrls 附件 URL 数组
 * @returns {Object} 用户消息对象
 */
export function createUserPlaceholderMessage(content, attachmentUrls = []) {
  return {
    id: PLACEHOLDER_USER_ID,
    // 本地稳定 key：补齐真实 ID 后 key 不变，避免 v-for 因 key 变化重建 DOM
    localKey: `local-${++localKeySeed}`,
    type: 'user',
    content,
    attachmentUrls,
    createTime: new Date(),
  }
}

/**
 * 创建 assistant 占位消息（流返回前展示加载动画，首字到达后切换为 markstream-vue 流式渲染，
 * 流结束时由 update(role=assistant) 事件携带的元数据就地补齐真实 ID 与时间）
 * @returns {Object} assistant 消息对象
 */
export function createAssistantPlaceholderMessage() {
  return {
    id: PLACEHOLDER_ASSISTANT_ID,
    // 本地稳定 key：补齐真实 ID 后 key 不变，避免 v-for 因 key 变化重建 DOM
    localKey: `local-${++localKeySeed}`,
    type: 'assistant',
    content: '',
    reasoningContent: '',
    loading: true,
    // 是否仍在思考中（流式期间为 true，正文首字到达 / 流结束时置为 false）
    thinking: true,
    // 流式是否已结束（流结束时置为 true，通知 markstream-vue 渲染最终内容）
    streamFinal: false,
    createTime: new Date(),
  }
}

/**
 * 创建系统消息（用于展示对话的 persona）
 * @param {string} content 系统消息内容
 * @returns {Object} 系统消息对象
 */
export function createSystemMessage(content) {
  return {
    id: SYSTEM_MESSAGE_ID,
    type: 'system',
    content,
    createTime: new Date(),
  }
}

/**
 * 构建消息列表的兜底逻辑：
 * - 有真实消息时直接返回
 * - 无消息但有 persona 时返回系统消息
 * - 都没有时返回空数组
 *
 * @param {Array} messageList 当前对话的消息列表
 * @param {string|null} persona 当前对话的角色设定
 * @returns {Array} 最终展示的消息列表
 */
export function buildMessageListWithFallback(messageList, persona) {
  if (messageList?.length > 0) {
    return messageList
  }
  if (persona) {
    return [createSystemMessage(persona)]
  }
  return []
}

/**
 * 依据 update 事件负载就地补齐对应角色的占位消息：
 * 仅写入真实 ID、创建时间及模型 token 等元数据，不改动已流式渲染的内容。
 * 占位消息对象本身保持同一引用（配合 localKey 稳定 key），DOM 不重建，
 * 避免全量替换列表导致的渲染闪烁与滚动跳动。
 *
 * 事件以 role 区分 user / assistant，分两次到达（t0 用户、tN 助手）；
 * 按 role 从末尾向前匹配最近的、尚未补齐（仍为占位）的对应角色消息，
 * 不依赖固定的末尾位置，容错性更好。
 *
 * @param {Array} messageList 当前对话的消息列表
 * @param {Object} update update 事件负载：{ role: 'user'|'assistant', id, replyId?, createTime, provider?, model?, promptTokens?, completionTokens?, totalTokens? }
 */
export function applyMessageUpdate(messageList, update) {
  if (!Array.isArray(messageList) || !update || !update.role) return
  const targetType = update.role
  // 从末尾向前找最近的、尚未补齐的对应角色占位消息
  for (let i = messageList.length - 1; i >= 0; i--) {
    const m = messageList[i]
    if (m?.type === targetType && isPlaceholderMessage(m)) {
      m.id = update.id
      m.createTime = update.createTime
      // 模型与 token 信息仅在字段存在时写入（错误场景下可能只含用户消息）
      if (targetType === 'assistant') {
        if (update.replyId != null) m.replyId = update.replyId
        if (update.provider != null) m.provider = update.provider
        if (update.model != null) m.model = update.model
        if (update.promptTokens != null) m.promptTokens = update.promptTokens
        if (update.completionTokens != null) m.completionTokens = update.completionTokens
        if (update.totalTokens != null) m.totalTokens = update.totalTokens
      }
      break
    }
  }
}

/**
 * 构建 消息编号 → 组编号（用户消息编号） 映射：
 * 用户/助手回复为一组，一组仅一个勾选项，勾选状态按组联动。
 * - 用户消息：组编号为自身编号
 * - 助手消息：优先取 replyId（后端回复关系）；旧数据缺失时回退为列表中其前面最近的用户消息编号
 *
 * @param {Array} messageList 消息列表
 * @returns {Map<any, any>} 消息编号 → 组编号（用户消息编号）
 */
export function buildMessageGroupMap(messageList) {
  const map = new Map()
  let lastUserId = null
  for (const m of messageList || []) {
    if (m.type === 'user') {
      if (m.id > 0) {
        map.set(m.id, m.id)
        lastUserId = m.id
      }
    } else if (m.type === 'assistant') {
      const groupId = m.replyId != null && m.replyId > 0 ? m.replyId : lastUserId
      if (groupId != null) map.set(m.id, groupId)
    }
  }
  return map
}
