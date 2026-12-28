<template>
  <div class="p-2 app-container ai-overview-page">
    <el-card shadow="hover" class="overview-hero">
      <div class="hero-shell">
        <div class="hero-copy">
          <span class="panel-kicker">Operations Overview</span>
          <h3>AI 运营概览</h3>
          <p>调用、成本、配额、审批、知识库与评测的统一视图；点击上方时间范围与流量口径切换统计范围。</p>
        </div>
        <div class="hero-actions">
          <el-radio-group v-model="source" size="default">
            <el-radio-button value="prod">生产</el-radio-button>
            <el-radio-button value="eval">评测</el-radio-button>
            <el-radio-button value="all">全部</el-radio-button>
          </el-radio-group>
          <el-radio-group v-model="range" size="default">
            <el-radio-button value="today">今日</el-radio-button>
            <el-radio-button value="7d">近 7 天</el-radio-button>
            <el-radio-button value="30d">近 30 天</el-radio-button>
          </el-radio-group>
          <el-button icon="Refresh" :loading="loading" @click="getData">刷新</el-button>
        </div>
      </div>
    </el-card>

    <el-row :gutter="12" class="overview-row metric-row">
      <el-col v-for="card in statCards" :key="card.label" :xs="24" :sm="12" :lg="card.span">
        <el-card shadow="hover" class="metric-card">
          <div class="metric-label">{{ card.label }}</div>
          <div class="metric-value" :class="card.tone">{{ card.value }}</div>
          <div class="metric-hint">{{ card.hint }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :lg="16">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Traffic</span>
                <h3>调用与 Token 趋势</h3>
              </div>
              <span class="chart-hint">{{ rangeLabel }} · {{ trendGranularity }}</span>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="trendEl" class="chart chart-lg"></div>
            <div v-if="!hasTrend" class="chart-empty">暂无调用数据</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Scenes</span>
                <h3>场景分布</h3>
              </div>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="sceneEl" class="chart chart-lg"></div>
            <div v-if="!hasScenes" class="chart-empty">暂无场景数据</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :lg="10">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Cost</span>
                <h3>模型成本构成</h3>
              </div>
              <span class="chart-hint">按成本降序 Top 8</span>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="modelEl" class="chart chart-md"></div>
            <div v-if="!hasModels" class="chart-empty">暂无模型调用</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="7">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Quota</span>
                <h3>全局配额</h3>
              </div>
            </div>
          </template>
          <div v-if="monthlyQuota" class="quota-board">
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
                {{ formatNumber(monthlyQuota.usedTokens) }} / {{ limitText(monthlyQuota.tokenLimit) }}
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
                {{ formatCost(monthlyQuota.usedCost) }} / {{ limitText(monthlyQuota.costLimit) }}
              </div>
            </div>
          </div>
          <div v-else class="quota-empty">{{ source === 'eval' ? '评测流量不占用生产配额' : '未配置全局月度配额' }}</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="7">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Approval</span>
                <h3>工具审批状态</h3>
              </div>
              <el-tag v-if="dashboard?.pendingApprovals" type="warning" effect="light">
                待审批 {{ dashboard.pendingApprovals }}
              </el-tag>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="approvalEl" class="chart chart-md"></div>
            <div v-if="!hasApproval" class="chart-empty">暂无工具调用</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :xs="24" :sm="12" :lg="8">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Failures</span>
                <h3>失败原因 Top</h3>
              </div>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="failureEl" class="chart chart-sm"></div>
            <div v-if="!hasFailures" class="chart-empty">当前范围没有失败调用</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :lg="8">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Consumers</span>
                <h3>用户消耗 Top</h3>
              </div>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="rankingEl" class="chart chart-sm"></div>
            <div v-if="!hasRanking" class="chart-empty">暂无用户调用</div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="8">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Knowledge</span>
                <h3>知识库健康</h3>
              </div>
              <span class="chart-hint">
                {{ formatNumber(dashboard?.documentCount) }} 文档 / {{ formatNumber(dashboard?.chunkCount) }} 分片
              </span>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="documentEl" class="chart chart-sm"></div>
            <div v-if="!hasDocuments" class="chart-empty">暂无知识库文档</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="12" class="overview-row">
      <el-col :span="24">
        <el-card shadow="hover" class="chart-panel">
          <template #header>
            <div class="chart-heading">
              <div>
                <span class="panel-kicker">Quality</span>
                <h3>评测质量趋势</h3>
              </div>
              <span class="chart-hint">{{ evalBuckets.length }} 天 · {{ evalRunCount }} 个已完成批次</span>
            </div>
          </template>
          <div class="chart-wrap">
            <div ref="evalEl" class="chart chart-sm"></div>
            <div v-if="!hasEvalRuns" class="chart-empty">还没有评测批次</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="AiOverview" lang="ts">
import type { OverviewDashboard, OverviewQuery } from '@/api/ai/overview/types';
import { getOverviewDashboard } from '@/api/ai/overview';
import { useLoading } from '@/hooks/async/useLoading';
import { chartPalette, useChartTheme, useEcharts } from '@/hooks/chart/useEcharts';
import { buildDailyBuckets, buildHourlyBuckets } from '@/utils/chartBuckets';
import { parseTime } from '@/utils/common';
import { formatCost } from '@/utils/format';
import { AiQuotaPeriodEnum } from '@/enums/ai';

type RangeKey = 'today' | '7d' | '30d';
type SourceKey = 'prod' | 'eval' | 'all';

const { loading, withLoading } = useLoading(true);
const { textColor, axisColor, tooltipBg } = useChartTheme();

const range = ref<RangeKey>('7d');
const source = ref<SourceKey>('prod');
const dashboard = ref<OverviewDashboard>();

const rangeLabel = computed(() => {
  if (range.value === 'today') return '今日';
  if (range.value === '7d') return '近 7 天';
  return '近 30 天';
});

const trendGranularity = computed(() => (range.value === 'today' ? '按小时' : '按天'));

const buildQuery = (): OverviewQuery => {
  const end = new Date();
  const begin = new Date(end);
  begin.setHours(0, 0, 0, 0);
  if (range.value !== 'today') {
    begin.setDate(begin.getDate() - (range.value === '7d' ? 6 : 29));
  }
  return {
    beginTime: parseTime(begin, '{y}-{m}-{d} {h}:{i}:{s}') as string,
    endTime: parseTime(end, '{y}-{m}-{d} {h}:{i}:{s}') as string,
    granularity: range.value === 'today' ? 'hour' : 'day',
    source: source.value
  };
};

const getData = async () => {
  await withLoading(async () => {
    const res = await getOverviewDashboard(buildQuery());
    dashboard.value = res.data;
  });
};

const statCards = computed(() => {
  const metrics = dashboard.value?.metrics;
  return [
    { label: '调用总数', value: formatNumber(metrics?.calls), hint: `${rangeLabel.value}累计`, tone: '', span: 5 },
    {
      label: '成功率',
      value: `${metrics?.successRate ?? 0}%`,
      hint: '成功调用 / 总调用',
      tone: (metrics?.successRate ?? 0) >= 95 ? 'tone-success' : 'tone-danger',
      span: 5
    },
    { label: 'Token 用量', value: formatNumber(metrics?.tokens), hint: '输入 + 输出', tone: '', span: 5 },
    { label: '成本', value: formatCost(metrics?.cost), hint: '按模型单价累计', tone: '', span: 5 },
    { label: '平均耗时', value: `${formatNumber(metrics?.avgLatency)} ms`, hint: '单次调用均值', tone: '', span: 4 }
  ];
});

const monthlyQuota = computed(() => {
  const quotas = dashboard.value?.quotas ?? [];
  return quotas.find(quota => quota.period === AiQuotaPeriodEnum.MONTHLY) ?? quotas[0];
});

const percent = (used?: number, limit?: number) => {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.round(((used ?? 0) / limit) * 100));
};

