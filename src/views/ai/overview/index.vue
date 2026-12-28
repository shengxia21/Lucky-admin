<template>
  <div class="p-2 app-container ai-overview-page">
    <overview-hero v-model:source="source" v-model:range="range" :loading="loading" @refresh="getData" />

    <overview-metric-cards :cards="statCards" />

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :lg="16">
        <overview-chart-card kicker="Traffic" title="调用与 Token 趋势" :has-data="hasTrend" empty-text="暂无调用数据">
          <template #extra>
            <span class="chart-hint">{{ rangeLabel }} · {{ trendGranularity }}</span>
          </template>
          <div ref="trendEl" class="chart chart-lg"></div>
        </overview-chart-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <overview-chart-card kicker="Scenes" title="场景分布" :has-data="hasScenes" empty-text="暂无场景数据">
          <div ref="sceneEl" class="chart chart-lg"></div>
        </overview-chart-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :lg="10">
        <overview-chart-card kicker="Cost" title="模型成本构成" :has-data="hasModels" empty-text="暂无模型调用">
          <template #extra>
            <span class="chart-hint">按成本降序 Top 8</span>
          </template>
          <div ref="modelEl" class="chart chart-md"></div>
        </overview-chart-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="7">
        <overview-quota-panel :quota="monthlyQuota" :source="source" />
      </el-col>
      <el-col :xs="24" :sm="12" :lg="7">
        <overview-chart-card kicker="Approval" title="工具审批状态" :has-data="hasApproval" empty-text="暂无工具调用">
          <template #extra>
            <el-tag v-if="dashboard?.pendingApprovals" type="warning" effect="light">
              待审批 {{ dashboard.pendingApprovals }}
            </el-tag>
          </template>
          <div ref="approvalEl" class="chart chart-md"></div>
        </overview-chart-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :sm="12" :lg="8">
        <overview-chart-card kicker="Failures" title="失败原因 Top" :has-data="hasFailures" empty-text="当前范围没有失败调用">
          <div ref="failureEl" class="chart chart-sm"></div>
        </overview-chart-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="8">
        <overview-chart-card kicker="Consumers" title="用户消耗 Top" :has-data="hasRanking" empty-text="暂无用户调用">
          <div ref="rankingEl" class="chart chart-sm"></div>
        </overview-chart-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <overview-chart-card kicker="Knowledge" title="知识库健康" :has-data="hasDocuments" empty-text="暂无知识库文档">
          <template #extra>
            <span class="chart-hint">
              {{ formatNumber(dashboard?.documentCount) }} 文档 / {{ formatNumber(dashboard?.chunkCount) }} 分片
            </span>
          </template>
          <div ref="documentEl" class="chart chart-sm"></div>
        </overview-chart-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :span="24">
        <overview-chart-card kicker="Quality" title="评测质量趋势" :has-data="hasEvalRuns" empty-text="还没有评测批次">
          <template #extra>
            <span class="chart-hint">{{ evalBuckets.length }} 天 · {{ evalRunCount }} 个已完成批次</span>
          </template>
          <div ref="evalEl" class="chart chart-sm"></div>
        </overview-chart-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="AiOverview" lang="ts">
import { onMounted, watch } from 'vue';
import OverviewChartCard from './components/OverviewChartCard.vue';
import OverviewHero from './components/OverviewHero.vue';
import OverviewMetricCards from './components/OverviewMetricCards.vue';
import OverviewQuotaPanel from './components/OverviewQuotaPanel.vue';
import { useOverviewCharts } from './composables/useOverviewCharts';
import { useOverviewData } from './composables/useOverviewData';

const {
  loading,
  range,
  source,
  dashboard,
  rangeLabel,
  trendGranularity,
  formatNumber,
  getData,
  statCards,
  monthlyQuota,
  trendSeries,
  evalSeries,
  evalBuckets,
  evalRunCount,
  hasTrend,
  hasScenes,
  hasModels,
  hasApproval,
  hasFailures,
  hasRanking,
  hasDocuments,
  hasEvalRuns
} = useOverviewData();

const { trendEl, sceneEl, modelEl, approvalEl, failureEl, rankingEl, documentEl, evalEl } = useOverviewCharts({
  dashboard,
  trendSeries,
  evalSeries
});

watch([range, source], getData);

onMounted(getData);
</script>

<style lang="scss" scoped>
.ai-overview-page {
  display: flex;
  flex-direction: column;
}

.overview-row {
  margin-bottom: 12px;
}

.chart-hint {
  font-size: 12px;
  color: var(--app-text-muted);
  white-space: nowrap;
}

.chart {
  width: 100%;
}

.chart-lg {
  height: 320px;
}

.chart-md {
  height: 280px;
}

.chart-sm {
  height: 240px;
}
</style>
