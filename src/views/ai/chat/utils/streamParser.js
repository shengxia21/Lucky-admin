/**
 * SSE 流式响应解析器
 *
 * 职责：将 Spring AI 返回的 SSE 数据解析为统一的 { text, reasoningContent, error } 结构。
 *
 * 当后端响应格式变化时只需修改此文件。
 */

/**
 * 解析 Spring AI SSE 响应数据
 *
 * 响应结构说明：
 * - 正文：data.result.output.text
 * - 思考内容（因厂商而异）：
 *   - deepseek 等：data.result.output.reasoningContent
 *   - 阿里百炼：data.result.output.metadata.reasoningContent
 * - 错误事件（后端 onErrorResume 推送）：data.result.output.metadata.error=true，错误消息在 output.text
 *
 * @param {string} rawData SSE 事件的 data 字段（JSON 字符串）
 * @returns {{ text: string, reasoningContent: string, error: string|null }} 解析结果，error 非 null 表示后端推送了错误事件
 */
export function parseStreamChunk(rawData) {
  // try/catch 防止后端推送非 JSON（如 [DONE] 注释行）时抛异常导致流静默中断
  let data
  try {
    data = JSON.parse(rawData)
  } catch (e) {
    return { text: '', reasoningContent: '', error: null }
  }
  const output = data?.result?.output ?? {}
  const metadata = output.metadata ?? {}
  // 识别后端推送的错误事件
  if (metadata.error) {
    return { text: '', reasoningContent: '', error: output.text || 'AI 服务异常' }
  }
  return {
    text: output.text ?? '',
    reasoningContent: output.reasoningContent ?? metadata.reasoningContent ?? '',
    error: null
  }
}
