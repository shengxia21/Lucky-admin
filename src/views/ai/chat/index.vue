<template>
  <div class="p-2 app-container chat-page ai-chat-page">
    <el-row :gutter="12" class="chat-layout">
      <el-col :lg="6" :md="8" :xs="24">
        <el-card shadow="hover" class="config-panel">
          <template #header>
            <div class="panel-heading">
              <span class="panel-kicker">Runtime</span>
              <h3>对话设置</h3>
            </div>
          </template>
          <el-form label-position="top">
            <el-form-item label="业务场景">
              <el-select v-model="scene" placeholder="请选择场景" style="width: 100%" @change="onSceneChange">
                <el-option v-for="item in routeOptions" :key="item.scene" :label="item.sceneName || item.scene" :value="item.scene" />
              </el-select>
            </el-form-item>
            <el-form-item label="指定模型（可选）">
              <el-select v-model="modelId" placeholder="按场景路由" clearable style="width: 100%">
                <el-option v-for="item in modelOptions" :key="item.modelId" :label="item.modelName" :value="item.modelId" />
              </el-select>
            </el-form-item>
            <el-form-item label="系统提示词">
              <el-input v-model="systemPrompt" type="textarea" :rows="4" resize="none" placeholder="可选，如：你是一名企业知识助手" />
            </el-form-item>
          </el-form>
          <div class="route-hint">
            <div class="hint-title">当前链路</div>
            <div class="hint-body">{{ routeHint }}</div>
          </div>
          <el-button class="clear-btn" icon="Delete" plain @click="clearChat">清空对话</el-button>
        </el-card>
      </el-col>

      <el-col :lg="18" :md="16" :xs="24">
        <el-card shadow="hover" class="chat-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <span class="panel-kicker">Playground</span>
                <h3>对话测试</h3>
                <p v-if="lastTrace">traceId：{{ lastTrace }} · 耗时 {{ lastElapsed }} ms</p>
                <p v-else>选择场景后直接提问，可观察流式输出与降级行为。</p>
              </div>
              <div class="toolbar-actions">
                <el-tag v-if="streaming" type="warning" effect="plain">生成中</el-tag>
              </div>
            </div>
          </template>

          <div ref="chatBodyRef" class="chat-body" @scroll.passive="handleChatScroll">
            <div v-if="!messages.length" class="empty-state">
              <div class="empty-title">还没有对话</div>
              <div class="empty-desc">试着问一句「你好，请用一句话介绍你自己」</div>
            </div>
            <div v-for="(item, index) in messages" :key="index" class="message" :class="item.role">
              <div class="avatar">{{ item.role === 'user' ? '我' : 'AI' }}</div>
              <div class="bubble">
                <pre class="content">{{ item.content || (item.role === 'assistant' && streaming ? '...' : '') }}</pre>
              </div>
            </div>
          </div>

          <div class="chat-input">
            <el-input
              v-model="input"
              type="textarea"
              :rows="3"
              resize="none"
              placeholder="输入问题，Enter 发送，Shift + Enter 换行"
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

<script setup name="AiChat" lang="ts">
import { streamChat } from '@/api/ai/chat';
import { AI_SCENE_CHAT } from '@/api/ai/constants';
import { AiModelTypeEnum } from '@/api/ai/enums';
import type { ChatMessage } from '@/api/ai/chat/types';
import { usableModels } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { optionRoute } from '@/api/ai/route';
import type { RouteVO } from '@/api/ai/route/types';
import modal from '@/plugins/modal';

/**
 * 对话页消息
 * <p>
 * 只描述页面气泡需要的字段，role 仅 user / assistant：
 * 系统提示词不进入气泡，由提交前的 buildMessages 补齐。
 */
interface ChatUiMessage {
  role: 'user' | 'assistant';
  content: string;
}

const routeOptions = ref<RouteVO[]>([]);
const modelOptions = ref<ModelVO[]>([]);
const messages = ref<ChatUiMessage[]>([]);
const scene = ref(AI_SCENE_CHAT);
const modelId = ref<number | string | undefined>(undefined);
const systemPrompt = ref('');
const input = ref('');
const streaming = ref(false);
const lastTrace = ref('');
const lastElapsed = ref(0);
const chatBodyRef = ref<HTMLElement>();
let controller: AbortController | null = null;
let rafId: number | null = null;
let pendingChunk = '';
let streamingIndex: number | null = null;
let stickToBottom = true;

const routeHint = computed(() => {
  const matched = routeOptions.value.find(item => item.scene === scene.value);
  if (!matched) {
    return '未找到该场景的路由配置';
  }
  const fallback = matched.fallbackModelNames || '无';
  return `${matched.primaryModelName || '—'} → 备用：${fallback}`;
});

