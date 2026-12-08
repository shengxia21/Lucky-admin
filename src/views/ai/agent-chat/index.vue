<template>
  <div class="p-2 app-container chat-page ai-agent-chat-page">
    <el-row :gutter="12" class="chat-layout">
      <el-col :lg="6" :md="8" :xs="24">
        <el-card shadow="hover" class="config-panel">
          <template #header>
            <div class="panel-heading">
              <span class="panel-kicker">Agent</span>
              <h3>智能体</h3>
            </div>
          </template>
          <el-form label-position="top">
            <el-form-item label="选择智能体">
              <el-select v-model="agentId" placeholder="请选择" style="width: 100%">
                <el-option v-for="item in agentOptions" :key="item.agentId" :label="item.agentName" :value="item.agentId" />
              </el-select>
            </el-form-item>
          </el-form>
          <div class="route-hint">
            <div class="hint-title">执行链路</div>
            <div class="hint-body">
              模型决策 → 工具调用 → 结果回填 → 生成答复。高风险工具会转人工审批，审批通过后在「审批中心」执行。
            </div>
          </div>
          <el-button class="clear-btn" icon="Delete" plain @click="clearChat">清空对话</el-button>
        </el-card>
      </el-col>

      <el-col :lg="18" :md="16" :xs="24">
        <el-card shadow="hover" class="chat-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <span class="panel-kicker">Agent Playground</span>
                <h3>对话测试</h3>
                <p v-if="lastTrace">traceId：{{ lastTrace }} · 耗时 {{ lastElapsed }} ms</p>
                <p v-else>工具调用过程会实时展示，便于排查模型决策是否合理。</p>
              </div>
              <div class="toolbar-actions">
                <el-tag v-if="streaming" type="warning" effect="plain">执行中</el-tag>
              </div>
            </div>
          </template>

          <div ref="chatBodyRef" class="chat-body">
            <div v-if="!messages.length" class="empty-state">
              <div class="empty-title">选择一个智能体开始</div>
              <div class="empty-desc">试试「帮我查一下订单 A1001 的状态」这类需要调用工具的请求</div>
            </div>
            <div v-for="(item, index) in messages" :key="index" class="message" :class="item.role">
              <div class="avatar">{{ item.role === 'user' ? '我' : 'AI' }}</div>
              <div class="bubble-wrap">
                <div v-if="item.tools && item.tools.length" class="steps">
                  <div v-for="(step, stepIndex) in item.tools" :key="stepIndex" class="step" :class="step.type">
                    <div class="step-head">
                      <el-tag size="small" :type="stepTagType(step)">{{ stepLabel(step) }}</el-tag>
                      <span class="step-tool">{{ step.toolName || step.toolCode }}</span>
                      <span v-if="step.latencyMs" class="step-meta">{{ step.latencyMs }} ms</span>
                    </div>
                    <div v-if="step.arguments" class="step-body">
                      <span class="step-key">参数</span>
                      <span class="step-value">{{ step.arguments }}</span>
                    </div>
                    <div v-if="step.result" class="step-body">
                      <span class="step-key">结果</span>
                      <span class="step-value">{{ step.result }}</span>
                    </div>
                    <div v-if="step.type === AI_TOOL_EVENT_APPROVAL" class="step-body">
                      <span class="step-key">审批单</span>
                      <span class="step-value">#{{ step.invocationId }}，请到「审批中心」处理</span>
                    </div>
                  </div>
                </div>
                <div class="bubble">
                  <pre class="content">{{ item.content || (item.role === 'assistant' && streaming ? '思考中...' : '') }}</pre>
                </div>
              </div>
            </div>
          </div>

          <div class="chat-input">
            <el-input
              v-model="input"
              type="textarea"
              :rows="3"
              resize="none"
              placeholder="输入任务，Enter 发送，Shift + Enter 换行"
              @keydown.enter.exact.prevent="send"
            />
            <div class="input-actions">
              <el-button v-if="streaming" type="danger" plain icon="VideoPause" @click="stop">停止</el-button>
              <el-button type="primary" icon="Promotion" :loading="streaming" @click="send">发送</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="AiAgentChat" lang="ts">
import { streamAgentChat, usableAgents } from '@/api/ai/agent';
import type { AgentVO } from '@/api/ai/agent/types';
import { AI_TOOL_EVENT_APPROVAL, AI_TOOL_EVENT_CALL, AI_TOOL_EVENT_RESULT, type AiToolEventType } from '@/api/ai/constants';
import modal from '@/plugins/modal';
import { useRoute } from 'vue-router';

/**
 * 智能体工具调用步骤，由 SSE 的 tool 事件累积而来
 */
interface AgentToolStep {
  type: AiToolEventType;
  toolCode: string;
  toolName?: string;
  arguments?: string;
  result?: string;
  riskLevel?: string;
  invocationId?: number | string;
  latencyMs?: number;
}

/**
 * 智能体对话页消息，一次提问可能触发多个工具步骤
 */
interface AgentUiMessage {
  role: 'user' | 'assistant';
  content: string;
  tools: AgentToolStep[];
}

const route = useRoute();
const agentOptions = ref<AgentVO[]>([]);
const agentId = ref<number | string | undefined>(undefined);
const messages = ref<AgentUiMessage[]>([]);
const input = ref('');
const streaming = ref(false);
const lastTrace = ref('');
const lastElapsed = ref(0);
const chatBodyRef = ref<HTMLElement>();
let controller: AbortController | null = null;

