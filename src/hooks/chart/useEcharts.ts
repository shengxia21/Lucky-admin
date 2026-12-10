import type { EChartsCoreOption, EChartsType } from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

echarts.use([LineChart, BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

/**
 * 跟随系统设置切换的 html.dark 类，避免与设置面板各自维护一份主题状态
 */
const isDark = ref(typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));

if (typeof document !== 'undefined') {
  new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

/**
 * 图表配色，按顺序分配给系列
 */
export const chartPalette = ['#4f7cff', '#22c1a4', '#f5a524', '#ef5b6b', '#8b7cf6', '#38bdf8', '#f472b6', '#a3e635'];

/**
 * 图表主题色
 * <p>
 * 坐标轴与文字颜色需要随深色模式切换，页面通过这些计算属性构造 option。
 */
export function useChartTheme() {
  const textColor = computed(() => (isDark.value ? '#cbd5e1' : '#64748b'));
  const axisColor = computed(() => (isDark.value ? 'rgba(148, 163, 184, 0.28)' : 'rgba(100, 116, 139, 0.24)'));
  const tooltipBg = computed(() => (isDark.value ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)'));
  return { isDark, textColor, axisColor, tooltipBg };
}

/**
 * 把一个 DOM 容器绑定为 ECharts 实例
 * <p>
 * option 传入 getter 而不是快照：数据、主题或时间范围变化时由 watch 统一触发重绘，
 * 容器尺寸变化由 ResizeObserver 处理，页面不需要再写 resize 监听。
 *
 * @param el     图表容器
 * @param option 生成 ECharts option 的函数
 */
export function useEcharts(el: Ref<HTMLElement | undefined>, option: () => EChartsCoreOption) {
  let instance: EChartsType | undefined;
  let observer: ResizeObserver | undefined;

  const render = () => {
    if (!el.value) {
      return;
    }
    if (!instance) {
      instance = echarts.init(el.value);
      observer = new ResizeObserver(() => instance?.resize());
      observer.observe(el.value);
    }
    instance.setOption(option(), true);
  };

  onMounted(() => nextTick(render));

  watch([option, isDark], () => nextTick(render), { deep: true });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = undefined;
    instance?.dispose();
    instance = undefined;
  });
}
