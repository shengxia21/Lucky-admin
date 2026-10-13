/**
 * 模型类型枚举（对齐后端 ModelType 枚举）
 */
export const ModelType = {
  CHAT: '1', // 聊天
  IMAGE: '2', // 图像
  VOICE: '3', // 音频
  VIDEO: '4', // 视频
  EMBEDDING: '5', // 向量
  RERANK: '6', // 重排
}

/**
 * 聊天消息类型枚举（对齐后端 MessageType 枚举）
 */
export const ChatMessageType = {
  USER: 'user', // 用户消息
  ASSISTANT: 'assistant', // 助手消息
  SYSTEM: 'system', // 系统消息
}

/**
 * 消息流状态枚举（对齐后端 FlowStatus 枚举）
 */
export const FlowStatus = {
  COMPLETED: 'completed', // 已完成
  FAILED: 'failed', // 已失败
  ABORTED: 'aborted', // 已中断
}

/**
 * 流式会话收尾原因枚举（前端本地语义，error 表示网络/连接层错误）
 */
export const StreamFinishReason = {
  COMPLETED: 'completed', // 流自然结束
  ERROR: 'error', // 网络/连接层错误
  ABORTED: 'aborted', // 用户主动停止
}

/**
 * SSE 流式响应事件类型枚举（对齐后端 SseEventType 枚举，ignore 为前端本地语义）
 */
export const SseEventType = {
  THINKING: 'thinking', // 思考内容增量
  TEXT: 'text', // 正文内容增量
  ERROR: 'error', // 错误
  DONE: 'done', // 流结束
  UPDATE_CONVERSATION: 'update-conversation', // 对话更新
  UPDATE_MESSAGE: 'update-message', // 消息更新
  IGNORE: 'ignore', // 未知事件，忽略
}

/**
 * 图片生成状态枚举（对齐后端 GenerateStatus 枚举）
 */
export const GenerateStatus = {
  IN_PROGRESS: '1', // 进行中
  SUCCESS: '2', // 已完成
  FAIL: '3', // 已失败
}

/**
 * 图片分辨率选项（覆盖大多数模型的尺寸范围）
 */
export const modelSize = [
  { label: '1280*1280', value: '1280*1280' },
  { label: '1024*1024', value: '1024*1024' },
  { label: '800*1200', value: '800*1200' },
  { label: '1200*800', value: '1200*800' },
  { label: '960*1280', value: '960*1280' },
  { label: '1280*960', value: '1280*960' },
  { label: '720*1280', value: '720*1280' },
  { label: '1280*720', value: '1280*720' },
  { label: '1344*576', value: '1344*576' },
  { label: '1104*1472', value: '1104*1472' },
  { label: '1472*1104', value: '1472*1104' },
  { label: '960*1696', value: '960*1696' },
  { label: '1696*960', value: '1696*960' },
  { label: '1664*928', value: '1664*928' },
  { label: '1472*1140', value: '1472*1140' },
  { label: '1328*1328', value: '1328*1328' },
  { label: '1140*1472', value: '1140*1472' },
  { label: '928*1664', value: '928*1664' },
]
