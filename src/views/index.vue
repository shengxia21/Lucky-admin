<template>
  <div class="home">
    <section class="hero-panel">
      <div class="hero-copy">
        <span class="hero-kicker">Lucky AI Platform</span>
        <h1>{{ greeting }}，{{ nickname || '管理员' }}</h1>
        <p>{{ today }} · 企业级 AI 应用底座，让 AI 能力接得进、管得住、算得清。</p>
      </div>
      <div class="hero-side">
        <span class="hero-title">{{ appTitle }}</span>
        <el-button v-if="canChat" type="primary" plain icon="ChatDotRound" @click="go(AI_PATH.chat)">
          进入 AI 对话
        </el-button>
      </div>
    </section>

    <el-card v-if="isFirstRun" shadow="hover" class="guide-panel">
      <div class="guide-head">
        <div>
          <span class="panel-kicker">Getting Started</span>
          <h3>三步把 AI 能力接进来</h3>
          <p>当前还没有启用中的模型。完成下面三步后，首页会出现调用、成本与配额摘要。</p>
        </div>
      </div>
      <div class="guide-steps">
        <button type="button" class="guide-step" @click="go(AI_PATH.provider)">
          <span class="step-index">01</span>
          <strong>接入厂商与密钥</strong>
          <span>配置 OpenAI 兼容协议的厂商地址与 API Key。</span>
        </button>
        <button type="button" class="guide-step" @click="go(AI_PATH.model)">
          <span class="step-index">02</span>
          <strong>配置模型与场景路由</strong>
          <span>登记对话/向量模型，并为 chat、rag 场景设置主模型与降级链。</span>
        </button>
        <button type="button" class="guide-step" @click="go(AI_PATH.knowledge)">
          <span class="step-index">03</span>
          <strong>建知识库或智能体</strong>
          <span>上传文档完成解析与向量化，或绑定模型、工具组成智能体。</span>
        </button>
      </div>
    </el-card>

    <el-row v-if="hasOverview" :gutter="16" class="home-row">
      <el-col :xs="24" :lg="16">
        <el-card v-loading="summaryLoading" shadow="hover" class="panel summary-panel">
          <template #header>
            <div class="panel-heading">
              <div>
                <span class="panel-kicker">AI Summary</span>
                <h3>近 7 天运行摘要</h3>
              </div>
              <el-button link type="primary" @mouseenter="prefetch(AI_PATH.overview)" @click="go(AI_PATH.overview)">
                运营概览
                <el-icon><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>
          <div class="summary-body">
            <div class="summary-metrics">
              <div class="summary-metric">
                <span>调用总数</span>
                <strong>{{ formatNumber(summary?.calls) }}</strong>
              </div>
              <div class="summary-metric">
                <span>成功率</span>
                <strong :class="(summary?.successRate ?? 0) >= 95 ? 'tone-success' : 'tone-danger'">
                  {{ summary?.successRate ?? 0 }}%
                </strong>
              </div>
              <div class="summary-metric">
                <span>Token</span>
                <strong>{{ formatNumber(summary?.tokens) }}</strong>
              </div>
              <div class="summary-metric">
                <span>成本</span>
                <strong>{{ formatCost(summary?.cost) }}</strong>
              </div>
            </div>
            <div class="spark-wrap">
              <div ref="trendEl" class="spark"></div>
              <span v-if="!hasTrend" class="spark-empty">暂无调用趋势</span>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="panel todo-panel">
          <template #header>
            <div class="panel-heading">
              <div>
                <span class="panel-kicker">Attention</span>
                <h3>待办与风险</h3>
              </div>
              <el-tag v-if="todos.length" type="warning" effect="light">{{ todos.length }} 项</el-tag>
            </div>
          </template>
          <div v-if="todos.length" class="todo-list">
            <button v-for="todo in todos" :key="todo.label" type="button" class="todo-item" @click="go(todo.path)">
              <span class="todo-dot" :class="todo.tone"></span>
              <span class="todo-label">{{ todo.label }}</span>
              <span class="todo-count">{{ todo.count }}</span>
            </button>
          </div>
          <div v-else class="todo-empty">暂无待办，AI 运行平稳。</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover" class="panel entry-panel">
      <template #header>
        <div class="panel-heading">
          <div>
            <span class="panel-kicker">Workspace</span>
            <h3>平台能力入口</h3>
          </div>
          <span class="panel-hint">按当前账号权限展示</span>
        </div>
      </template>

      <div v-if="aiEntries.length" class="entry-group">
        <div class="entry-group-title">AI 能力</div>
        <div class="entry-grid">
          <button
            v-for="entry in aiEntries"
            :key="entry.path"
            type="button"
            class="entry-card"
            @mouseenter="prefetch(entry.path)"
            @click="go(entry.path)"
          >
            <el-icon class="entry-icon"><component :is="entry.icon" /></el-icon>
            <span class="entry-copy">
              <strong>{{ entry.label }}</strong>
              <span>{{ entry.desc }}</span>
            </span>
            <el-tag v-if="entry.badge" :type="entry.tone" effect="light" size="small">{{ entry.badge }}</el-tag>
          </button>
        </div>
      </div>

      <div v-if="systemEntries.length" class="entry-group">
        <div class="entry-group-title">系统管理</div>
        <div class="entry-grid">
          <button
            v-for="entry in systemEntries"
            :key="entry.path"
            type="button"
            class="entry-card"
            @click="go(entry.path)"
          >
            <el-icon class="entry-icon"><component :is="entry.icon" /></el-icon>
            <span class="entry-copy">
              <strong>{{ entry.label }}</strong>
              <span>{{ entry.desc }}</span>
            </span>
          </button>
        </div>
      </div>

      <div v-if="!aiEntries.length && !systemEntries.length" class="entry-empty">当前账号还没有可用的功能入口。</div>
    </el-card>

    <el-card shadow="hover" class="panel about-panel">
      <div class="about-grid">
        <div class="about-block">
          <span class="panel-kicker">Positioning</span>
          <h3>AI 能力中台</h3>
          <p>不追求“又一个聊天产品”，而是解决 AI 在企业内部接得进、管得住、算得清三个问题。</p>
        </div>
        <div class="about-block">
          <span class="panel-kicker">Capabilities</span>
          <h3>能力闭环</h3>
          <p>模型接入 → 知识库与检索 → 智能体与工具 → 授权、配额、审计与评测。</p>
        </div>
        <div class="about-block">
          <span class="panel-kicker">Resources</span>
          <h3>项目资源</h3>
          <div class="about-links">
            <a href="https://gitee.com/fushengxuyu/lucky-vue" target="_blank" rel="noopener">后端仓库</a>
            <a href="https://gitee.com/fushengxuyu/lucky-admin" target="_blank" rel="noopener">前端仓库</a>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup name="Index" lang="ts">
