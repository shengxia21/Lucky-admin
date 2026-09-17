<template>
  <div class="chat-layout">
    <!-- 左侧：对话列表（收起时仅样式隐藏，DOM 保留以维持列表与批量管理状态） -->
    <chat-aside v-model:collapsed="collapsed" />

    <!-- 右侧：对话详情 -->
    <div class="chat-content">
      <!-- header：始终展示；收起状态下会在左侧展示 打开边栏 + 搜索 + 开启新对话 -->
      <chat-header
        :aside-collapsed="collapsed"
        @update:collapsed="collapsed = $event"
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

    <!-- 搜索弹层（页面级渲染，Teleport 到 body，不受侧边栏收起影响） -->
    <search-panel ref="searchPanelRef" />
  </div>
</template>

<script setup name="Chat">
import { provide, ref } from 'vue'
import { storeToRefs } from 'pinia'
import ChatAside from './components/Aside/index.vue'
import ChatHeader from './components/Header/index.vue'
import ChatMain from './components/Main/index.vue'
import ChatFooter from './components/Footer/index.vue'
import ChatWelcome from './components/Welcome/index.vue'
import SearchPanel from './components/SearchPanel/index.vue'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()

const { activeConversationId } = storeToRefs(chatStore)

// 是否收起对话列表（true 收起，false 展开）
const collapsed = ref(false)

// 搜索弹层引用：向后代组件（Aside / Header）提供统一的打开入口
const searchPanelRef = ref()
provide('openChatSearch', () => {
  searchPanelRef.value?.open()
})
</script>

<style lang="scss" scoped>
.chat-layout {
  display: flex;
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
