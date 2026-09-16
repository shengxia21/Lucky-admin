<template>
  <el-header class="chat-header" :class="{ 'is-aside-collapsed': asideCollapsed }">
    <!-- 左侧：收起状态下展示 打开边栏 + 搜索 + 开启新对话 -->
    <div class="chat-header-left">
      <div v-if="asideCollapsed" class="chat-header-collapsed-tools">
        <el-tooltip content="打开对话列表" placement="bottom">
          <el-button class="chat-header-icon-btn" circle @click="handleExpandAside">
            <el-icon><Expand /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="搜索对话" placement="bottom">
          <el-button class="chat-header-icon-btn" circle @click="handleOpenSearch">
            <el-icon><Search /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="开启新对话" placement="bottom">
          <el-button class="chat-header-icon-btn" circle @click="handleNewConversation">
            <el-icon><Plus /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
      <span v-if="chatStore.activeConversation" class="chat-header-title">
        {{ chatStore.activeConversation.title }}
      </span>
    </div>

    <div v-if="chatStore.activeConversation" class="chat-header-right">
      <el-tooltip content="每次请求携带的历史消息数" placement="bottom">
        <el-tag size="small" type="danger" class="chat-header-tag">
          对话记忆长度:
          {{ chatStore.activeConversation.historyMessageCount }} 轮
        </el-tag>
      </el-tooltip>
    </div>
  </el-header>
</template>

<script setup>
import { inject } from 'vue'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()

// 注入父组件提供的搜索弹层触发方法
const openChatSearch = inject('openChatSearch', () => {})

// 侧边栏收起状态（由父组件通过 props 传入）
defineProps({
  asideCollapsed: {
    type: Boolean,
    default: false,
  },
})
// 定义事件
const emit = defineEmits(['update:collapsed', 'new-conversation'])

/** 触发打开边栏 */
const handleExpandAside = () => {
  emit('update:collapsed', false)
}

/** 触发搜索弹层（由父组件 provide，调用 ChatAside.openSearch） */
const handleOpenSearch = () => {
  openChatSearch()
}

/** 开启新对话：通知父组件调用 ChatAside.createConversation，复用流程 */
const handleNewConversation = () => {
  emit('new-conversation')
}
</script>

<style lang="scss" scoped>
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 52px;
  padding: 0 24px 0 20px;
  background-color: var(--el-bg-color);

  .chat-header-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    min-width: 0;

    .chat-header-collapsed-tools {
      display: flex;
      align-items: center;
      gap: 2px;
      margin-right: 8px;
      padding: 2px 4px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 999px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
      background-color: var(--el-bg-color);

      .el-button {
        margin: 0;
      }

      .chat-header-icon-btn {
        font-size: 16px;
        color: var(--el-text-color-regular);
        border: none;

        &:hover {
          color: var(--el-color-primary);
          background-color: var(--el-fill-color-light);
        }
      }
    }

    .chat-header-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 60vw;
    }
  }

  .chat-header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    min-width: 0;
    overflow: hidden;

    .chat-header-tag {
      border-radius: var(--el-border-radius-base);
      white-space: nowrap;
    }
  }
}
</style>
