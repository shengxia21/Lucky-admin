/**
 * AI 场景标识
 * <p>
 * 与后端 com.lucky.ai.api.AiScenes 保持一致；场景允许在路由管理中自定义扩展，
 * 这里只收敛平台预置键，避免页面里出现裸字符串。
 */
export const AI_SCENE_CHAT = 'chat';
export const AI_SCENE_RAG = 'rag';
export const AI_SCENE_TEST = 'test';

/**
 * SSE 事件名
 * <p>
 * 与后端 com.lucky.common.ai.event.SseEvents 保持一致。流式接口按名字分发，
 * 改名必须两侧同步，否则前端会把未知事件统统当作 message 处理。
 */
export const AI_SSE_START = 'start';
export const AI_SSE_TOOL = 'tool';
export const AI_SSE_MESSAGE = 'message';
export const AI_SSE_REFERENCES = 'references';
export const AI_SSE_DONE = 'done';
export const AI_SSE_ERROR = 'error';

/**
 * 工具调用过程事件类型
 * <p>
 * 与后端 com.lucky.common.ai.event.ToolEventTypes 保持一致，
 * 作为 tool 事件 payload.type 下发，决定「调用工具 / 返回结果 / 转人工审批」的展示。
 */
export const AI_TOOL_EVENT_CALL = 'call';
export const AI_TOOL_EVENT_RESULT = 'result';
export const AI_TOOL_EVENT_APPROVAL = 'approval';

/**
 * 工具调用过程事件类型，由上面的常量派生，避免两处维护
 */
export type AiToolEventType =
  | typeof AI_TOOL_EVENT_CALL
  | typeof AI_TOOL_EVENT_RESULT
  | typeof AI_TOOL_EVENT_APPROVAL;
