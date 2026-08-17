<template>
  <el-main class="chat-main">
    <div class="chat-main-body">
      <div ref="messageContainer" class="chat-main-body-scroll">
        <div v-for="item in chatStore.messageList" :key="item.id" class="chat-main-message">
          <assistant-message v-if="item.type !== 'user'" :item="item" />
          <user-message v-else :item="item" />
        </div>
      </div>
      <!-- 回到底部 -->
      <transition name="el-fade-in">
        <div v-if="isAboveBottom" class="chat-main-back-bottom" @click="handleGoBottom">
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
import { useChatScroll } from '../../composables/useChatScroll'
import { ArrowDownBold } from '@element-plus/icons-vue'

const chatStore = useChatStore()
const messageContainer = ref(null)

// 消息列表滚动：订阅事件总线，处理来自 store / Aside / Header 的滚动指令
const { isAboveBottom } = useChatScroll(messageContainer)

/** 回到底部（平滑滚动，"回到底部"按钮专用） */
const handleGoBottom = () => {
  const el = messageContainer.value
  if (el) {
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }
}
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
        width: 100%;
        max-width: 774px;
        margin: 0 auto;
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
