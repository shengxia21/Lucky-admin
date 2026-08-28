/**
 * AI 模型类型枚举
 */
export const AiModelType = {
  CHAT: '1', // 聊天
  IMAGE: '2', // 图像
  VOICE: '3', // 音频
  VIDEO: '4', // 视频
  EMBEDDING: '5', // 向量
  RERANK: '6' // 重排
}

/**
 * AI 图片生成状态枚举
 */
export const AiImageGenerateStatus = {
  IN_PROGRESS: '1', // 进行中
  SUCCESS: '2', // 已完成
  FAIL: '3' // 已失败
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
  { label: '928*1664', value: '928*1664' }
]
