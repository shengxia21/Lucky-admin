import type { Ref } from 'vue';
import type { OverviewDashboard } from '@/api/ai/overview/types';
import { chartPalette, useChartTheme, useEcharts } from '@/hooks/chart/useEcharts';
import { formatCost } from '@/utils/format';
import { computed, ref } from 'vue';

interface OverviewTrendPoint {
  bucket: string;
  calls: number;
  tokens: number;
}

interface OverviewEvalPoint {
  bucket: string;
  passRate: number;
  docHitRate: number;
}

interface OverviewChartSources {
  dashboard: Ref<OverviewDashboard | undefined>;
  trendSeries: Ref<OverviewTrendPoint[]>;
  evalSeries: Ref<OverviewEvalPoint[]>;
}

/**
 * 概览页图表实例管理
 * <p>
 * 各图表容器仍由页面模板持有，这里只负责 option 构造与响应式重绘，
 * 避免页面脚本被 ECharts 配置淹没。
 */
export function useOverviewCharts({ dashboard, trendSeries, evalSeries }: OverviewChartSources) {
  const { textColor, axisColor, tooltipBg } = useChartTheme();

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

  return {
    trendEl,
    sceneEl,
    modelEl,
    approvalEl,
    failureEl,
    rankingEl,
    documentEl,
    evalEl
  };
}
