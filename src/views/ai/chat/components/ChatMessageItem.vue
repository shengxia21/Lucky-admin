<template>
  <div class="message" :class="message.role">
    <div class="avatar">{{ message.role === 'user' ? '我' : 'AI' }}</div>
    <div class="bubble-wrap">
      <slot name="before"></slot>
      <div class="bubble">
        <markdown-view v-if="message.content" :content="message.content" :streaming="isGenerating" />
        <span v-else-if="isGenerating" class="bubble-pending">{{ pendingText }}</span>
      </div>
      <slot name="after"></slot>
    </div>
  </div>
</template>

<script setup name="ChatMessageItem" lang="ts">
import MarkdownView from '@/components/MarkdownView/index.vue';
import type { ChatUiMessage } from '../useChatStream';

/**
 * 单条对话消息
 * <p>
 * 只负责头像、气泡与正文渲染；工具调用过程与引用资料由页面通过 before / after 插槽传入，
 * 这样同一个气泡组件可以服务三种对话方式。
 */
interface Props {
  message: ChatUiMessage;
  /** 整页是否处于生成中，只有助手气泡才显示光标与占位文案 */
  streaming: boolean;
  /** 还没有任何增量时气泡内的占位文案 */
  pendingText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  pendingText: '思考中...'
});

const isGenerating = computed(() => props.streaming && props.message.role === 'assistant');
</script>

<style lang="scss" scoped>
.message {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;

  &.user {
    flex-direction: row-reverse;

    .bubble {
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
    }
  }
}

.avatar {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);
}

.bubble-wrap {
  max-width: 84%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bubble {
  padding: 10px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  background: var(--el-bg-color);
}

.bubble-pending {
  font-size: 14px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}
</style>
