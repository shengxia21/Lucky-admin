<template>
  <el-row :gutter="12" class="overview-row metric-row">
    <el-col v-for="card in cards" :key="card.label" :xs="24" :sm="12" :lg="card.span">
      <el-card shadow="hover" class="metric-card">
        <div class="metric-label">{{ card.label }}</div>
        <div class="metric-value" :class="card.tone">{{ card.value }}</div>
        <div class="metric-hint">{{ card.hint }}</div>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup name="OverviewMetricCards" lang="ts">
import type { OverviewStatCard } from '../types';

interface Props {
  cards: OverviewStatCard[];
}

defineProps<Props>();
</script>

<style lang="scss" scoped>
.overview-row {
  margin-bottom: 12px;
}

.metric-card {
  :deep(.el-card__body) {
    padding: 16px 18px;
  }
}

.metric-label {
  font-size: 13px;
  color: var(--app-text-muted);
}

.metric-value {
  margin-top: 6px;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--app-text-title);
}

.metric-hint {
  margin-top: 4px;
  font-size: 12px;
  color: var(--app-text-muted);
}

.tone-success {
  color: #22c1a4;
}

.tone-danger {
  color: #ef5b6b;
}

@media (max-width: 991px) {
  .metric-row .el-col {
    margin-bottom: 12px;
  }
}
</style>