import { useRouter } from 'vue-router';
import type { OverviewSummary } from '@/api/ai/overview/types';
import { getOverviewSummary } from '@/api/ai/overview';
import { chartPalette, useChartTheme, useEcharts } from '@/hooks/chart/useEcharts';
import modal from '@/plugins/modal';
import { useUserStore } from '@/store/modules/user';
import { buildDailyBuckets } from '@/utils/chartBuckets';
import { parseTime } from '@/utils/common';
import { formatCost } from '@/utils/format';
import { checkPermi } from '@/utils/permission';

type TagTone = 'success' | 'warning' | 'danger' | 'info';

interface QuickEntry {
  label: string;
  desc: string;
  icon: string;
  path: string;
  perms: string[];
  badge?: string;
  tone?: TagTone;
}

const router = useRouter();
const AI_PATH = {
  chat: '/ai/chat',
  provider: '/ai/model-access/provider',
  model: '/ai/model-access/model',
  knowledge: '/ai/knowledge',
  agent: '/ai/agent-tools/agent',
  approval: '/ai/agent-tools/approval',
  overview: '/ai/ops/overview',
  quota: '/ai/ops/quota'
} as const;
const userStore = useUserStore();
const { textColor, tooltipBg } = useChartTheme();

const summary = ref<OverviewSummary>();
const summaryLoading = ref(false);

const nickname = computed(() => userStore.nickname);
const appTitle = import.meta.env.VITE_APP_TITLE;

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '早上好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const today = computed(() => parseTime(new Date(), '{y} 年 {m} 月 {d} 日'));

