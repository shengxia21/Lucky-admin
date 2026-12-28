<template>
  <div class="detail-box">
    <div class="detail-head">
      <el-tag :type="row.passed === AiEvalPassedEnum.PASSED ? 'success' : 'danger'" size="small" effect="dark">
        {{ row.passed === AiEvalPassedEnum.PASSED ? '通过' : '未通过' }}
      </el-tag>
      <span>得分 <b>{{ row.score }}</b></span>
      <span>耗时 {{ row.latencyMs }} ms</span>
      <span>Token {{ row.totalTokens ?? 0 }}</span>
      <span>成本 {{ formatCost(row.cost) }}</span>
    </div>

    <div v-if="row.passed !== AiEvalPassedEnum.PASSED" class="reason-box">
      <div class="reason-title">未通过原因</div>
      <ul class="reason-list">
        <li v-for="(reason, index) in failReasons(row)" :key="index">{{ reason }}</li>
      </ul>
    </div>

    <div class="judge-grid">
      <div class="judge-item">
        <div class="judge-label">
          期望关键词
          <span class="judge-hint">全部命中才通过</span>
        </div>
        <div class="judge-body">
          <template v-if="splitList(row.expectKeywords).length">
            <el-tag
              v-for="keyword in splitList(row.expectKeywords)"
              :key="keyword"
              size="small"
              :type="
                keywordState(row, keyword) === 'hit'
                  ? 'success'
                  : keywordState(row, keyword) === 'miss'
                    ? 'danger'
                    : 'info'
              "
            >
              {{ keyword }}{{ keywordState(row, keyword) === 'miss' ? '（未命中）' : '' }}
            </el-tag>
          </template>
          <span v-else class="muted">未配置</span>
        </div>
      </div>

      <div class="judge-item">
        <div class="judge-label">
          禁止词
          <span class="judge-hint">命中任一即不通过</span>
        </div>
        <div class="judge-body">
          <template v-if="splitList(row.forbidKeywords).length">
            <el-tag
              v-for="word in splitList(row.forbidKeywords)"
              :key="word"
              size="small"
              :type="isForbidHit(row, word) ? 'danger' : 'info'"
            >
              {{ word }}{{ isForbidHit(row, word) ? '（命中）' : '' }}
            </el-tag>
          </template>
          <span v-else class="muted">未配置</span>
        </div>
      </div>

      <div class="judge-item">
        <div class="judge-label">
          期望文档
          <span class="judge-hint">引用任一即通过</span>
        </div>
        <div class="judge-body">
          <template v-if="expectDocs(row).length">
            <el-tag v-for="doc in expectDocs(row)" :key="doc.id" size="small" :type="doc.hit ? 'success' : 'danger'">
              {{ doc.name }}{{ doc.hit ? '（已引用）' : '（未引用）' }}
            </el-tag>
          </template>
          <span v-else class="muted">未配置</span>
        </div>
      </div>
    </div>

    <div v-if="row.referenceAnswer" class="detail-block">
      <div class="detail-title">参考答案</div>
      <pre class="detail-pre reference">{{ row.referenceAnswer }}</pre>
    </div>

    <div class="detail-block">
      <div class="detail-title">模型回答</div>
      <pre class="detail-pre">{{ row.answer || '（空）' }}</pre>
    </div>

    <div v-if="row.referencesInfo" class="detail-block">
      <div class="detail-title">实际引用文档</div>
      <pre class="detail-pre">{{ row.referencesInfo }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts" name="EvalResultDetail">
import { AiEvalPassedEnum } from '@/enums/ai';
import type { EvalResultVO } from '@/api/ai/eval/types';
import { formatCost } from '@/utils/format';
import { expectDocs, failReasons, isForbidHit, keywordState, splitList } from '../utils/evalResult';

defineProps<{
  /** 单条评测结果，判定标准与命中结果均来自结果快照 */
  row: Partial<EvalResultVO>;
}>();
</script>

<style lang="scss" scoped>
.detail-box {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 20px;
  background: var(--el-fill-color-lighter);
}

.detail-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);

  b {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }
}

.reason-box {
  padding: 10px 12px;
  border: 1px solid var(--el-color-danger-light-7);
  border-radius: 8px;
  background: var(--el-color-danger-light-9);
}

.reason-title {
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-color-danger);
}

.reason-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}

.judge-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}

.judge-item {
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.judge-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
}

.judge-hint {
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.judge-body {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 24px;
}

.muted {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.detail-title {
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.detail-pre {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: var(--font-mono, monospace);
}

.detail-pre.reference {
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
}
</style>
