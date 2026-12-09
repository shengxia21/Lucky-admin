import type { AgentToolPayload } from '@/api/ai/agent/types';
import type { RetrievedChunk } from '@/api/ai/knowledge/types';

/**
 * 对话页消息，三种对话方式共用
 * <p>
 * references 只在使用知识库问答时出现，tools 只在智能体对话时出现，
 * 渲染时按各自是否有内容决定，不依赖当前选中的对话方式，切换方式后历史消息仍能正确展示。
 */
export interface ChatUiMessage {
  role: 'user' | 'assistant';
  content: string;
  tools: AgentToolPayload[];
  references: RetrievedChunk[];
}

interface ChatStreamOptions {
  /** 贴底滚动：由会话组件按「用户是否在底部附近」决定是否真正跟随 */
  scrollToBottom: () => void;
}

/**
 * 对话流式编排
 * <p>
 * 三种对话方式（通用对话 / 知识库问答 / 智能体）的请求与事件不同，但「追加提问 → 增量落盘 →
 * 结束或失败 → 中断」这套流程完全相同。这里集中收口，避免三份实现各写一套后行为漂移：
 * 增量按帧合并（每个 token 触发一次渲染会在长回答时卡顿）、贴底跟随、卸载时中断连接。
 */
export function useChatStream({ scrollToBottom }: ChatStreamOptions) {
  const messages = ref<ChatUiMessage[]>([]);
  const streaming = ref(false);
  const lastTrace = ref('');
  const lastElapsed = ref(0);

  let controller: AbortController | null = null;
  let rafId: number | null = null;
  let pendingChunk = '';
  /** 当前流式输出的助手消息下标，用于把增量写回正确的气泡 */
  let streamingIndex: number | null = null;

  const currentMessage = () => (streamingIndex === null ? null : messages.value[streamingIndex]);

  const flushChunk = () => {
    rafId = null;
    const target = currentMessage();
    if (!target || !pendingChunk) {
      return;
    }
    target.content += pendingChunk;
    pendingChunk = '';
    scrollToBottom();
  };

  /** 追加增量并按帧合并，避免每个 token 触发一次渲染 */
  const appendChunk = (chunk: string) => {
    if (!chunk) {
      return;
    }
    pendingChunk += chunk;
    if (rafId === null) {
      rafId = requestAnimationFrame(flushChunk);
    }
  };

  /** 立即落盘未刷新的增量（结束 / 停止 / 异常时调用） */
  const flushChunkNow = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const target = currentMessage();
    if (target && pendingChunk) {
      target.content += pendingChunk;
    }
    pendingChunk = '';
  };

  /**
   * 开始一轮提问：追加用户消息与占位的助手消息，返回中断信号与开始时间
   * <p>
   * 占位消息内容为空，组装请求历史时会被过滤掉，不会把空助手消息发给后端。
   */
  const beginRound = (text: string) => {
    messages.value.push({ role: 'user', content: text, tools: [], references: [] });
    streamingIndex = messages.value.push({ role: 'assistant', content: '', tools: [], references: [] }) - 1;
    streaming.value = true;
    lastTrace.value = '';
    lastElapsed.value = 0;
    controller = new AbortController();
    scrollToBottom();
    return { signal: controller.signal, startAt: Date.now() };
  };

  /** 知识库问答的引用分片，先于正文下发 */
  const setReferences = (chunks: RetrievedChunk[]) => {
    const target = currentMessage();
    if (target) {
      target.references = chunks;
    }
  };

  /** 智能体的工具调用过程，一次调用对应一条 */
  const pushToolStep = (step: AgentToolPayload) => {
    currentMessage()?.tools.push(step);
  };

  const resetStreaming = () => {
    streaming.value = false;
    controller = null;
    streamingIndex = null;
  };

  /** 正常结束：落盘剩余增量并记录链路与耗时 */
  const finish = (traceId?: string, elapsedMs?: number) => {
    flushChunkNow();
    lastTrace.value = traceId || '';
    lastElapsed.value = elapsedMs ?? 0;
    resetStreaming();
    scrollToBottom();
  };

  /** 失败：保留已生成内容，在末尾补一条失败原因，避免用户以为回答完整 */
  const fail = (action: string, message: string) => {
    flushChunkNow();
    const target = currentMessage();
    if (target) {
      target.content += `${target.content ? '\n\n' : ''}[${action}] ${message}`;
    }
    resetStreaming();
    scrollToBottom();
  };

  const stop = () => {
    flushChunkNow();
    controller?.abort();
    resetStreaming();
  };

  /**
   * 收尾兜底
   * <p>
   * 流被异常中断时可能收不到 done / error 事件，若此时仍标记为生成中，
   * 界面会一直停在「生成中」且发送按钮不可用。
   */
  const settle = () => {
    if (streaming.value) {
      flushChunkNow();
      resetStreaming();
    }
  };

  const clear = () => {
    stop();
    messages.value = [];
    lastTrace.value = '';
    lastElapsed.value = 0;
  };

  onBeforeUnmount(() => {
    flushChunkNow();
    controller?.abort();
  });

  return {
    messages,
    streaming,
    lastTrace,
    lastElapsed,
    beginRound,
    appendChunk,
    setReferences,
    pushToolStep,
    finish,
    fail,
    stop,
    settle,
    clear
  };
}
