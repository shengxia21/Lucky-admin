<template>
  <el-container class="chat-layout">
    <!-- 左侧：对话列表（始终保留在 DOM 中，仅通过样式隐藏，便于 Header 调用弹层） -->
    <chat-aside ref="chatAsideRef" v-model:collapsed="collapsed" />

    <!-- 右侧：对话详情 -->
    <div class="chat-content">
      <!-- header：始终展示；收起状态下会在左侧展示 打开边栏 + 搜索 + 开启新对话 -->
      <chat-header
        :aside-collapsed="collapsed"
        @update:collapsed="collapsed = $event"
        @new-conversation="handleNewConversation"
      />

      <!-- 无会话时：展示欢迎页 -->
      <chat-welcome v-if="!activeConversationId" />

      <template v-else>
        <!-- main：消息列表 -->
        <chat-main />

        <!-- footer：消息发送区域 -->
        <chat-footer />
      </template>
    </div>
  </el-container>
</template>

<script setup name="Chat">
import { provide, ref } from 'vue'
import { storeToRefs } from 'pinia'
import ChatAside from './components/Aside/index.vue'
import ChatHeader from './components/Header/index.vue'
import ChatMain from './components/Main/index.vue'
import ChatFooter from './components/Footer/index.vue'
import ChatWelcome from './components/Welcome/index.vue'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()

const { activeConversationId } = storeToRefs(chatStore)

// 是否收起对话列表（true 收起，false 展开）
const collapsed = ref(false)

// 引用 Aside 组件，用于通过其暴露的方法向 Header 提供搜索弹层触发与新建对话能力
const chatAsideRef = ref()

/**
 * 提供给后代组件（如 ChatHeader）使用的搜索弹层触发方法
 * 实际调用 ChatAside 暴露的 openSearch，避免 Aside 与 Header 互相耦合
 */
provide('openChatSearch', () => {
  chatAsideRef.value?.openSearch?.()
})

// 提供给 ChatFooter 的侧边栏列表刷新方法（返回最新对话列表，用于创建新对话后按 id 定位选中）
provide('refreshAsideConversationList', () => {
  return chatAsideRef.value?.getChatConversationList?.()
})

/** 转发 Header 的"开启新对话"事件，复用 Aside 内部的清空+展示欢迎页逻辑 */
const handleNewConversation = () => {
  chatAsideRef.value?.createConversation?.()
}
</script>

<style lang="scss" scoped>
.chat-layout {
  height: 100%;

  .chat-content {
    height: 100%;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    position: relative;
  }
}
</style>
