<template>
  <div class="chat-message chat-message--assistant">
    <div class="chat-message-avatar">
      <el-avatar :src="roleAvatar" />
    </div>
    <div class="chat-message-body">
      <span class="chat-message-time">{{ parseTime(props.item.createTime) }}</span>
      <div class="chat-message-bubble">
        <assistant-reasoning
          :reasoning-content="props.item.reasoningContent || ''"
          :content="props.item.content || ''"
        />
        <markdown-it
          v-if="props.item.content"
          :content="props.item.content"
        />
      </div>
      <div class="chat-message-actions">
        <el-tooltip content="复制" placement="top">
          <el-button
            class="chat-message-action-btn"
            link
            v-copyText="() => props.item.content"
            v-copyText:callback="copyTextSuccess"
          >
            <el-icon size="17"><DocumentCopy /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip v-if="props.item.id > 0" content="删除" placement="top">
          <el-button
            class="chat-message-action-btn"
            link
            @click="onDelete(props.item.id)"
          >
            <el-icon size="17"><Delete /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>
  </div>
</template>

<script setup>
import MarkdownIt from '@/components/MarkdownIt/index.vue'
import AssistantReasoning from './AssistantReasoning.vue'
import useChatStore from '@/store/modules/chat'
import roleAvatarDefaultImg from '@/assets/images/gpt.svg'
import { deleteMyChatMessage } from '@/api/ai/chat/message'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

// 删除消息
const onDelete = async (id) => {
  if (chatStore.conversationInProgress) {
    proxy.$modal.alert('回答中，不能删除!')
    return
  }
  await deleteMyChatMessage(id)
  proxy.$modal.msgSuccess('删除成功！')
  chatStore.deleteMessage(id)
}

/** 角色头像 */
const roleAvatar = computed(() => chatStore.activeConversation?.roleAvatar || roleAvatarDefaultImg)

/** 复制成功提示 */
const copyTextSuccess = () => {
  proxy.$modal.msgSuccess('复制成功！')
}
</script>

<style lang="scss" scoped>
.chat-message {
  &.chat-message--assistant {
    display: flex;
    margin-top: 25px;

    .chat-message-avatar {
      flex-shrink: 0;
    }

    .chat-message-body {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      margin: 0 15px;
      min-width: 0;

      .chat-message-time {
        font-size: 0.9rem;
        line-height: 30px;
        text-align: left;
      }

      .chat-message-bubble {
        display: flex;
        flex-direction: column;
        box-shadow: 0 0 0 1px var(--el-border-color-light);
        border-radius: 10px;
        padding: 5px 10px;
      }

      .chat-message-actions {
        display: flex;
        margin-top: 8px;

        .chat-message-action-btn {
          display: flex;
          align-items: center;
          background: transparent;
          cursor: pointer;

          &:hover {
            background-color: var(--el-fill-color-lighter);
          }
        }
      }
    }
  }
}
</style>