<template>
  <el-card shadow="hover" class="chart-panel">
    <template #header>
      <div class="chart-heading">
        <div>
          <span class="panel-kicker">Quota</span>
          <h3>全局配额</h3>
        </div>
      </div>
    </template>
    <div v-if="quota" class="quota-board">
      <div class="quota-item">
        <el-progress
          type="dashboard"
          :percentage="tokenPercent"
          :width="112"
          :color="tokenPercentColor"
          :stroke-width="10"
        >
          <template #default="{ percentage }">
            <div class="quota-value">{{ percentage }}%</div>
            <div class="quota-label">Token</div>
          </template>
        </el-progress>
        <div class="quota-meta">
          {{ formatNumber(quota.usedTokens) }} / {{ limitText(quota.tokenLimit) }}
        </div>
      </div>
      <div class="quota-item">
        <el-progress
          type="dashboard"
          :percentage="costPercent"
          :width="112"
          :color="costPercentColor"
          :stroke-width="10"
        >
          <template #default="{ percentage }">
            <div class="quota-value">{{ percentage }}%</div>
            <div class="quota-label">成本</div>
          </template>
        </el-progress>
        <div class="quota-meta">
          {{ formatCost(quota.usedCost) }} / {{ limitText(quota.costLimit) }}
        </div>
      </div>
    </div>
    <div v-else class="quota-empty">{{ source === 'eval' ? '评测流量不占用生产配额' : '未配置全局月度配额' }}</div>
  </el-card>
</template>

<script setup name="OverviewQuotaPanel" lang="ts">
import { computed } from 'vue';
import type { OverviewQuota } from '@/api/ai/overview/types';
import { formatCost } from '@/utils/format';
import type { SourceKey } from '../types';

interface Props {
  quota?: OverviewQuota;
  source: SourceKey;
}

const props = defineProps<Props>();

const formatNumber = (value?: number | null) => Number(value ?? 0).toLocaleString();

const limitText = (limit?: number) => (limit && limit > 0 ? formatNumber(limit) : '不限');

const percent = (used?: number, limit?: number) => {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round(((used ?? 0) / limit) * 100));
};

const tokenPercent = computed(() => percent(props.quota?.usedTokens, props.quota?.tokenLimit));
const costPercent = computed(() => percent(props.quota?.usedCost, props.quota?.costLimit));

const percentColor = (value: number) => {
  if (value >= 90) return '#ef5b6b';
  if (value >= 70) return '#f5a524';
  return '#22c1a4';
};

const tokenPercentColor = computed(() => percentColor(tokenPercent.value));
const costPercentColor = computed(() => percentColor(costPercent.value));
</script>

<style lang="scss" scoped>
.chart-panel {
  height: 100%;

  :deep(.el-card__body) {
    padding: 12px 16px 16px;
  }
}

.chart-heading {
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

.panel-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--app-text-muted);
}

.quota-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  font-size: 13px;
  color: var(--app-text-muted);
}

.quota-board {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-around;
  min-height: 280px;
}

.quota-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
}

.quota-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--app-text-title);
}

.quota-label {
  margin-top: 2px;
  font-size: 12px;
  color: var(--app-text-muted);
}

.quota-meta {
  font-size: 12px;
  color: var(--app-text-muted);
  text-align: center;
}
</style>
