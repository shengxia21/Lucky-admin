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
      <span v-if="chatStore.activeMessageList.length" class="chat-header-count">
        {{ chatStore.activeMessageList.length }}
      </span>
    </div>

    <div v-if="chatStore.activeConversation" class="chat-header-right">
      <div class="chat-header-params">
        <el-tooltip content="采样温度，越高会使输出更随机，越低会使输出更加集中和确定" placement="bottom">
          <el-tag size="small" type="success" class="chat-header-tag">
            温度: {{ chatStore.activeConversation?.temperature }}
          </el-tag>
        </el-tooltip>
        <el-tooltip content="模型单次回复的最大 Token 数" placement="bottom">
          <el-tag size="small" type="warning" class="chat-header-tag">
            Token: {{ chatStore.activeConversation?.maxTokens }}
          </el-tag>
        </el-tooltip>
        <el-tooltip content="携带历史消息数" placement="bottom">
          <el-tag size="small" type="danger" class="chat-header-tag">
            上下文长度: {{ chatStore.activeConversation?.messageCount }}
          </el-tag>
        </el-tooltip>
      </div>

      <div class="chat-header-actions">
        <el-tooltip content="清空对话消息" placement="bottom">
          <el-button size="small" class="chat-header-btn" @click="handlerMessageClear" text>
            <el-icon><Delete /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="滚动到顶部" placement="bottom-end">
          <el-button size="small" class="chat-header-btn" @click="handleGoTopMessage" text>
            <el-icon><Top /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>
  </el-header>
</template>

<script setup>
import useChatStore from '@/store/modules/chat'
import { deleteMyChatMessageByConversationId } from '@/api/ai/chat/message'
import { useChatScrollBus } from '../../composables/useChatScrollBus'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()
// 滚动事件总线：触发 Main 内 useChatScroll 订阅的滚动行为
const { emitScrollTop } = useChatScrollBus()

// 注入父组件提供的搜索弹层触发方法
const openChatSearch = inject('openChatSearch', () => {})

// 侧边栏收起状态（由父组件通过 props 传入）
defineProps({
  asideCollapsed: {
    type: Boolean,
    default: false
  }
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

/** 开启新对话：通知父组件调用 ChatAside.createConversation，复用统一的创建+选中+刷新流程 */
const handleNewConversation = () => {
  emit('new-conversation')
}

/** 处理聊天消息的清空 */
const handlerMessageClear = async () => {
  if (!chatStore.activeConversationId) {
    return
  }
  try {
    await proxy.$modal.confirm('确认清空对话消息？')
  } catch {
    return
  }
  await deleteMyChatMessageByConversationId(chatStore.activeConversationId)
  chatStore.clearMessageList()
}

/** 处理聊天消息的滚动到顶部（通过事件总线通知 Main） */
const handleGoTopMessage = () => {
  emitScrollTop()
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

    .chat-header-count {
      font-size: 13px;
      color: var(--el-text-color-secondary);
    }
  }

  .chat-header-right {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    overflow: hidden;

    .chat-header-params {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      min-width: 0;
      overflow: hidden;

      .chat-header-tag {
        border-radius: var(--el-border-radius-base);
        white-space: nowrap;
      }
    }

    .chat-header-actions {
      display: flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;

      .chat-header-btn {
        color: var(--el-text-color-placeholder);

        &:hover {
          color: var(--el-color-primary);
          background-color: var(--el-fill-color-light);
        }
      }
    }
  }
}
</style>