<template>
  <div class="tool-steps">
    <div v-for="(step, index) in steps" :key="index" class="tool-step" :class="step.type">
      <div class="step-head">
        <el-tag size="small" :type="stepTagType(step)">{{ stepLabel(step) }}</el-tag>
        <span class="step-tool">{{ step.toolName || step.toolCode }}</span>
        <span v-if="step.latencyMs" class="step-meta">{{ step.latencyMs }} ms</span>
      </div>
      <div v-if="step.arguments" class="step-body">
        <span class="step-key">参数</span>
        <span class="step-value">{{ step.arguments }}</span>
      </div>
      <div v-if="step.result" class="step-body">
        <span class="step-key">结果</span>
        <span class="step-value">{{ step.result }}</span>
      </div>
      <div v-if="step.type === AI_TOOL_EVENT_APPROVAL" class="step-body">
        <span class="step-key">审批单</span>
        <span class="step-value">#{{ step.invocationId }}，请到「审批中心」处理</span>
      </div>
    </div>
  </div>
</template>

<script setup name="ChatToolSteps" lang="ts">
import type { AgentToolPayload } from '@/api/ai/agent/types';
import { AI_TOOL_EVENT_APPROVAL, AI_TOOL_EVENT_CALL, AI_TOOL_EVENT_RESULT } from '@/api/ai/constants';

/**
 * 智能体工具调用过程
 * <p>
 * 由 SSE 的 tool 事件累积而来，按调用、返回结果、转人工审批分色展示，
 * 便于排查模型决策是否合理。
 */
defineProps<{
  steps: AgentToolPayload[];
}>();

const stepLabel = (step: AgentToolPayload) => {
  if (step.type === AI_TOOL_EVENT_CALL) {
    return '调用工具';
  }
  if (step.type === AI_TOOL_EVENT_RESULT) {
    return '返回结果';
  }
  return '转人工审批';
};

const stepTagType = (step: AgentToolPayload) => {
  if (step.type === AI_TOOL_EVENT_APPROVAL) {
    return 'warning';
  }
  if (step.type === AI_TOOL_EVENT_RESULT) {
    return 'success';
  }
  return 'primary';
};
</script>

<style lang="scss" scoped>
.tool-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tool-step {
  padding: 8px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-left: 3px solid var(--el-color-primary);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);

  &.result {
    border-left-color: var(--el-color-success);
  }

  &.approval {
    border-left-color: var(--el-color-warning);
  }
}

.step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-tool {
  font-size: 13px;
  font-weight: 500;
}

.step-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.step-body {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
}

.step-key {
  margin-right: 6px;
  color: var(--el-text-color-secondary);
}

.step-value {
  font-family: var(--font-mono, monospace);
}
</style>
