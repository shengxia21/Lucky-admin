<template>
  <div class="p-2 app-container showcase-page">
    <el-card shadow="hover" class="intro-card">
      <div class="intro">
        <div>
          <span class="panel-kicker">Showcase</span>
          <h3>样板间</h3>
          <p>
            三个开箱即用的场景，分别覆盖「检索增强」「工具调用 + 人工审批」「基础对话」。
            种子数据已随建表脚本预置，按下面的步骤即可完整跑通。
          </p>
        </div>
        <el-tag type="info" effect="plain">执行 lucky_ai.sql 后自动可用</el-tag>
      </div>
    </el-card>

    <el-row :gutter="16" class="scene-row">
      <el-col v-for="scene in scenes" :key="scene.key" :lg="8" :md="24" :xs="24">
        <el-card shadow="hover" class="scene-card" :class="scene.key">
          <div class="scene-head">
            <div class="scene-icon">
              <el-icon><component :is="scene.icon" /></el-icon>
            </div>
            <div>
              <div class="scene-title">{{ scene.title }}</div>
              <el-tag :type="scene.tagType" size="small" effect="plain">{{ scene.tag }}</el-tag>
            </div>
          </div>

          <p class="scene-desc">{{ scene.description }}</p>

          <div class="block">
            <div class="block-title">覆盖能力</div>
            <ul class="points">
              <li v-for="point in scene.points" :key="point">{{ point }}</li>
            </ul>
          </div>

          <div class="block">
            <div class="block-title">体验步骤</div>
            <ol class="steps">
              <li v-for="step in scene.steps" :key="step">{{ step }}</li>
            </ol>
          </div>

          <el-button class="scene-action" type="primary" plain :icon="scene.icon" @click="go(scene.path)">
            {{ scene.action }}
          </el-button>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover" class="note-card">
      <template #header>
        <div class="table-heading">
          <span class="panel-kicker">Notes</span>
          <h3>演示前确认</h3>
        </div>
      </template>
      <ul class="notes">
        <li>模型管理里至少有一条可用的对话模型，并配置好「chat」场景路由，否则三个场景都会提示模型未配置。</li>
        <li>知识库问答需要一条 <b>embedding</b> 模型（带维度），以及一份已上传并解析完成的文档。</li>
        <li>订单助手依赖演示接口 <code>/ai/demo/**</code>，仅用于本地体验；接真实订单服务时改工具配置里的 url 即可。</li>
        <li>退款工具是 <b>高风险</b>，会走人工审批：对话里会返回审批单号，到「审批中心」通过后才真正执行。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup name="AiShowcase" lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

interface Scene {
  key: string;
  title: string;
  tag: string;
  tagType: 'primary' | 'success' | 'warning';
  icon: string;
  description: string;
  points: string[];
  steps: string[];
  action: string;
  path: string;
}

const scenes: Scene[] = [
  {
    key: 'rag',
    title: '客服知识问答',
    tag: 'RAG · 检索增强',
    tagType: 'primary',
    icon: 'Search',
    description: '把产品手册、售后政策变成可问答的知识库，答案带引用出处，资料里没有就明确拒答。',
    points: ['文档解析与分片', '向量 + 关键词混合召回', 'RRF 融合与引用溯源'],
    steps: [
      '知识库页新建知识库，选择 embedding 模型',
      '上传一份 PDF 或 Word，等待状态变为「已就绪」',
      '到「知识库问答」提问，展开引用卡片看命中片段'
    ],
    action: '去提问',
    path: '/ai/rag'
  },
  {
    key: 'agent',
    title: '订单助手',
    tag: 'Agent · 工具调用',
    tagType: 'success',
    icon: 'ChatDotRound',
    description: '模型自主决定调用查询工具，退款这类不可逆动作自动转人工审批，审批通过后才执行。',
    points: ['动态工具装配与权限过滤', '高风险动作人工确认', '全链路调用留痕可回放'],
    steps: [
      '直接问「帮我查一下订单 A1001 的状态」，观察工具调用过程',
      '再问「帮我把订单 A1001 退款，尺寸不合适」',
      '到「审批中心」通过审批单，查看执行结果'
    ],
    action: '去对话',
    path: '/ai/agent-chat?agentId=2440000000000000001&agentName=订单助手'
  },
  {
    key: 'chat',
    title: '通用问答基线',
    tag: 'Chat · 模型直连',
    tagType: 'warning',
    icon: 'Cpu',
    description: '不带检索、不带工具的基础对话，用来验证模型接入与路由降级是否正常。',
    points: ['多厂商 OpenAI 兼容接入', '场景路由与失败降级', 'Token 用量与成本计量'],
    steps: [
      '到模型管理确认已配置 chat 场景路由',
      '打开对话页提问，观察耗时与 Token 统计',
      '到「评测中心」跑一次通用问答基线，看通过率'
    ],
    action: '去对话',
    path: '/ai/chat'
  }
];

const go = (path: string) => {
  router.push(path);
};
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.intro-card {
  margin-bottom: 16px;
}

.intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  h3 {
    margin: 4px 0 6px;
  }

  p {
    margin: 0;
    max-width: 720px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--el-text-color-regular);
  }
}

.scene-row {
  margin-bottom: 4px;
}

.scene-card {
  height: 100%;
  display: flex;
  flex-direction: column;

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
}

.scene-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}

.scene-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}

.scene-card.agent .scene-icon {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.scene-card.chat .scene-icon {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning);
}

.scene-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 4px;
}

.scene-desc {
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
  margin: 0 0 12px;
}

.block {
  margin-bottom: 10px;
}

.block-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 6px;
}

.points,
.steps {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.9;
  color: var(--el-text-color-regular);
}

.scene-action {
  margin-top: auto;
  width: 100%;
}

.note-card {
  margin-top: 16px;
}

.notes {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 2;
  color: var(--el-text-color-regular);

  code {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--el-fill-color);
    font-size: 12px;
  }
}
</style>