const canChat = computed(() => checkPermi(['ai:agent:chat', 'ai:kb:list', 'ai:overview:list']));
const hasOverview = computed(() => checkPermi(['ai:overview:list']));

const sparkBuckets = computed(() => buildDailyBuckets(7));
const sparkSeries = computed(() => {
  const pointMap = new Map((summary.value?.trend ?? []).map(point => [point.bucket, point]));
  return sparkBuckets.value.map(bucket => ({
    bucket,
    calls: pointMap.get(bucket)?.calls ?? 0
  }));
});
const hasTrend = computed(() => !!summary.value && sparkBuckets.value.length > 0);
const canSetupAi = computed(() => checkPermi(['ai:model:list', 'ai:provider:list']));
const isFirstRun = computed(
  () => canSetupAi.value && !!summary.value && (summary.value.capability?.modelCount ?? 0) === 0
);

const loadSummary = async () => {
  if (!hasOverview.value) {
    return;
  }
  summaryLoading.value = true;
  try {
    const res = await getOverviewSummary();
    summary.value = res.data;
  } finally {
    summaryLoading.value = false;
  }
};

const aiEntries = computed<QuickEntry[]>(() => {
  const capability = summary.value?.capability;
  const entries: QuickEntry[] = [
    {
      label: '运营概览',
      desc: '调用、成本、配额与质量趋势',
      icon: 'DataLine',
      path: AI_PATH.overview,
      perms: ['ai:overview:list'],
      badge: summary.value ? `${formatNumber(summary.value.calls)} 次调用` : undefined,
      tone: 'info'
    },
    {
      label: '模型接入',
      desc: '厂商、模型、密钥与场景路由',
      icon: 'Cpu',
      path: AI_PATH.model,
      perms: ['ai:model:list', 'ai:provider:list', 'ai:route:list', 'ai:key:list'],
      badge: capability ? (capability.modelCount > 0 ? `${capability.modelCount} 个模型` : '未接入模型') : undefined,
      tone: capability && capability.modelCount > 0 ? 'success' : 'warning'
    },
    {
      label: '知识库',
      desc: '文档解析、分片与检索测试',
      icon: 'Collection',
      path: AI_PATH.knowledge,
      perms: ['ai:kb:list'],
      badge: capability ? `${capability.knowledgeBaseCount} 个知识库` : undefined,
      tone: 'info'
    },
    {
      label: '智能体与工具',
      desc: '模型、知识库、工具与 MCP 编排',
      icon: 'MagicStick',
      path: AI_PATH.agent,
      perms: ['ai:agent:list', 'ai:tool:list', 'ai:mcp:list'],
      badge: capability ? `${capability.agentCount} 个智能体` : undefined,
      tone: 'info'
    },
    {
      label: '审批中心',
      desc: '高风险工具调用人工确认',
      icon: 'CircleCheck',
      path: AI_PATH.approval,
      perms: ['ai:approval:list'],
      badge: summary.value?.pendingApprovals ? `${summary.value.pendingApprovals} 待审批` : undefined,
      tone: 'warning'
    },
    {
      label: '对话',
      desc: '通用对话、知识库问答与智能体',
      icon: 'ChatDotRound',
      path: AI_PATH.chat,
      perms: ['ai:agent:chat', 'ai:kb:list', 'ai:overview:list']
    }
  ];
  return entries.filter(entry => checkPermi(entry.perms));
});

const systemEntries = computed<QuickEntry[]>(() => {
  const entries: QuickEntry[] = [
    {
      label: '用户管理',
      desc: '账号、部门归属与角色分配',
      icon: 'User',
      path: '/system/user',
      perms: ['system:user:list']
    },
    {
      label: '角色管理',
      desc: '菜单权限与数据范围',
      icon: 'UserFilled',
      path: '/system/role',
      perms: ['system:role:list']
    },
    {
      label: '菜单管理',
      desc: '目录、页面与按钮权限',
      icon: 'Menu',
      path: '/system/menu',
      perms: ['system:menu:list']
    },
    {
      label: '部门管理',
      desc: '组织架构与负责人',
      icon: 'OfficeBuilding',
      path: '/system/dept',
      perms: ['system:dept:list']
    },
    {
      label: '字典管理',
      desc: '业务字典与状态取值',
      icon: 'Notebook',
      path: '/system/dict',
      perms: ['system:dict:list']
    },
    { label: '参数设置', desc: '系统运行参数', icon: 'SetUp', path: '/system/config', perms: ['system:config:list'] }
  ];
  return entries.filter(entry => checkPermi(entry.perms));
});

