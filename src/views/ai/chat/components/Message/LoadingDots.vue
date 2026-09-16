<template>
  <!-- 等待首字返回时的简易加载动画 -->
  <div class="chat-loading-dots">
    <span
      v-for="i in dotCount"
      :key="i"
      class="chat-loading-dots-dot"
      :style="{ animationDelay: `${(i - 1) * animationInterval}s` }"
    ></span>
  </div>
</template>

<script setup>
defineProps({
  /** 圆点数量 */
  dotCount: {
    type: Number,
    default: 3,
  },
  /** 相邻圆点的动画延迟间隔（秒） */
  animationInterval: {
    type: Number,
    default: 0.2,
  },
})
</script>

<style lang="scss" scoped>
.chat-loading-dots {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 0;

  .chat-loading-dots-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--el-text-color-placeholder);
    animation: chat-loading-dots-bounce 1.2s infinite ease-in-out;
  }
}

@keyframes chat-loading-dots-bounce {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  30% {
    transform: translateY(-4px);
    opacity: 1;
  }
}
</style>
