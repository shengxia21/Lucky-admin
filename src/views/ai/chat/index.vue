<template>
  <div class="p-2 app-container ai-chat-page">
    <el-row :gutter="12" class="chat-layout">
      <el-col :lg="6" :md="8" :xs="24">
        <chat-config-panel
          :kicker="configKicker"
          :title="configTitle"
          :hint-title="hintTitle"
          :hint-body="hintBody"
          @clear="clearChat"
        >
          <el-form-item label="对话方式">
            <el-radio-group v-model="mode" :disabled="streaming">
              <el-radio-button v-for="item in modeOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </el-radio-button>
            </el-radio-group>
          </el-form-item>

          <template v-if="mode === CHAT_MODE">
            <el-form-item label="业务场景">
              <el-select v-model="scene" placeholder="请选择场景" style="width: 100%" @change="handleSceneChange">
                <el-option
                  v-for="item in routeOptions"
                  :key="item.scene"
                  :label="item.sceneName || item.scene"
                  :value="item.scene"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="指定模型（可选）">
              <el-select v-model="modelId" placeholder="按场景路由" clearable style="width: 100%">
                <el-option
                  v-for="item in modelOptions"
                  :key="item.modelId"
                  :label="item.modelName"
                  :value="item.modelId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="系统提示词">
              <el-input
                v-model="systemPrompt"
                type="textarea"
                :rows="4"
                resize="none"
                placeholder="可选，如：你是一名企业知识助手"
              />
            </el-form-item>
          </template>

          <template v-else-if="mode === RAG_MODE">
            <el-form-item label="知识库">
              <el-select v-model="kbId" placeholder="全部可见知识库" clearable style="width: 100%">
                <el-option v-for="item in kbOptions" :key="item.kbId" :label="item.kbName" :value="item.kbId" />
              </el-select>
            </el-form-item>
            <el-form-item label="召回数量">
              <el-input-number v-model="topK" :min="1" :max="20" style="width: 100%" />
            </el-form-item>
          </template>

          <template v-else>
            <el-form-item label="选择智能体">
              <el-select v-model="agentId" placeholder="请选择" style="width: 100%">
                <el-option
                  v-for="item in agentOptions"
                  :key="item.agentId"
                  :label="item.agentName"
                  :value="item.agentId"
                />
              </el-select>
            </el-form-item>
          </template>
        </chat-config-panel>
      </el-col>

      <el-col :lg="18" :md="16" :xs="24">
        <chat-workspace
          ref="workspaceRef"
          v-model="input"
          :kicker="workspaceKicker"
          :title="workspaceTitle"
          :meta="workspaceMeta"
          :placeholder="placeholder"
          :streaming="streaming"
          :show-empty="!messages.length"
          :empty-title="emptyTitle"
          :empty-desc="emptyDesc"
          @send="send"
          @stop="stopStream"
        >
          <chat-message-item
            v-for="(item, index) in messages"
            :key="index"
            :message="item"
            :streaming="streaming"
            :pending-text="pendingText"
          >
            <template v-if="item.tools.length" #before>
              <chat-tool-steps :steps="item.tools" />
            </template>
            <template v-if="item.references.length" #after>
              <chat-references :chunks="item.references" />
            </template>
          </chat-message-item>
        </chat-workspace>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="AiChat" lang="ts">
