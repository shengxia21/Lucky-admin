<template>
  <el-card shadow="hover" class="overview-hero">
    <div class="hero-shell">
      <div class="hero-copy">
        <span class="panel-kicker">Operations Overview</span>
        <h3>AI 运营概览</h3>
        <p>调用、成本、配额、审批、知识库与评测的统一视图；点击上方时间范围与流量口径切换统计范围。</p>
      </div>
      <div class="hero-actions">
        <el-radio-group :model-value="source" size="default" @update:model-value="emit('update:source', $event as SourceKey)">
          <el-radio-button value="prod">生产</el-radio-button>
          <el-radio-button value="eval">评测</el-radio-button>
          <el-radio-button value="all">全部</el-radio-button>
        </el-radio-group>
        <el-radio-group :model-value="range" size="default" @update:model-value="emit('update:range', $event as RangeKey)">
          <el-radio-button value="today">今日</el-radio-button>
          <el-radio-button value="7d">近 7 天</el-radio-button>
          <el-radio-button value="30d">近 30 天</el-radio-button>
        </el-radio-group>
        <el-button icon="Refresh" :loading="loading" @click="emit('refresh')">刷新</el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup name="OverviewHero" lang="ts">
import type { RangeKey, SourceKey } from '../types';

interface Props {
  source: SourceKey;
  range: RangeKey;
  loading: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  'update:source': [value: SourceKey];
  'update:range': [value: RangeKey];
  refresh: [];
}>();
</script>

<style lang="scss" scoped>
.overview-hero {
  margin-bottom: 12px;

  :deep(.el-card__body) {
    padding: 18px 22px;
  }
}

.hero-shell {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.hero-copy {
  h3 {
    margin: 4px 0 6px;
    font-size: 22px;
    color: var(--app-text-title);
  }

  p {
    margin: 0;
    color: var(--app-text-muted);
    font-size: 13px;
  }
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.panel-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--app-text-muted);
}
</style>
