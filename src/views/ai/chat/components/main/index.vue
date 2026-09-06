<template>
  <el-main class="chat-main">
    <div class="chat-main-body">
      <div ref="messageContainer" class="chat-main-body-scroll">
        <!-- 消息内容包装层：供 ResizeObserver 监听渲染高度变化，异步渲染完成后自动滚动到底部 -->
        <div ref="messageContent" class="chat-main-body-content">
          <!-- key 优先使用占位消息的本地稳定 key（localKey）：流结束补齐真实 ID 后 key 不变，DOM 不重建，避免闪烁与滚动跳动；真实消息回退使用 id -->
          <div v-for="item in chatStore.messageList" :key="item.localKey ?? item.id" class="chat-main-message">
            <assistant-message v-if="item.type !== 'user'" :item="item" />
            <user-message v-else :item="item" />
          </div>
        </div>
      </div>
      <!-- 回到底部 -->
      <transition name="el-fade-in">
        <div v-if="isAboveBottom" class="chat-main-back-bottom" @click="handleGoBottom">
          <el-button :icon="ArrowDownBold" circle />
        </div>
      </transition>
      <!-- 消息导航器：用户消息数大于 1 时展示，短横定位当前消息位置，点击可跳转（跳转前解除底部自动滚动锁定） -->
      <message-navigator :scroll-container="messageContainer" :before-jump="releaseBottomLock" :max-visible="6" />
    </div>
  </el-main>
</template>

<script setup>
import AssistantMessage from '../Message/AssistantMessage.vue'
import UserMessage from '../Message/UserMessage.vue'
import MessageNavigator from '../MessageNavigator/index.vue'
import useChatStore from '@/store/modules/chat'
import { useChatScroll } from '../../composables/useChatScroll'
import { ArrowDownBold } from '@element-plus/icons-vue'

const chatStore = useChatStore()
const messageContainer = ref(null)
// 消息内容包装层 ref：用于监听渲染高度变化，异步渲染增高时自动滚动到底部
const messageContent = ref(null)

// 消息列表滚动：订阅事件总线，处理来自 store / Aside / Header 的滚动指令
const { isAboveBottom, releaseBottomLock } = useChatScroll(messageContainer, messageContent)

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
