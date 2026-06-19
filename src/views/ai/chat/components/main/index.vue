<template>
  <el-main class="chat-main">
    <!-- 加载中 -->
    <message-loading v-if="isLoading" />
    <!-- 无选中对话 -->
    <el-empty v-else-if="!hasActiveConversation" description="请选择或创建一个对话" />
    <!-- 消息列表 -->
    <message-list v-else-if="hasMessages" />
    <!-- 空消息 -->
    <el-empty v-else description="暂无消息" />
  </el-main>
</template>

<script setup>
import useChatStore from '@/store/modules/chat'
import MessageLoading from './MessageLoading.vue'
import MessageList from './MessageList.vue'

const chatStore = useChatStore()

const isLoading = computed(() => chatStore.activeMessageListLoading)
const hasActiveConversation = computed(() => !!chatStore.activeConversation)
const hasMessages = computed(() => chatStore.messageList.length > 0)
</script>

<style lang="scss" scoped>
.chat-main {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: hidden;
}
</style>
