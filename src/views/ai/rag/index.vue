<template>
  <div class="p-2 app-container chat-page ai-rag-page">
    <el-row :gutter="12" class="chat-layout">
      <el-col :lg="6" :md="8" :xs="24">
        <el-card shadow="hover" class="config-panel">
          <template #header>
            <div class="panel-heading">
              <span class="panel-kicker">Retrieval</span>
              <h3>检索设置</h3>
            </div>
          </template>
          <el-form label-position="top">
            <el-form-item label="知识库">
              <el-select v-model="kbId" placeholder="全部可见知识库" clearable style="width: 100%">
                <el-option v-for="item in kbOptions" :key="item.kbId" :label="item.kbName" :value="item.kbId" />
              </el-select>
            </el-form-item>
            <el-form-item label="召回数量">
              <el-input-number v-model="topK" :min="1" :max="20" style="width: 100%" />
            </el-form-item>
          </el-form>
          <div class="route-hint">
            <div class="hint-title">检索策略</div>
            <div class="hint-body">向量召回 + 关键词召回，RRF 融合后取 Top {{ topK }}；权限过滤在检索前完成。</div>
          </div>
          <el-button class="clear-btn" icon="Delete" plain @click="clearChat">清空对话</el-button>
        </el-card>
      </el-col>

      <el-col :lg="18" :md="16" :xs="24">
        <el-card shadow="hover" class="chat-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <span class="panel-kicker">Knowledge Q&A</span>
                <h3>知识库问答</h3>
                <p v-if="lastTrace">traceId：{{ lastTrace }} · 耗时 {{ lastElapsed }} ms</p>
                <p v-else>答案仅基于检索到的资料生成，无依据时会明确拒答。</p>
              </div>
              <div class="toolbar-actions">
                <el-tag v-if="streaming" type="warning" effect="plain">生成中</el-tag>
              </div>
            </div>
          </template>

          <div ref="chatBodyRef" class="chat-body">
            <div v-if="!messages.length" class="empty-state">
              <div class="empty-title">向你的知识库提问</div>
              <div class="empty-desc">先在「知识库」页上传文档，等状态变为「已就绪」后回来提问</div>
            </div>
            <div v-for="(item, index) in messages" :key="index" class="message" :class="item.role">
              <div class="avatar">{{ item.role === 'user' ? '我' : 'AI' }}</div>
              <div class="bubble-wrap">
                <div class="bubble">
                  <pre class="content">{{ item.content || (item.role === 'assistant' && streaming ? '检索中...' : '') }}</pre>
                </div>
                <div v-if="item.references && item.references.length" class="refs">
                  <div class="refs-title">引用资料（{{ item.references.length }}）</div>
                  <div v-for="(ref, refIndex) in item.references" :key="ref.chunkId" class="ref-item">
                    <div class="ref-head">
                      <span class="ref-index">[{{ refIndex + 1 }}]</span>
                      <span class="ref-doc">{{ ref.docName }}</span>
                      <span class="ref-meta">第 {{ ref.chunkIndex + 1 }} 段 · 融合分 {{ ref.score.toFixed(4) }}</span>
                    </div>
                    <div class="ref-content">{{ ref.content }}</div>
                  </div>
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

<script setup name="AiRag" lang="ts">
import { AI_SCENE_RAG } from '@/api/ai/constants';
import { usableKbs } from '@/api/ai/knowledge';
import type { KnowledgeBaseVO, RetrievedChunk } from '@/api/ai/knowledge/types';
import { streamRag } from '@/api/ai/rag';

/**
 * RAG 问答页消息，附带检索命中的引用片段
 */
interface RagUiMessage {
  role: 'user' | 'assistant';
  content: string;
  references?: RetrievedChunk[];
}

const kbOptions = ref<KnowledgeBaseVO[]>([]);
const kbId = ref<number | string | undefined>(undefined);
const topK = ref(5);
const messages = ref<RagUiMessage[]>([]);
const input = ref('');
const streaming = ref(false);
const lastTrace = ref('');
const lastElapsed = ref(0);
const chatBodyRef = ref<HTMLElement>();
let controller: AbortController | null = null;

const loadOptions = async () => {
  const res = await usableKbs();
  kbOptions.value = res.data || [];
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
  input.value = '';
  messages.value.push({ role: 'user', content: text });
  const assistantIndex = messages.value.push({ role: 'assistant', content: '', references: [] }) - 1;
  streaming.value = true;
  lastTrace.value = '';
  const startAt = Date.now();
  controller = new AbortController();
  scrollToBottom();

  await streamRag(
    {
      question: text,
      kbId: kbId.value || undefined,
      topK: topK.value,
      scene: AI_SCENE_RAG
    },
    {
      onReferences: chunks => {
        messages.value[assistantIndex].references = chunks;
        scrollToBottom();
      },
      onMessage: content => {
        messages.value[assistantIndex].content += content;
        scrollToBottom();
      },
      onDone: traceId => {
        lastTrace.value = traceId || '';
        lastElapsed.value = Date.now() - startAt;
        streaming.value = false;
        controller = null;
        scrollToBottom();
      },
      onError: message => {
        messages.value[assistantIndex].content += `[检索或生成失败] ${message}`;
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
  loadOptions();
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
  max-width: 82%;
  display: flex;
  flex-direction: column;
  gap: 8px;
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

.refs {
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--el-fill-color-lighter);
}

.refs-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

.ref-item {
  margin-bottom: 10px;

  &:last-child {
    margin-bottom: 0;
  }
}

.ref-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.ref-index {
  font-size: 12px;
  color: var(--el-color-primary);
}

.ref-doc {
  font-size: 12px;
  font-weight: 500;
}

.ref-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.ref-content {
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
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
