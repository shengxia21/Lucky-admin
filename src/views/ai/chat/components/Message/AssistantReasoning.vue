<template>
  <div v-if="shouldShowComponent" class="assistant-reasoning">
    <!-- 推理过程标题栏 -->
    <div class="assistant-reasoning-header" @click="toggleExpanded">
      <div class="assistant-reasoning-header-left">
        <el-icon :size="16" class="assistant-reasoning-icon">
          <ChatDotSquare />
        </el-icon>
        <span class="assistant-reasoning-title">{{ titleText }}</span>
      </div>
      <el-icon
        :size="14"
        class="assistant-reasoning-arrow"
        :class="{ 'is-expanded': isExpanded }"
      >
        <ArrowDown />
      </el-icon>
    </div>

    <!-- 推理内容区域 -->
    <el-collapse-transition>
      <div v-show="isExpanded" class="assistant-reasoning-content">
        <markdown-it
          class="assistant-reasoning-markdown"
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
.assistant-reasoning {
  margin-top: 8px;
  margin-bottom: 12px;

  .assistant-reasoning-header {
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

    .assistant-reasoning-header-left {
      display: flex;
      align-items: center;
      gap: 6px;

      .assistant-reasoning-icon {
        color: var(--el-color-primary);
      }

      .assistant-reasoning-title {
        font-size: 14px;
        font-weight: 500;
        color: var(--el-text-color-regular);
      }
    }

    .assistant-reasoning-arrow {
      color: var(--el-text-color-secondary);
      transition: transform 0.25s ease;

      &.is-expanded {
        transform: rotate(180deg);
      }
    }
  }

  .assistant-reasoning-content {
    padding: 4px 10px;
    background-color: var(--el-bg-color-overlay);
    border: 1px solid var(--el-border-color-lighter);
    border-top: 0;
    border-radius: 0 0 8px 8px;

    .assistant-reasoning-markdown {
      color: var(--el-text-color-regular);
      font-size: 14px;
      line-height: 1.6;
    }
  }
}
</style>
