import { AiEvalPassedEnum } from '@/enums/ai';
import type { EvalResultVO, EvalRunVO } from '@/api/ai/eval/types';

/**
 * 评测明细展示的纯函数
 * <p>
 * 明细弹层与列表的「未通过原因」列共用同一套判定口径，
 * 放在这里避免两处各写一份后规则漂移。
 */

/** 逗号分隔字段转数组，忽略空白项 */
export const splitList = (value?: string) =>
  (value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

/**
 * 关键词判定状态
 * <p>
 * 命中禁止词时评分器直接短路，关键词维度没有参与判定，
 * 这类用例的关键词不能标成「未命中」，否则会误导读数。
 */
export const keywordState = (row: Partial<EvalResultVO>, keyword: string) => {
  const target = keyword.toLowerCase();
  if (splitList(row.hitKeywords).some(item => item.toLowerCase() === target)) {
    return 'hit';
  }
  if (row.forbidHits) {
    return 'unknown';
  }
  return splitList(row.missKeywords).some(item => item.toLowerCase() === target) ? 'miss' : 'unknown';
};

export const isForbidHit = (row: Partial<EvalResultVO>, word: string) =>
  splitList(row.forbidHits).some(item => item.toLowerCase() === word.toLowerCase());

/** 期望文档与引用状态，名称快照与ID同序 */
export const expectDocs = (row: Partial<EvalResultVO>) => {
  const names = splitList(row.expectDocNames);
  const hitIds = splitList(row.hitDocIds);
  return splitList(row.expectDocIds).map((id, index) => ({
    id,
    name: names[index] || `#${id}`,
    hit: hitIds.includes(id)
  }));
};

/**
 * 未通过原因
 * <p>
 * 与评分规则保持一致：执行异常与禁止词命中会直接短路，其它维度都不参与判定，
 * 此时不能再推导「关键词未命中」「文档未引用」，否则原因会互相矛盾。
 * 文档维度是「引用任一即通过」，只有全部未引用才算失败。
 */
export const failReasons = (row: Partial<EvalResultVO>) => {
  if (row.errorMsg) {
    return [`执行异常：${row.errorMsg}`];
  }
  if (row.forbidHits) {
    return [`命中禁止词：${row.forbidHits}`];
  }
  const reasons: string[] = [];
  if (row.missKeywords) {
    reasons.push(`未命中期望关键词：${row.missKeywords}`);
  }
  const docs = expectDocs(row);
  if (docs.length && !docs.some(doc => doc.hit)) {
    reasons.push(`期望文档均未被引用：${docs.map(doc => doc.name).join('、')}`);
  }
  if (!reasons.length && row.passed !== AiEvalPassedEnum.PASSED) {
    reasons.push(row.answer && row.answer.trim() ? '未满足通过条件' : '模型未返回任何内容');
  }
  return reasons;
};

/** 有期望文档的用例才计入命中率，没有样本时明确说明，而不是显示 0% */
export const docHitText = (row: Partial<EvalRunVO>) => {
  if (row.docHitRate === null || row.docHitRate === undefined) {
    // 没有配置期望文档，或历史批次尚未统计过，两种都按「未统计」展示，避免误读成 0%
    return '未统计';
  }
  return `${Number(row.docHitRate).toFixed(1)}%（${row.docHitCount} / ${row.docCaseCount}）`;
};

/** 单次成本按已执行用例数摊，取消的批次不会被计划数稀释 */
export const avgCostOf = (row: Partial<EvalRunVO>) => {
  const executed = Number(row.passCount || 0) + Number(row.failCount || 0);
  return executed === 0 ? 0 : Number(row.totalCost || 0) / executed;
};
