import { computed, ref } from 'vue';
import type { OverviewDashboard, OverviewQuery } from '@/api/ai/overview/types';
import { getOverviewDashboard } from '@/api/ai/overview';
import { useLoading } from '@/hooks/async/useLoading';
import { buildDailyBuckets, buildHourlyBuckets } from '@/utils/chartBuckets';
import { parseTime } from '@/utils/common';
import { formatCost } from '@/utils/format';
import { AiQuotaPeriodEnum } from '@/enums/ai';
import type { OverviewStatCard, RangeKey, SourceKey } from '../types';

/**
 * 概览页数据状态与统计口径
 * <p>
 * 负责时间范围、流量口径、统计卡片与图表序列的派生，不包含 ECharts 实例管理。
 */
export function useOverviewData() {
  const { loading, withLoading } = useLoading(true);

  const range = ref<RangeKey>('7d');
  const source = ref<SourceKey>('prod');
  const dashboard = ref<OverviewDashboard>();

  const rangeLabel = computed(() => {
    if (range.value === 'today') return '今日';
    if (range.value === '7d') return '近 7 天';
    return '近 30 天';
  });

  const trendGranularity = computed(() => (range.value === 'today' ? '按小时' : '按天'));

  const formatNumber = (value?: number | null) => Number(value ?? 0).toLocaleString();

  const limitText = (limit?: number) => (limit && limit > 0 ? formatNumber(limit) : '不限');

  const percentColor = (value: number) => {
    if (value >= 90) return '#ef5b6b';
    if (value >= 70) return '#f5a524';
    return '#22c1a4';
  };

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

  const statCards = computed<OverviewStatCard[]>(() => {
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

  return {
    loading,
    range,
    source,
    dashboard,
    rangeLabel,
    trendGranularity,
    formatNumber,
    limitText,
    percentColor,
    getData,
    statCards,
    monthlyQuota,
    tokenPercent,
    costPercent,
    tokenPercentColor,
    costPercentColor,
    rangeDays,
    trendBuckets,
    trendSeries,
    evalBuckets,
    evalSeries,
    evalRunCount,
    hasTrend,
    hasScenes,
    hasModels,
    hasApproval,
    hasFailures,
    hasRanking,
    hasDocuments,
    hasEvalRuns
  };
}
