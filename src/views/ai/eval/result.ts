import { AiEvalPassedEnum } from '@/api/ai/enums';
import type { EvalResultVO } from '@/api/ai/eval/types';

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

/** 成本按元展示，保留四位：单条评测的成本常在 0.00x 量级，两位看不出差异 */
export const formatCost = (value?: number | string | null) => `¥${Number(value ?? 0).toFixed(4)}`;
