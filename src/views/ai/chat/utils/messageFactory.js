/**
 * 消息对象工厂
 *
 * 职责：集中创建各类消息对象（用户、assistant 占位、系统消息、欢迎语），
 * 保证字段结构和默认值的一致性。
 */

/** 占位消息使用的临时 ID（负数，避免与后端真实 ID 冲突） */
const PLACEHOLDER_USER_ID = -1
const PLACEHOLDER_ASSISTANT_ID = -2
/** 系统消息使用的固定 ID */
const SYSTEM_MESSAGE_ID = 0

/** 欢迎语文本 */
const WELCOME_TEXT = '你好！我是 Lucky-AI 助手，有什么问题尽管问我，我会尽力为你解答。'

/**
 * 创建用户占位消息（发送时立即插入，等待流返回后由 getMessageList 刷新替换）
 * @param {string} content 用户输入内容
 * @param {string[]} attachmentUrls 附件 URL 数组
 * @returns {Object} 用户消息对象
 */
export function createUserPlaceholderMessage(content, attachmentUrls = []) {
  return {
    id: PLACEHOLDER_USER_ID,
    type: 'user',
    content,
    attachmentUrls,
    createTime: new Date()
  }
}

/**
 * 创建 assistant 占位消息（流返回前展示加载动画，首字到达后切换为 markstream-vue 流式渲染）
 * @returns {Object} assistant 消息对象
 */
export function createAssistantPlaceholderMessage() {
  return {
    id: PLACEHOLDER_ASSISTANT_ID,
    type: 'assistant',
    content: '',
    reasoningContent: '',
    loading: true,
    // 流式是否已结束（流结束时置为 true，通知 markstream-vue 渲染最终内容）
    streamFinal: false,
    createTime: new Date()
  }
}

/**
 * 创建系统消息（用于展示对话的 systemMessage 或欢迎语）
 * @param {string} content 系统消息内容
 * @returns {Object} 系统消息对象
 */
export function createSystemMessage(content) {
  return {
    id: SYSTEM_MESSAGE_ID,
    type: 'system',
    content,
    createTime: new Date()
  }
}

/**
 * 构建消息列表的兜底逻辑：
 * - 有真实消息时直接返回
 * - 无消息但有 systemMessage 时返回系统消息
 * - 都没有时返回欢迎语
 *
 * @param {Array} messageList 当前对话的消息列表
 * @param {string|null} systemMessage 当前对话的系统消息
 * @returns {Array} 最终展示的消息列表
 */
export function buildMessageListWithFallback(messageList, systemMessage) {
  if (messageList?.length > 0) {
    return messageList
  }
  if (systemMessage) {
    return [createSystemMessage(systemMessage)]
  }
  return [createSystemMessage(WELCOME_TEXT)]
}