const tokenPercent = computed(() => percent(monthlyQuota.value?.usedTokens, monthlyQuota.value?.tokenLimit));
const costPercent = computed(() => percent(monthlyQuota.value?.usedCost, monthlyQuota.value?.costLimit));
const tokenPercentColor = computed(() => percentColor(tokenPercent.value));
const costPercentColor = computed(() => percentColor(costPercent.value));

const rangeDays = computed(() => (range.value === 'today' ? 1 : range.value === '7d' ? 7 : 30));
const trendBuckets = computed(() =>
  range.value === 'today' ? buildHourlyBuckets() : buildDailyBuckets(rangeDays.value)
);
const trendSeries = computed(() => {
  const pointMap = new Map((dashboard.value?.trend ?? []).map(point => [point.bucket, point]));
  return trendBuckets.value.map(bucket => ({
    bucket,
    calls: pointMap.get(bucket)?.calls ?? 0,
    tokens: pointMap.get(bucket)?.tokens ?? 0
  }));
});
const evalBuckets = computed(() => buildDailyBuckets(rangeDays.value));
const evalSeries = computed(() => {
  const pointMap = new Map((dashboard.value?.evalTrend ?? []).map(point => [point.bucket, point]));
  return evalBuckets.value.map(bucket => {
    const point = pointMap.get(bucket);
    return {
      bucket,
      passRate: point?.passRate ?? 0,
      docHitRate: point?.docHitRate ?? 0,
      runCount: point?.runCount ?? 0
    };
  });
});
const evalRunCount = computed(() => evalSeries.value.reduce((total, point) => total + point.runCount, 0));
const hasTrend = computed(() => trendBuckets.value.length > 0);
const hasScenes = computed(() => (dashboard.value?.scenes?.length ?? 0) > 0);
const hasModels = computed(() => (dashboard.value?.models?.length ?? 0) > 0);
const hasApproval = computed(() => (dashboard.value?.approvalStatus?.length ?? 0) > 0);
const hasFailures = computed(() => (dashboard.value?.failureReasons?.length ?? 0) > 0);
const hasRanking = computed(() => (dashboard.value?.userRanking?.length ?? 0) > 0);
const hasDocuments = computed(() => (dashboard.value?.docParseStatus?.length ?? 0) > 0);
const hasEvalRuns = computed(() => evalBuckets.value.length > 0);

