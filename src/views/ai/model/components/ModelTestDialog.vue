<template>
  <el-dialog
    :model-value="result.visible"
    :title="result.title"
    width="640px"
    append-to-body
    @update:model-value="emit('close')"
  >
    <div class="test-result">
      <el-alert :type="result.type" :title="result.summary" :description="result.hint" :closable="false" show-icon />
      <div v-if="result.content" class="test-reply">{{ result.content }}</div>
      <div v-if="result.vectorDimension" class="vector-meta">
        <div class="vector-item">
          <span class="vector-label">实际维度</span>
          <span class="vector-value">{{ result.vectorDimension }}</span>
        </div>
        <div class="vector-item">
          <span class="vector-label">配置维度</span>
          <span class="vector-value" :class="{ 'is-mismatch': !result.dimensionMatched }">
            {{ result.expectedDimension || '未配置' }}
          </span>
        </div>
      </div>
      <div v-if="result.latencyMs" class="test-meta">
        <span>耗时 {{ result.latencyMs }} ms</span>
        <span v-if="result.promptTokens">输入 {{ result.promptTokens }} tokens</span>
        <span v-if="result.completionTokens">输出 {{ result.completionTokens }} tokens</span>
        <span v-if="result.finishReason">结束原因 {{ result.finishReason }}</span>
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="emit('close')">知道了</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="ModelTestDialog" lang="ts">
import type { ModelTestState } from '../types';

interface Props {
  result: ModelTestState;
}

defineProps<Props>();

const emit = defineEmits<{
  close: [];
}>();
</script>

<style lang="scss" scoped>
.test-result {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.test-reply {
  max-height: 260px;
  overflow-y: auto;
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: break-word;
}

.test-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.vector-meta {
  display: flex;
  gap: 12px;
}

.vector-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
}

.vector-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.vector-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-color-success);
}

.vector-value.is-mismatch {
  color: var(--el-color-warning);
}
</style>
