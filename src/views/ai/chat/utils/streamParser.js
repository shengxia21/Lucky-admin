/**
 * SSE 流式响应解析器
 *
 * 职责：将 Spring AI 返回的 SSE 数据解析为统一的 { text, reasoningContent } 结构。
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
 *
 * @param {string} rawData SSE 事件的 data 字段（JSON 字符串）
 * @returns {{ text: string, reasoningContent: string }} 解析后的文本与思考内容
 */
export function parseStreamChunk(rawData) {
  const data = JSON.parse(rawData)
  const output = data?.result?.output ?? {}
  return {
    text: output.text ?? '',
    reasoningContent: output.reasoningContent ?? output.metadata?.reasoningContent ?? ''
  }
}
