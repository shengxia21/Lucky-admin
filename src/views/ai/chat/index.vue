<template>
  <el-container class="window-container">
    <!-- 左侧：对话列表 -->
    <chat-aside v-model:collapsed="collapsed" />

    <!-- 右侧：对话详情 -->
    <div class="chat-container">
      <!-- 收起状态下：左上角悬浮按钮，用于展开对话列表 -->
      <transition>
        <div v-if="collapsed">
          <el-tooltip content="展开对话列表" placement="right">
            <el-button
              class="expand-float-btn"
              circle
              size="large"
              @click="collapsed = false"
            >
              <el-icon><Expand /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </transition>

      <!-- 无会话时：展示欢迎页 -->
      <chat-welcome v-if="!activeConversationId" />

      <template v-else>
        <!-- header：对话详情头 -->
        <chat-header />

        <!-- main：消息列表 -->
        <chat-main />

        <!-- footer：消息发送区域 -->
        <chat-footer />
      </template>
    </div>
  </el-container>
</template>

<script setup name="Chat">
import ChatAside from './components/Aside/index.vue'
import ChatHeader from './components/Header/index.vue'
import ChatMain from './components/Main/index.vue'
import ChatFooter from './components/Footer/index.vue'
import ChatWelcome from './components/Welcome/index.vue'
import useSettingStore from '@/store/modules/settings'
import useChatStore from '@/store/modules/chat'

const settingStore = useSettingStore()
const chatStore = useChatStore()

const { activeConversationId } = storeToRefs(chatStore)

// 是否收起对话列表（true 收起，false 展开）
const collapsed = ref(false)

const containerHeight = computed(() => {
  const { tagsView, footerVisible, isFullscreen } = settingStore

  // 全屏状态下的高度
  if (isFullscreen && footerVisible) {
    return 'calc(100vh - 70px)'
  } else if (isFullscreen) {
    return 'calc(100vh - 34px)'
  }

  if (tagsView && footerVisible) {
    return 'calc(100vh - 120px)'
  } else if (!tagsView && footerVisible) {
    return 'calc(100vh - 86px)'
  } else if (tagsView && !footerVisible) {
    return 'calc(100vh - 84px)'
  }
  return 'calc(100vh - 52px)'
})
</script>

<style lang="scss" scoped>
.window-container {
  height: v-bind(containerHeight);

  .chat-container {
    height: 100%;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    position: relative;

    // 悬浮展开按钮：左上角，距离顶部 10%
    .expand-float-btn {
      position: absolute;
      top: 10%;
      left: 16px;
      z-index: 10;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
  }
}
</style>
