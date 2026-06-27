<template>
  <el-main class="chat-main">
    <div class="chat-main-body">
      <div ref="messageContainer" class="chat-main-body-scroll">
        <div v-for="(item, index) in chatStore.messageList" :key="index" class="chat-main-message">
          <assistant-message v-if="item.type !== 'user'" :item="item" />
          <user-message v-else :item="item" />
        </div>
      </div>
      <!-- 回到底部 -->
      <transition name="el-fade-in">
        <div v-if="isScrolling" class="chat-main-back-bottom" @click="handleGoBottom">
          <el-button :icon="ArrowDownBold" circle />
        </div>
      </transition>
    </div>
  </el-main>
</template>

<script setup>
import AssistantMessage from '../Message/AssistantMessage.vue'
import UserMessage from '../Message/UserMessage.vue'
import useChatStore from '@/store/modules/chat'
import { ArrowDownBold } from '@element-plus/icons-vue'

const chatStore = useChatStore()
const messageContainer = ref(null)
const isScrolling = ref(false)

/** 回到顶部 */
const handleGoTop = () => {
  messageContainer.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

/** 回到底部（平滑滚动） */
const handleGoBottom = () => {
  const el = messageContainer.value
  if (el) {
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }
}

/** 直接滚动到底部（无动画，由 Pinia store 调用） */
const scrollToBottom = async (isIgnore) => {
  await nextTick()
  const el = messageContainer.value
  if (!el) return
  if (isIgnore || !isScrolling.value) {
    el.scrollTop = el.scrollHeight - el.offsetHeight
  }
}

/** 滚动事件监听：判断是否偏离底部 */
const handleScroll = () => {
  const el = messageContainer.value
  const { scrollTop, scrollHeight, offsetHeight } = el
  isScrolling.value = scrollTop + offsetHeight < scrollHeight - 10
}

onMounted(() => {
  messageContainer.value?.addEventListener('scroll', handleScroll)
  chatStore.setScrollTopCallback(() => handleGoTop())
  chatStore.setScrollBottomCallback((isIgnore) => scrollToBottom(isIgnore))
})

// 组件卸载时移除事件监听器，防止内存泄漏
onUnmounted(() => {
  messageContainer.value?.removeEventListener('scroll', handleScroll)
})
</script>

<style lang="scss" scoped>
.chat-main {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background-color: var(--el-bg-color);

  .chat-main-body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;

    .chat-main-body-scroll {
      height: 100%;
      overflow-y: auto;
      padding: 0 20px;

      .chat-main-message {
        display: flex;
        flex-direction: column;
      }
    }

    .chat-main-back-bottom {
      position: absolute;
      z-index: 10;
      bottom: 5px;
      left: 50%;
      transform: translateX(-50%);
    }
  }
}
</style>