const tooltipStyle = computed(() => ({
  backgroundColor: tooltipBg.value,
  borderWidth: 0,
  textStyle: { color: textColor.value },
  // 慢速移动时默认 0.4s 的浮层过渡会产生拖影，关闭显示/隐藏与位置过渡
  transitionDuration: 0,
  displayTransition: false,
  // 限制浮层在图表容器内，避免靠近卡片边缘时改变页面滚动区域造成抖动
  confine: true,
  extraCssText:
    'pointer-events: none; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16); border-radius: 8px; max-width: 360px; white-space: normal; word-break: break-all;'
}));

const trendEl = ref<HTMLElement>();
useEcharts(trendEl, () => {
  const points = trendSeries.value;
  return {
    color: [chartPalette[0], chartPalette[1]],
    tooltip: { trigger: 'axis', axisPointer: { type: 'line', animation: false }, ...tooltipStyle.value },
    legend: { top: 0, left: 'center', textStyle: { color: textColor.value } },
    grid: { left: 10, right: 18, top: 36, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map(point => point.bucket),
      axisLine: { lineStyle: { color: axisColor.value } },
      axisTick: { show: false },
      axisLabel: { color: textColor.value }
    },
    yAxis: [
      {
        type: 'value',
        name: '调用',
        nameTextStyle: { color: textColor.value },
        axisLabel: { color: textColor.value },
        splitLine: { lineStyle: { color: axisColor.value } }
      },
      {
        type: 'value',
        name: 'Token',
        nameTextStyle: { color: textColor.value },
        axisLabel: { color: textColor.value },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '调用数',
        type: 'line',
        smooth: true,
        showSymbol: false,
        areaStyle: { opacity: 0.12 },
        data: points.map(point => point.calls)
      },
      {
        name: 'Token',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        showSymbol: false,
        data: points.map(point => point.tokens)
      }
    ]
  };
});

const sceneEl = ref<HTMLElement>();
useEcharts(sceneEl, () => ({
  color: chartPalette,
  tooltip: { trigger: 'item', ...tooltipStyle.value },
  legend: { bottom: 0, left: 'center', textStyle: { color: textColor.value } },
  series: [
    {
      type: 'pie',
      radius: ['46%', '70%'],
      center: ['50%', '44%'],
      avoidLabelOverlap: true,
      itemStyle: { borderWidth: 2, borderColor: 'transparent' },
      label: { show: false },
      data: (dashboard.value?.scenes ?? []).map(item => ({ name: item.label, value: item.count }))
    }
  ]
}));

const modelEl = ref<HTMLElement>();
useEcharts(modelEl, () => {
  const models = (dashboard.value?.models ?? []).toSorted((a, b) => (b.cost ?? 0) - (a.cost ?? 0)).slice(0, 8);
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', animation: false },
      valueFormatter: (value: number) => formatCost(value),
      ...tooltipStyle.value
    },
    grid: { left: '30%', right: 18, top: 12, bottom: 8 },
    xAxis: {
      type: 'value',
      axisLabel: { color: textColor.value },
      splitLine: { lineStyle: { color: axisColor.value } }
    },
    yAxis: {
      type: 'category',
      data: models.map(item => item.label),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: textColor.value, width: 110, overflow: 'truncate' }
    },
    series: [
      {
        type: 'bar',
        barMaxWidth: 28,
        barCategoryGap: '20%',
        data: models.map(item => item.cost ?? 0),
        itemStyle: { borderRadius: [0, 6, 6, 0], color: chartPalette[0] }
      }
    ]
  };
});

