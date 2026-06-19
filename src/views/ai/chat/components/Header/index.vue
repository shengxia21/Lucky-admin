<template>
  <el-header class="chat-header">
    <div class="chat-header-left">
      <span class="chat-header-title">
        {{ chatStore.activeConversation?.title || '欢迎使用Lucky-AI' }}
      </span>
      <span v-if="chatStore.activeMessageList.length" class="chat-header-count">
        {{ chatStore.activeMessageList.length }}
      </span>
    </div>

    <div v-if="chatStore.activeConversation" class="chat-header-right">
      <div class="chat-header-params">
        <el-tooltip content="模型名称" placement="bottom">
          <el-tag size="small" type="primary" class="chat-header-tag">
            {{ chatStore.activeConversation?.modelName }}
          </el-tag>
        </el-tooltip>
        <el-tooltip content="温度参数" placement="bottom">
          <el-tag size="small" type="success" class="chat-header-tag">
            温度: {{ chatStore.activeConversation?.temperature }}
          </el-tag>
        </el-tooltip>
        <el-tooltip content="模型单次回复的最大 Token 数" placement="bottom">
          <el-tag size="small" type="warning" class="chat-header-tag">
            Token: {{ chatStore.activeConversation?.maxTokens }}
          </el-tag>
        </el-tooltip>
        <el-tooltip content="上下文数量" placement="bottom">
          <el-tag size="small" type="danger" class="chat-header-tag">
            上下文: {{ chatStore.activeConversation?.maxContexts }}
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

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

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

/** 处理聊天消息的滚动到顶部 */
const handleGoTopMessage = () => {
  chatStore.scrollToTop()
}
</script>

<style lang="scss" scoped>
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: auto;
  padding: 8px 24px 8px 20px;
  min-height: 52px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-bg-color);

  .chat-header-left {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-shrink: 0;

    .chat-header-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      white-space: nowrap;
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
