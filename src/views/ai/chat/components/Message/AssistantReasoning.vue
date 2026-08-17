<template>
  <div v-if="shouldShowComponent" class="chat-reasoning">
    <!-- 思考状态行：图标 + 标题 + 展开箭头，点击整行切换展开/收起 -->
    <div class="chat-reasoning-header" @click="toggleExpanded">
      <el-icon :size="16" class="chat-reasoning-icon" :class="{ 'is-loading': isThinking }">
        <Loading v-if="isThinking" />
        <MagicStick v-else />
      </el-icon>
      <span class="chat-reasoning-title">{{ titleText }}</span>
      <el-icon
        :size="14"
        class="chat-reasoning-arrow"
        :class="{ 'is-collapsed': !isExpanded }"
      >
        <ArrowDown />
      </el-icon>
    </div>

    <!-- 思考内容区域：final 以思考完成为准（正文首字到达） -->
    <el-collapse-transition>
      <div v-show="isExpanded" class="chat-reasoning-content">
        <markdown-stream
          class="chat-reasoning-markdown"
          :content="reasoningContent"
          :final="!isThinking"
        />
      </div>
    </el-collapse-transition>
  </div>
</template>

<script setup>
import MarkdownStream from '@/components/MarkdownStream/index.vue'

const props = defineProps({
  /** 推理思考内容 */
  reasoningContent: {
    type: String,
    default: ''
  },
  /** 回复内容（用于判断思考状态：正文开始即思考完成） */
  content: {
    type: String,
    default: ''
  }
})

// 默认收起思考内容
const isExpanded = ref(false)

/** 是否有思考内容需要展示 */
const shouldShowComponent = computed(() => {
  return !!(props.reasoningContent && props.reasoningContent.trim())
})

/** 是否仍在思考中：正文尚未开始 */
const isThinking = computed(() => {
  return !(props.content && props.content.trim())
})

// 流式渲染期间：思考开始时自动展开供实时查看，思考结束（正文首字到达）时自动收起；
// 历史消息（有正文内容，挂载即非思考中）保持默认收起
watch(
  isThinking,
  (thinking, prev) => {
    if (thinking) {
      isExpanded.value = true
    } else if (prev) {
      isExpanded.value = false
    }
  },
  { immediate: true }
)

/** 标题文本：思考中 / 已思考 */
const titleText = computed(() => {
  return isThinking.value ? '思考中' : '已思考'
})

/** 切换展开/收缩 */
const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value
}
</script>

<style lang="scss" scoped>
.chat-reasoning {
  margin-bottom: 8px;

  .chat-reasoning-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    margin: 0 -6px;
    border-radius: 6px;
    cursor: pointer;
    user-select: none;
    transition: background 0.2s;

    .chat-reasoning-icon {
      color: var(--el-color-primary);
    }

    .chat-reasoning-title {
      font-size: 14px;
      color: var(--el-text-color-regular);
    }

    .chat-reasoning-arrow {
      color: var(--el-text-color-secondary);
      transition: transform 0.25s ease;

      &.is-collapsed {
        transform: rotate(-90deg);
      }
    }
  }

  .chat-reasoning-content {
    margin-top: 6px;
    padding: 0 12px;
    border-radius: 8px;

    .chat-reasoning-markdown {
      color: var(--el-text-color-secondary);
      font-size: 12px;
    }
  }
}
</style>