import { useRoute } from 'vue-router';
import type { AgentVO } from '@/api/ai/agent/types';
import type { ChatMessage } from '@/api/ai/chat/types';
import type { KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import type { ModelVO } from '@/api/ai/model/types';
import type { RouteVO } from '@/api/ai/route/types';
import { streamAgentChat, usableAgents } from '@/api/ai/agent';
import { streamChat } from '@/api/ai/chat';
import { AI_SCENE_CHAT, AI_SCENE_RAG } from '@/constants/ai';
import { AiModelTypeEnum } from '@/enums/ai';
import { usableKbs } from '@/api/ai/knowledge';
import { usableModels } from '@/api/ai/model';
import { streamRag } from '@/api/ai/rag';
import { optionRoute } from '@/api/ai/route';
import modal from '@/plugins/modal';
import { checkPermi } from '@/utils/permission';
import ChatConfigPanel from './components/ChatConfigPanel.vue';
import ChatMessageItem from './components/ChatMessageItem.vue';
import ChatReferences from './components/ChatReferences.vue';
import ChatToolSteps from './components/ChatToolSteps.vue';
import ChatWorkspace from './components/ChatWorkspace.vue';
import { useChatStream } from './composables/useChatStream';

/**
 * AI 对话页
 * <p>
 * 通用对话、知识库问答、智能体对话合并为一个页面：三者共用会话区与流式编排，
 * 差异集中在左侧配置项与请求接口上；切换方式不丢历史消息，便于对照模型、检索与工具调用的效果。
 */
type ChatMode = 'chat' | 'rag' | 'agent';

const CHAT_MODE: ChatMode = 'chat';
const RAG_MODE: ChatMode = 'rag';
const AGENT_MODE: ChatMode = 'agent';

const route = useRoute();
/** 智能体对话按 ai:agent:chat 授权放行，未授权的账号不展示该方式 */
const canUseAgent = checkPermi(['ai:agent:chat']);

const mode = ref<ChatMode>(CHAT_MODE);
const routeOptions = ref<RouteVO[]>([]);
const modelOptions = ref<ModelVO[]>([]);
const kbOptions = ref<KnowledgeBaseVO[]>([]);
const agentOptions = ref<AgentVO[]>([]);
const scene = ref(AI_SCENE_CHAT);
const modelId = ref<number | string | undefined>(undefined);
const systemPrompt = ref('');
const kbId = ref<number | string | undefined>(undefined);
const topK = ref(5);
const agentId = ref<number | string | undefined>(undefined);
const input = ref('');
const workspaceRef = ref<InstanceType<typeof ChatWorkspace>>();

const {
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
  stop: stopStream,
  settle,
  clear
} = useChatStream({ scrollToBottom: () => workspaceRef.value?.scrollToBottom() });

const modeOptions = computed(() => {
  const options: { label: string; value: ChatMode }[] = [
    { label: '通用对话', value: CHAT_MODE },
    { label: '知识库问答', value: RAG_MODE }
  ];
  if (canUseAgent) {
    options.push({ label: '智能体', value: AGENT_MODE });
  }
  return options;
});

/** 当前场景的模型路由：主模型在前，备用模型按降级顺序展示 */
const routeHint = computed(() => {
  const matched = routeOptions.value.find(item => item.scene === scene.value);
  if (!matched) {
    return '未找到该场景的路由配置';
  }
  return `${matched.primaryModelName || '—'} → 备用：${matched.fallbackModelNames || '无'}`;
});

const configKicker = computed(() => {
  if (mode.value === RAG_MODE) {
    return 'Retrieval';
  }
  return mode.value === AGENT_MODE ? 'Agent' : 'Runtime';
});

const configTitle = computed(() => {
  if (mode.value === RAG_MODE) {
    return '检索设置';
  }
  return mode.value === AGENT_MODE ? '智能体设置' : '对话设置';
});

const hintTitle = computed(() => {
  if (mode.value === RAG_MODE) {
    return '检索策略';
  }
  return mode.value === AGENT_MODE ? '执行链路' : '当前链路';
});

const hintBody = computed(() => {
  if (mode.value === CHAT_MODE) {
    return routeHint.value;
  }
  if (mode.value === RAG_MODE) {
    return `向量召回 + 关键词召回，RRF 融合后取 Top ${topK.value}；权限过滤在检索前完成。`;
  }
  return '模型决策 → 工具调用 → 结果回填 → 生成答复。高风险工具会转人工审批，审批通过后在「审批中心」执行。';
});

const workspaceKicker = computed(() => {
  if (mode.value === RAG_MODE) {
    return 'Knowledge Q&A';
  }
  return mode.value === AGENT_MODE ? 'Agent Playground' : 'Playground';
});

const workspaceTitle = computed(() => {
  if (mode.value === RAG_MODE) {
    return '知识库问答';
  }
  return mode.value === AGENT_MODE ? '智能体对话' : '对话测试';
});

/** 有链路信息时优先展示 traceId 与耗时，否则提示当前方式的观察重点 */
const workspaceMeta = computed(() => {
  if (lastTrace.value) {
    return `traceId：${lastTrace.value} · 耗时 ${lastElapsed.value} ms`;
  }
  if (mode.value === RAG_MODE) {
    return '答案仅基于检索到的资料生成，无依据时会明确拒答。';
  }
  if (mode.value === AGENT_MODE) {
    return '工具调用过程会实时展示，便于排查模型决策是否合理。';
  }
  return '选择场景后直接提问，可观察流式输出与降级行为。';
});

const placeholder = '输入问题，Enter 发送，Shift + Enter 换行';

const pendingText = computed(() => {
  if (mode.value === RAG_MODE) {
    return '检索中...';
  }
  return mode.value === AGENT_MODE ? '思考中...' : '...';
});

const emptyTitle = computed(() => {
  if (mode.value === RAG_MODE) {
    return '向你的知识库提问';
  }
  return mode.value === AGENT_MODE ? '选择一个智能体开始' : '还没有对话';
});

const emptyDesc = computed(() => {
  if (mode.value === RAG_MODE) {
    return '先在「知识库」页上传文档，等状态变为「已就绪」后回来提问';
  }
  if (mode.value === AGENT_MODE) {
    return '试试「帮我查一下订单 A1001 的状态」这类需要调用工具的请求';
  }
  return '试着问一句「你好，请用一句话介绍你自己」';
});

/**
 * 加载三种方式各自的下拉
 * <p>
 * 每个接口依赖不同授权（场景、模型、知识库、智能体），任一失败只影响对应下拉，
 * 不影响已选方式的提问；没有 ai:agent:chat 时干脆不请求智能体列表，避免无谓的 403 弹窗。
 */
const loadOptions = async () => {
  const [routeRes, modelRes, kbRes, agentRes] = await Promise.allSettled([
    optionRoute(),
    usableModels(AiModelTypeEnum.CHAT),
    usableKbs(),
    canUseAgent ? usableAgents() : Promise.resolve({ data: [] as AgentVO[] })
  ]);
  routeOptions.value = routeRes.status === 'fulfilled' ? routeRes.value.data || [] : [];
  modelOptions.value = modelRes.status === 'fulfilled' ? modelRes.value.data || [] : [];
  kbOptions.value = kbRes.status === 'fulfilled' ? kbRes.value.data || [] : [];
  agentOptions.value = agentRes.status === 'fulfilled' ? agentRes.value.data || [] : [];
};

/** 初始化默认选中项，并处理从其它页面带过来的 agentId */
const initSelection = () => {
  if (routeOptions.value.length && !routeOptions.value.some(item => item.scene === scene.value)) {
    scene.value = routeOptions.value[0].scene;
  }
  const queryAgentId = route.query.agentId;
  if (canUseAgent && queryAgentId) {
    if (agentOptions.value.some(item => String(item.agentId) === String(queryAgentId))) {
      mode.value = AGENT_MODE;
      agentId.value = queryAgentId as string;
      return;
    }
    // 指定的智能体不在可用列表里：不替用户换成别的，否则会在不知情的情况下和别的智能体对话
    modal.msgWarning('指定的智能体不可用（未授权或已停用），请重新选择');
  }
  if (agentOptions.value.length) {
    agentId.value = agentOptions.value[0].agentId;
  }
};

watch(mode, () => {
  // 切到智能体方式时补一个默认智能体，避免发送时才提示未选择
  if (mode.value === AGENT_MODE && !agentId.value && agentOptions.value.length) {
    agentId.value = agentOptions.value[0].agentId;
  }
});

const handleSceneChange = () => {
  lastTrace.value = '';
  lastElapsed.value = 0;
};

/** 组装通用对话的请求历史：系统提示词在最前，空内容（含占位助手消息）不参与提交 */
const buildMessages = (): ChatMessage[] => {
  const list: ChatMessage[] = messages.value
    .filter(item => item.content.trim() !== '')
    .map(item => ({ role: item.role, content: item.content }));
  if (systemPrompt.value.trim()) {
    list.unshift({ role: 'system', content: systemPrompt.value.trim() });
  }
  return list;
};

const send = async () => {
  const text = input.value.trim();
  if (!text || streaming.value) {
    return;
  }
  if (mode.value === CHAT_MODE && !scene.value) {
    modal.msgError('请先选择业务场景');
    return;
  }
  if (mode.value === AGENT_MODE && !agentId.value) {
    modal.msgError('请先选择智能体');
    return;
  }

  input.value = '';
  const { signal, startAt } = beginRound(text);
  workspaceRef.value?.forceScroll();

  try {
    if (mode.value === CHAT_MODE) {
      await streamChat(
        { scene: scene.value, modelId: modelId.value || undefined, messages: buildMessages() },
        {
          onMessage: appendChunk,
          onDone: traceId => finish(traceId, Date.now() - startAt),
          onError: message => fail('调用失败', message)
        },
        signal
      );
    } else if (mode.value === RAG_MODE) {
      await streamRag(
        { question: text, kbId: kbId.value || undefined, topK: topK.value, scene: AI_SCENE_RAG },
        {
          onReferences: setReferences,
          onMessage: appendChunk,
          onDone: traceId => finish(traceId, Date.now() - startAt),
          onError: message => fail('检索或生成失败', message)
        },
        signal
      );
    } else {
      await streamAgentChat(
        { agentId: agentId.value, message: text },
        {
          onStart: () => workspaceRef.value?.scrollToBottom(),
          onTool: step => {
            pushToolStep(step);
            workspaceRef.value?.scrollToBottom();
          },
          onMessage: appendChunk,
          onDone: payload => finish(payload?.traceId, payload?.elapsedMs ?? Date.now() - startAt),
          onError: message => fail('执行失败', message)
        },
        signal
      );
    }
  } finally {
    settle();
  }
};

const clearChat = () => {
  clear();
  workspaceRef.value?.resetScroll();
};

onMounted(async () => {
  await loadOptions();
  initSelection();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.chat-layout {
  align-items: stretch;
}
</style>
