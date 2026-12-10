import { parseTime } from '@/utils/common';

/**
 * 生成按天连续的时间桶（含今天），用于补齐图表中无数据的日期
 *
 * @param days 天数，至少 1
 * @param end  结束日期，默认今天
 * @returns yyyy-MM-dd 数组，按时间升序
 */
export function buildDailyBuckets(days: number, end = new Date()): string[] {
  const safeDays = Math.max(1, days);
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - safeDays + 1);

  const buckets: string[] = [];
  for (let i = 0; i < safeDays; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    buckets.push(parseTime(date, '{y}-{m}-{d}') as string);
  }
  return buckets;
}

/**
 * 生成今天 24 小时连续时间桶，用于「今日」趋势
 *
 * @param end 结束日期，默认今天
 * @returns yyyy-MM-dd HH:00 数组，按时间升序
 */
export function buildHourlyBuckets(end = new Date()): string[] {
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);

  const buckets: string[] = [];
  for (let i = 0; i < 24; i++) {
    const date = new Date(start);
    date.setHours(i);
    buckets.push(parseTime(date, '{y}-{m}-{d} {h}:00') as string);
  }
  return buckets;
}
