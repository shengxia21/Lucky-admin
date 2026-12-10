<template>
  <el-card shadow="hover" class="chat-panel">
    <template #header>
      <div class="toolbar-shell">
        <div class="table-heading">
          <span class="panel-kicker">{{ kicker }}</span>
          <h3>{{ title }}</h3>
          <p>{{ meta }}</p>
        </div>
        <div class="toolbar-actions">
          <el-tag v-if="streaming" type="warning" effect="plain">生成中</el-tag>
        </div>
      </div>
    </template>

    <div ref="bodyRef" class="chat-body" @scroll.passive="handleScroll">
      <div v-if="showEmpty" class="empty-state">
        <div class="empty-title">{{ emptyTitle }}</div>
        <div class="empty-desc">{{ emptyDesc }}</div>
      </div>
      <slot></slot>
    </div>

    <div class="chat-input">
      <el-input
        :model-value="modelValue"
        type="textarea"
        :rows="3"
        resize="none"
        :placeholder="placeholder"
        @update:model-value="value => emit('update:modelValue', value)"
        @keydown.enter.exact.prevent="emit('send')"
      />
      <div class="input-actions">
        <el-button v-if="streaming" type="danger" plain icon="VideoPause" @click="emit('stop')">停止</el-button>
        <el-button type="primary" icon="Promotion" :loading="streaming" @click="emit('send')">发送</el-button>
      </div>
    </div>
  </el-card>
</template>

<script setup name="ChatWorkspace" lang="ts">
/**
 * 对话页右侧会话区
 * <p>
 * 承载卡头、消息滚动区与输入区。滚动跟随策略集中在这里：用户停留在底部附近时随增量贴底，
 * 上滑查看历史时不再打断阅读；发送新问题时由页面调用 forceScroll 重新贴底。
 */
interface Props {
  kicker: string;
  title: string;
  /** 卡头副标题：链路信息或操作提示 */
  meta: string;
  placeholder: string;
  streaming: boolean;
  /** 是否展示空态，由页面按消息数量传入 */
  showEmpty: boolean;
  emptyTitle: string;
  emptyDesc: string;
  /** 输入框内容 */
  modelValue: string;
}

defineProps<Props>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
  send: [];
  stop: [];
}>();

const bodyRef = ref<HTMLElement>();
/** 用户是否停留在底部附近；上滑查看历史时为 false，增量不再自动跟随 */
const stickToBottom = ref(true);

const scrollToBottom = () => {
  if (!stickToBottom.value) {
    return;
  }
  nextTick(() => {
    const el = bodyRef.value;
    if (el && stickToBottom.value) {
      el.scrollTop = el.scrollHeight;
    }
  });
};

/** 发送新问题时强制贴底，即使此前正在上翻历史 */
const forceScroll = () => {
  stickToBottom.value = true;
  nextTick(() => {
    const el = bodyRef.value;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });
};

/** 清空对话后恢复默认跟随 */
const resetScroll = () => {
  stickToBottom.value = true;
  scrollToBottom();
};

const handleScroll = () => {
  const el = bodyRef.value;
  if (!el) {
    return;
  }
  stickToBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight <= 48;
};

defineExpose({ scrollToBottom, forceScroll, resetScroll });
</script>

<style lang="scss" scoped>
.chat-panel {
  height: var(--app-main-content-height, calc(100vh - 123px));
}

.chat-panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  height: calc(100% - 70px);
  padding-bottom: 12px;
}

.chat-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 4px 12px;
}

.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
}

.empty-title {
  margin-bottom: 6px;
  font-size: 15px;
}

.empty-desc {
  font-size: 13px;
}

.chat-input {
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.input-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
}
</style>