const approvalEl = ref<HTMLElement>();
useEcharts(approvalEl, () => ({
  color: [chartPalette[2], chartPalette[0], chartPalette[3], chartPalette[1], chartPalette[4]],
  tooltip: { trigger: 'item', ...tooltipStyle.value },
  legend: { bottom: 0, left: 'center', textStyle: { color: textColor.value } },
  series: [
    {
      type: 'pie',
      radius: ['44%', '68%'],
      center: ['50%', '43%'],
      itemStyle: { borderWidth: 2, borderColor: 'transparent' },
      label: { show: false },
      data: (dashboard.value?.approvalStatus ?? []).map(item => ({ name: item.label, value: item.count }))
    }
  ]
}));

const failureEl = ref<HTMLElement>();
useEcharts(failureEl, () => {
  const reasons = (dashboard.value?.failureReasons ?? []).toReversed();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow', animation: false }, ...tooltipStyle.value },
    grid: { left: '30%', right: 18, top: 12, bottom: 8 },
    xAxis: {
      type: 'value',
      axisLabel: { color: textColor.value },
      splitLine: { lineStyle: { color: axisColor.value } }
    },
    yAxis: {
      type: 'category',
      data: reasons.map(item => item.reason),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: textColor.value, width: 110, overflow: 'truncate' }
    },
    series: [
      {
        type: 'bar',
        barMaxWidth: 28,
        barCategoryGap: '20%',
        data: reasons.map(item => item.count),
        itemStyle: { borderRadius: [0, 6, 6, 0], color: chartPalette[3] }
      }
    ]
  };
});

const rankingEl = ref<HTMLElement>();
useEcharts(rankingEl, () => {
  const ranking = (dashboard.value?.userRanking ?? []).toReversed();
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow', animation: false }, ...tooltipStyle.value },
    grid: { left: '30%', right: 18, top: 12, bottom: 8 },
    xAxis: {
      type: 'value',
      axisLabel: { color: textColor.value },
      splitLine: { lineStyle: { color: axisColor.value } }
    },
    yAxis: {
      type: 'category',
      data: ranking.map(item => item.userName || `用户 ${item.userId}`),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: textColor.value, width: 110, overflow: 'truncate' }
    },
    series: [
      {
        type: 'bar',
        barMaxWidth: 28,
        barCategoryGap: '20%',
        data: ranking.map(item => item.calls),
        itemStyle: { borderRadius: [0, 6, 6, 0], color: chartPalette[1] }
      }
    ]
  };
});

const documentEl = ref<HTMLElement>();
useEcharts(documentEl, () => ({
  color: [chartPalette[2], chartPalette[5], chartPalette[1], chartPalette[3]],
  tooltip: { trigger: 'item', ...tooltipStyle.value },
  legend: { bottom: 0, left: 'center', textStyle: { color: textColor.value } },
  series: [
    {
      type: 'pie',
      radius: ['46%', '70%'],
      center: ['50%', '43%'],
      itemStyle: { borderWidth: 2, borderColor: 'transparent' },
      label: { show: false },
      data: (dashboard.value?.docParseStatus ?? [])
        .filter(item => item.docCount > 0)
        .map(item => ({ name: item.label, value: item.docCount }))
    }
  ]
}));

const evalEl = ref<HTMLElement>();
useEcharts(evalEl, () => {
  const points = evalSeries.value;
  return {
    color: [chartPalette[0], chartPalette[1]],
    tooltip: { trigger: 'axis', axisPointer: { type: 'line', animation: false }, ...tooltipStyle.value },
    legend: { top: 0, right: 0, textStyle: { color: textColor.value } },
    grid: { left: 10, right: 18, top: 36, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: points.map(point => point.bucket),
      axisLine: { lineStyle: { color: axisColor.value } },
      axisTick: { show: false },
      axisLabel: { color: textColor.value, hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      max: 100,
      axisLabel: { color: textColor.value, formatter: '{value}%' },
      splitLine: { lineStyle: { color: axisColor.value } }
    },
    series: [
      {
        name: '通过率',
        type: 'line',
        smooth: true,
        showSymbol: true,
        data: points.map(point => point.passRate)
      },
      {
        name: '引用命中率',
        type: 'line',
        smooth: true,
        showSymbol: true,
        data: points.map(point => point.docHitRate)
      }
    ]
  };
});

const formatNumber = (value?: number | null) => Number(value ?? 0).toLocaleString();

const limitText = (limit?: number) => (limit && limit > 0 ? formatNumber(limit) : '不限');

const percentColor = (value: number) => {
  if (value >= 90) return '#ef5b6b';
  if (value >= 70) return '#f5a524';
  return '#22c1a4';
};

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

.chart-hint {
  font-size: 12px;
  color: var(--app-text-muted);
  white-space: nowrap;
}

.chart-wrap {
  position: relative;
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

@media (max-width: 991px) {
  .metric-row .el-col {
    margin-bottom: 12px;
  }
}
</style>
