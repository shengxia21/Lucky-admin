<template>
  <el-card shadow="hover" class="chart-panel">
    <template #header>
      <div class="chart-heading">
        <div>
          <span class="panel-kicker">{{ kicker }}</span>
          <h3>{{ title }}</h3>
        </div>
        <slot name="extra" />
      </div>
    </template>
    <div class="chart-wrap">
      <slot />
      <div v-if="!hasData" class="chart-empty">{{ emptyText }}</div>
    </div>
  </el-card>
</template>

<script setup name="OverviewChartCard" lang="ts">
interface Props {
  kicker: string;
  title: string;
  hasData: boolean;
  emptyText: string;
}

defineProps<Props>();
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

.chart-wrap {
  position: relative;
}

.chart-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--app-text-muted);
  pointer-events: none;
}
</style>
