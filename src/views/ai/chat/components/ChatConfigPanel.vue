<template>
  <el-card shadow="hover" class="config-panel">
    <template #header>
      <div class="panel-heading">
        <span class="panel-kicker">{{ kicker }}</span>
        <h3>{{ title }}</h3>
      </div>
    </template>
    <el-form label-position="top">
      <slot></slot>
    </el-form>
    <div class="hint-box">
      <div class="hint-title">{{ hintTitle }}</div>
      <div class="hint-body">{{ hintBody }}</div>
    </div>
    <el-button class="clear-btn" icon="Delete" plain @click="emit('clear')">清空对话</el-button>
  </el-card>
</template>

<script setup name="ChatConfigPanel" lang="ts">
/**
 * 对话页左侧配置卡
 * <p>
 * 三种对话方式的表单字段完全不同，但卡片结构、说明区与清空按钮一致；
 * 字段由页面通过默认插槽传入，这里只承担外壳与固定高度。
 */
defineProps<{
  kicker: string;
  title: string;
  /** 说明区标题，如「当前链路」「检索策略」「执行链路」 */
  hintTitle: string;
  hintBody: string;
}>();

const emit = defineEmits<{
  clear: [];
}>();
</script>

<style lang="scss" scoped>
.config-panel {
  height: var(--app-main-content-height, calc(100vh - 123px));
}

.config-panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  height: calc(100% - 70px);
}

.hint-box {
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
}

.hint-title {
  margin-bottom: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.hint-body {
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
}

.clear-btn {
  margin-top: auto;
  width: 100%;
}
</style>