const todos = computed(() => {
  const list: Array<{ label: string; count: number; path: string; tone: TagTone }> = [];
  const data = summary.value;
  if (!data) {
    return list;
  }
  if (data.pendingApprovals > 0) {
    list.push({ label: '待审批工具调用', count: data.pendingApprovals, path: AI_PATH.approval, tone: 'warning' });
  }
  if (data.failedDocuments > 0) {
    list.push({ label: '解析失败文档', count: data.failedDocuments, path: AI_PATH.knowledge, tone: 'danger' });
  }
  const quota = data.quota;
  if (quota) {
    const tokenPercent = quota.tokenLimit > 0 ? Math.round((quota.usedTokens / quota.tokenLimit) * 100) : 0;
    const costPercent = quota.costLimit > 0 ? Math.round((quota.usedCost / quota.costLimit) * 100) : 0;
    const maxPercent = Math.max(tokenPercent, costPercent);
    if (maxPercent >= 80) {
      list.push({
        label: `配额已用 ${maxPercent}%`,
        count: maxPercent,
        path: AI_PATH.quota,
        tone: maxPercent >= 90 ? 'danger' : 'warning'
      });
    }
  }
  return list;
});

const trendEl = ref<HTMLElement>();
useEcharts(trendEl, () => {
  const points = sparkSeries.value;
  return {
    color: [chartPalette[0]],
    tooltip: {
      trigger: 'axis',
      backgroundColor: tooltipBg.value,
      borderWidth: 0,
      textStyle: { color: textColor.value }
    },
    grid: { left: 0, right: 0, top: 6, bottom: 0 },
    xAxis: { type: 'category', show: false, boundaryGap: false, data: points.map(point => point.bucket) },
    yAxis: { type: 'value', show: false },
    series: [
      {
        type: 'line',
        smooth: true,
        showSymbol: false,
        areaStyle: { opacity: 0.18 },
        lineStyle: { width: 2 },
        data: points.map(point => point.calls)
      }
    ]
  };
});

const formatNumber = (value?: number | null) => Number(value ?? 0).toLocaleString();

/**
 * 鼠标进入时预加载概览页，抵消首次点击时动态路由组件按需编译/下载的等待
 */
const prefetch = (path: string) => {
  // 概览卡片本身受 ai:overview:list 控制，未授权账号不会渲染，也不会触发预加载
  if (path !== AI_PATH.overview || !hasOverview.value) {
    return;
  }
  import('@/views/ai/overview/index.vue').catch(() => {});
};

const go = (path: string) => {
  // 不能用 router.resolve().matched 判断：常量路由里的 404 捕获会匹配任意路径
  if (!router.getRoutes().some(route => route.path === path)) {
    modal.msgWarning('没有访问该页面的权限，请联系管理员分配菜单');
    return;
  }
  router.push(path);
};

onMounted(loadSummary);
</script>

<style lang="scss" scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.hero-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding: 28px 30px;
  border-radius: 28px;
  border: 1px solid var(--app-surface-border);
  background: radial-gradient(circle at top left, rgba(53, 109, 255, 0.16), transparent 32%), var(--app-surface-bg);
  box-shadow: var(--app-shadow-sm);
  backdrop-filter: blur(18px);
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;

  h1 {
    margin: 0;
    font-size: clamp(26px, 3.4vw, 38px);
    line-height: 1.1;
    letter-spacing: -0.03em;
    color: var(--app-text-title);
  }

  p {
    margin: 0;
    max-width: 760px;
    color: var(--app-text-muted);
    font-size: 14px;
    line-height: 1.8;
  }
}

.hero-kicker {
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--app-text-muted);
}