const stepLabel = (step: AgentToolStep) => {
  if (step.type === AI_TOOL_EVENT_CALL) {
    return '调用工具';
  }
  if (step.type === AI_TOOL_EVENT_RESULT) {
    return '返回结果';
  }
  return '转人工审批';
};

const stepTagType = (step: AgentToolStep) => {
  if (step.type === AI_TOOL_EVENT_APPROVAL) {
    return 'warning';
  }
  if (step.type === AI_TOOL_EVENT_RESULT) {
    return 'success';
  }
  return 'primary';
};

const loadAgents = async () => {
  // 使用面下拉：只列出当前账号被授权使用的智能体，避免选中后才报错
  const res = await usableAgents();
  agentOptions.value = res.data || [];
  const queryAgentId = route.query.agentId;
  if (queryAgentId && !agentOptions.value.some(item => String(item.agentId) === String(queryAgentId))) {
    // 路由指定的智能体不在可用列表里：不替用户换成别的智能体，否则会在不知情的情况下和别的智能体对话
    modal.msgWarning('指定的智能体不可用（未授权或已停用），请重新选择');
    return;
  }
  if (queryAgentId) {
    agentId.value = queryAgentId as string;
  } else if (agentOptions.value.length) {
    agentId.value = agentOptions.value[0].agentId;
  }
};

const scrollToBottom = () => {
  nextTick(() => {
    chatBodyRef.value?.scrollTo({ top: chatBodyRef.value.scrollHeight, behavior: 'smooth' });
  });
};

const send = async () => {
  const text = input.value.trim();
  if (!text || streaming.value) {
    return;
  }
  if (!agentId.value) {
    modal.msgError('请先选择智能体');
    return;
  }

  input.value = '';
  messages.value.push({ role: 'user', content: text, tools: [] });
  const assistantIndex = messages.value.push({ role: 'assistant', content: '', tools: [] }) - 1;
  streaming.value = true;
  lastTrace.value = '';
  const startAt = Date.now();
  controller = new AbortController();
  scrollToBottom();

  await streamAgentChat(
    { agentId: agentId.value, message: text },
    {
      onStart: () => {
        scrollToBottom();
      },
      onTool: payload => {
        const step: AgentToolStep = {
          type: payload.type,
          toolCode: payload.toolCode,
          toolName: payload.toolName,
          arguments: payload.arguments,
          result: payload.result,
          riskLevel: payload.riskLevel,
          invocationId: payload.invocationId,
          latencyMs: payload.latencyMs
        };
        messages.value[assistantIndex].tools.push(step);
        scrollToBottom();
      },
      onMessage: content => {
        messages.value[assistantIndex].content += content;
        scrollToBottom();
      },
      onDone: payload => {
        lastTrace.value = payload?.traceId || '';
        lastElapsed.value = payload?.elapsedMs || Date.now() - startAt;
        streaming.value = false;
        controller = null;
        scrollToBottom();
      },
      onError: message => {
        messages.value[assistantIndex].content += `[执行失败] ${message}`;
        streaming.value = false;
        controller = null;
        scrollToBottom();
      }
    },
    controller.signal
  );
};

const stop = () => {
  controller?.abort();
  controller = null;
  streaming.value = false;
};

const clearChat = () => {
  stop();
  messages.value = [];
  lastTrace.value = '';
  lastElapsed.value = 0;
};

onMounted(() => {
  loadAgents();
});

onBeforeUnmount(() => {
  controller?.abort();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.chat-layout {
  align-items: stretch;
}

.config-panel,
.chat-panel {
  height: calc(100vh - 120px);
}

.config-panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  height: calc(100% - 70px);
}

.chat-panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  height: calc(100% - 70px);
  padding-bottom: 12px;
}

.route-hint {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-light);

  .hint-title {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-bottom: 4px;
  }

  .hint-body {
    font-size: 13px;
    line-height: 1.6;
  }
}

.clear-btn {
  margin-top: auto;
  width: 100%;
}

.chat-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 4px 12px;
}

.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);

  .empty-title {
    font-size: 15px;
    margin-bottom: 6px;
  }

  .empty-desc {
    font-size: 13px;
  }
}

.message {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;

  &.user {
    flex-direction: row-reverse;

    .bubble {
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
    }
  }
}

.avatar {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);
}

.bubble-wrap {
  max-width: 84%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.step {
  border: 1px solid var(--el-border-color-lighter);
  border-left: 3px solid var(--el-color-primary);
  border-radius: 8px;
  padding: 8px 12px;
  background: var(--el-fill-color-lighter);

  &.result {
    border-left-color: var(--el-color-success);
  }

  &.approval {
    border-left-color: var(--el-color-warning);
  }
}

.step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-tool {
  font-size: 13px;
  font-weight: 500;
}

.step-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.step-body {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
}

.step-key {
  color: var(--el-text-color-secondary);
  margin-right: 6px;
}

.step-value {
  font-family: var(--font-mono, monospace);
}

.bubble {
  padding: 10px 14px;
  border-radius: 10px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-bg-color);
}

.content {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: var(--font-sans, inherit);
  font-size: 14px;
  line-height: 1.7;
}

.chat-input {
  border-top: 1px solid var(--el-border-color-lighter);
  padding-top: 12px;

  .input-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 8px;
  }
}
</style>