const loadOptions = async () => {
  const [routeRes, modelRes] = await Promise.all([optionRoute(), usableModels(AiModelTypeEnum.CHAT)]);
  routeOptions.value = routeRes.data || [];
  modelOptions.value = modelRes.data || [];
  if (routeOptions.value.length && !routeOptions.value.some(item => item.scene === scene.value)) {
    scene.value = routeOptions.value[0].scene;
  }
};

const onSceneChange = () => {
  lastTrace.value = '';
  lastElapsed.value = 0;
};

const buildMessages = (): ChatMessage[] => {
  const list: ChatMessage[] = messages.value
    .filter(item => item.content.trim() !== '')
    .map(item => ({ role: item.role, content: item.content }));
  if (systemPrompt.value.trim()) {
    list.unshift({ role: 'system', content: systemPrompt.value.trim() });
  }
  return list;
};

/**
 * 滚到底部（瞬时滚动，避免逐 token 触发平滑滚动动画）
 * <p>
 * 仅在用户停留在底部附近时跟随，用户上滑查看历史时不打断阅读。
 */
const scrollToBottom = () => {
  if (!stickToBottom) {
    return;
  }
  nextTick(() => {
    const el = chatBodyRef.value;
    if (el && stickToBottom) {
      el.scrollTop = el.scrollHeight;
    }
  });
};

/** 记录用户是否停留在底部附近 */
const handleChatScroll = () => {
  const el = chatBodyRef.value;
  if (!el) {
    return;
  }
  stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 48;
};

/** 按帧合并增量内容，避免每个 token 都触发一次渲染 */
const flushChunk = (index: number) => {
  rafId = null;
  if (!pendingChunk) {
    return;
  }
  messages.value[index].content += pendingChunk;
  pendingChunk = '';
  scrollToBottom();
};

const appendChunk = (index: number, chunk: string) => {
  if (!chunk) {
    return;
  }
  pendingChunk += chunk;
  if (rafId === null) {
    rafId = requestAnimationFrame(() => flushChunk(index));
  }
};

/** 立即落盘未刷新的增量（结束 / 停止 / 异常时调用） */
const flushChunkNow = (index: number | null) => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (index !== null && pendingChunk) {
    messages.value[index].content += pendingChunk;
  }
  pendingChunk = '';
};

const send = async () => {
  const text = input.value.trim();
  if (!text || streaming.value) {
    return;
  }
  if (!scene.value) {
    modal.msgError('请先选择业务场景');
    return;
  }

  input.value = '';
  messages.value.push({ role: 'user', content: text });
  const assistantIndex = messages.value.push({ role: 'assistant', content: '' }) - 1;
  streaming.value = true;
  streamingIndex = assistantIndex;
  stickToBottom = true;
  lastTrace.value = '';
  const startAt = Date.now();
  controller = new AbortController();
  scrollToBottom();

  try {
    await streamChat(
      {
        scene: scene.value,
        modelId: modelId.value || undefined,
        messages: buildMessages()
      },
      {
        onMessage: content => appendChunk(assistantIndex, content),
        onDone: traceId => {
          flushChunkNow(assistantIndex);
          lastTrace.value = traceId || '';
          lastElapsed.value = Date.now() - startAt;
          streaming.value = false;
          controller = null;
          scrollToBottom();
        },
        onError: message => {
          flushChunkNow(assistantIndex);
          messages.value[assistantIndex].content += `${messages.value[assistantIndex].content ? '\n\n' : ''}[调用失败] ${message}`;
          streaming.value = false;
          controller = null;
          scrollToBottom();
        }
      },
      controller.signal
    );
  } finally {
    // 流被异常中断时可能收不到 done/error 事件，避免界面一直停在「生成中」
    if (streaming.value) {
      flushChunkNow(assistantIndex);
      streaming.value = false;
      controller = null;
    }
    streamingIndex = null;
  }
};

const stop = () => {
  flushChunkNow(streamingIndex);
  controller?.abort();
  controller = null;
  streaming.value = false;
  streamingIndex = null;
};

const clearChat = () => {
  stop();
  messages.value = [];
  lastTrace.value = '';
  lastElapsed.value = 0;
  stickToBottom = true;
};

onMounted(() => {
  loadOptions();
});

onBeforeUnmount(() => {
  flushChunkNow(null);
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
    word-break: break-all;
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
  margin-bottom: 16px;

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

.bubble {
  max-width: 76%;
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