.hero-side {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.hero-title {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--app-surface-border);
  color: var(--app-text-muted);
  font-size: 12px;
  background: rgba(127, 127, 127, 0.06);
}

.panel-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--app-text-muted);
}

.panel-heading {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;

  h3 {
    margin: 4px 0 0;
    font-size: 16px;
    color: var(--app-text-title);
  }
}

.panel-hint {
  font-size: 12px;
  color: var(--app-text-muted);
}

.guide-panel {
  :deep(.el-card__body) {
    padding: 20px 24px 24px;
  }

  h3 {
    margin: 4px 0 6px;
    font-size: 18px;
    color: var(--app-text-title);
  }

  p {
    margin: 0;
    color: var(--app-text-muted);
    font-size: 13px;
  }
}

.guide-steps {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  margin-top: 16px;
}

.guide-step {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
  padding: 16px 18px;
  border-radius: 16px;
  border: 1px solid var(--app-surface-border);
  background: rgba(127, 127, 127, 0.04);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    transform 0.2s ease;

  &:hover {
    border-color: rgba(53, 109, 255, 0.4);
    transform: translateY(-2px);
  }

  strong {
    color: var(--app-text-title);
    font-size: 14px;
  }

  span {
    color: var(--app-text-muted);
    font-size: 12px;
    line-height: 1.6;
  }
}

.step-index {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--app-text-muted);
}

.summary-panel,
.todo-panel {
  height: 100%;
}

.summary-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.summary-metrics {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.summary-metric {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(127, 127, 127, 0.05);

  span {
    font-size: 12px;
    color: var(--app-text-muted);
  }

  strong {
    font-size: 22px;
    font-weight: 700;
    color: var(--app-text-title);
  }
}

.tone-success {
  color: #22c1a4 !important;
}

.tone-danger {
  color: #ef5b6b !important;
}

.spark-wrap {
  position: relative;
  height: 72px;
}

.spark {
  width: 100%;
  height: 72px;
}

.spark-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--app-text-muted);
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.todo-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: rgba(127, 127, 127, 0.05);
  color: inherit;
  cursor: pointer;
  transition: border-color 0.2s ease;

  &:hover {
    border-color: rgba(53, 109, 255, 0.35);
  }
}

.todo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4f7cff;
  flex: none;

  &.warning {
    background: #f5a524;
  }

  &.danger {
    background: #ef5b6b;
  }

  &.success {
    background: #22c1a4;
  }
}

.todo-label {
  flex: 1;
  font-size: 13px;
  color: var(--app-text-title);
  text-align: left;
}

.todo-count {
  font-size: 13px;
  font-weight: 600;
  color: var(--app-text-muted);
}

.todo-empty,
.entry-empty {
  padding: 24px 0;
  text-align: center;
  font-size: 13px;
  color: var(--app-text-muted);
}

.entry-group + .entry-group {
  margin-top: 18px;
}

.entry-group-title {
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--app-text-title);
}

.entry-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
}

.entry-card {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid var(--app-surface-border);
  background: rgba(127, 127, 127, 0.04);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    transform 0.2s ease;

  &:hover {
    border-color: rgba(53, 109, 255, 0.4);
    transform: translateY(-2px);
  }
}

.entry-icon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: rgba(53, 109, 255, 0.12);
  color: #4f7cff;
  font-size: 18px;
}

.entry-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong {
    font-size: 14px;
    color: var(--app-text-title);
  }

  span {
    font-size: 12px;
    color: var(--app-text-muted);
  }
}

.about-grid {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.about-block {
  h3 {
    margin: 4px 0 6px;
    font-size: 15px;
    color: var(--app-text-title);
  }

  p {
    margin: 0;
    font-size: 13px;
    line-height: 1.7;
    color: var(--app-text-muted);
  }
}

.about-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;

  a {
    font-size: 13px;
    color: #4f7cff;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

@media (max-width: 991px) {
  .summary-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .hero-panel {
    padding: 20px;
    border-radius: 22px;
  }
}

html.dark {
  .hero-panel {
    background: radial-gradient(circle at top left, rgba(53, 109, 255, 0.18), transparent 32%), var(--app-surface-bg);
  }
}
</style>
