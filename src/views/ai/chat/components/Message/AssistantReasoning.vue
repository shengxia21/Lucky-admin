<template>
  <div v-if="shouldShowComponent" class="chat-reasoning">
    <!-- 推理过程标题栏 -->
    <div class="chat-reasoning-header" @click="toggleExpanded">
      <div class="chat-reasoning-header-left">
        <el-icon :size="16" class="chat-reasoning-icon">
          <ChatDotSquare />
        </el-icon>
        <span class="chat-reasoning-title">{{ titleText }}</span>
      </div>
      <el-icon
        :size="14"
        class="chat-reasoning-arrow"
        :class="{ 'is-expanded': isExpanded }"
      >
        <ArrowDown />
      </el-icon>
    </div>

    <!-- 推理内容区域 -->
    <el-collapse-transition>
      <div v-show="isExpanded" class="chat-reasoning-content">
        <markdown-it
          class="chat-reasoning-markdown"
          :content="reasoningContent"
        />
      </div>
    </el-collapse-transition>
  </div>
</template>

<script setup>
import MarkdownIt from '@/components/MarkdownIt/index.vue'

const props = defineProps({
  /** 推理思考内容 */
  reasoningContent: {
    type: String,
    default: ''
  },
  /** 回复内容（用于判断思考状态） */
  content: {
    type: String,
    default: ''
  }
})

const isExpanded = ref(true)

/** 是否有思考内容需要展示 */
const shouldShowComponent = computed(() => {
  return !!(props.reasoningContent && props.reasoningContent.trim())
})

/** 标题文本：有回复内容时显示「已深度思考」，否则显示「深度思考中」 */
const titleText = computed(() => {
  const hasContent = props.content && props.content.trim()
  return hasContent ? '已深度思考' : '深度思考中'
})

/** 切换展开/收缩 */
const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value
}
</script>

<style lang="scss" scoped>
.chat-reasoning {
  margin-top: 8px;
  margin-bottom: 12px;

  .chat-reasoning-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    padding: 8px 10px;
    border-radius: 8px 8px 0 0;
    background: linear-gradient(
      to right,
      var(--el-color-primary-light-9),
      var(--el-color-primary-light-8)
    );
    border: 1px solid var(--el-border-color-lighter);
    border-bottom: 0;
    transition: background 0.2s;
    user-select: none;

    &:hover {
      background: linear-gradient(
        to right,
        var(--el-color-primary-light-8),
        var(--el-color-primary-light-7)
      );
    }

    .chat-reasoning-header-left {
      display: flex;
      align-items: center;
      gap: 6px;

      .chat-reasoning-icon {
        color: var(--el-color-primary);
      }

      .chat-reasoning-title {
        font-size: 14px;
        font-weight: 500;
        color: var(--el-text-color-regular);
      }
    }

    .chat-reasoning-arrow {
      color: var(--el-text-color-secondary);
      transition: transform 0.25s ease;

      &.is-expanded {
        transform: rotate(180deg);
      }
    }
  }

  .chat-reasoning-content {
    padding: 4px 10px;
    background-color: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);
    border-top: 0;
    border-radius: 0 0 8px 8px;

    .chat-reasoning-markdown {
      color: var(--el-text-color-regular);
      font-size: 14px;
      line-height: 1.6;
    }
  }
}
</style>
