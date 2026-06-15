<template>
  <div ref="messageContainer" class="message-list-container">
    <div class="message-item-wrapper" v-for="(item, index) in chatStore.messageList" :key="index">
      <assistant-message
        v-if="item.type !== 'user'"
        :item="item"
      />
      <user-message
        v-if="item.type === 'user'"
        :item="item"
      />
    </div>
  </div>
  <!-- 回到底部 -->
  <div v-if="isScrolling" class="scroll-to-bottom" @click="handleGoBottom">
    <el-button :icon="ArrowDownBold" circle />
  </div>
</template>

<script setup>
import AssistantMessage from '../Message/AssistantMessage.vue'
import UserMessage from '../Message/UserMessage.vue'
import useChatStore from '@/store/modules/chat'
import { ArrowDownBold } from '@element-plus/icons-vue'

const chatStore = useChatStore()

// 判断"消息列表"滚动的位置(用于判断是否需要滚动到消息最下方)
const messageContainer = ref(null)
const isScrolling = ref(false) //用于判断用户是否在滚动

// ============ 处理对话滚动 ==============

/** 回到顶部 */
const handlerGoTop = () => {
  const scrollContainer = messageContainer.value
  scrollContainer.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

/** 回到底部 */
const handleGoBottom = () => {
  const scrollContainer = messageContainer.value
  scrollContainer.scrollTo({
    top: scrollContainer.scrollHeight,
    behavior: 'smooth'
  });
}

/** 直接到底部(无动画效果，在pinia中调用) */
const scrollToBottom = async (isIgnore) => {
  // 注意要使用 nextTick 以免获取不到 dom
  await nextTick()
  if (!messageContainer.value) return
  if (isIgnore || !isScrolling.value) {
    messageContainer.value.scrollTop =
      messageContainer.value.scrollHeight - messageContainer.value.offsetHeight
  }
}

// 文本消息渲染时的滚动事件监听
const handleScroll = () => {
  const scrollContainer = messageContainer.value
  const scrollTop = scrollContainer.scrollTop
  const scrollHeight = scrollContainer.scrollHeight
  const offsetHeight = scrollContainer.offsetHeight
  if (scrollTop + offsetHeight < scrollHeight - 10) {
    // 用户开始滚动并在最底部之上，取消保持在最底部的效果
    isScrolling.value = true
  } else {
    // 用户停止滚动并滚动到最底部，开启保持到最底部的效果
    isScrolling.value = false
  }
}

/** 初始化 */
onMounted(() => {
  messageContainer.value.addEventListener('scroll', handleScroll)
  chatStore.setScrollTopCallback(() => handlerGoTop())
  chatStore.setScrollBottomCallback((isIgnore) => scrollToBottom(isIgnore))
})
</script>

<style lang="scss" scoped>
.message-list-container {
  height: 100%;
  overflow-y: auto;
  
  .message-item-wrapper {
    display: flex;
    flex-direction: column;
    overflow-y: hidden;
    padding: 0 20px;
  }
}

.scroll-to-bottom {
  position: absolute;
  z-index: 1000;
  bottom: 0;
  right: 50%;
}
</style>
