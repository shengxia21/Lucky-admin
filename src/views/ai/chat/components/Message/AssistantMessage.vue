<template>
  <div class="message-left-container">
    <div class="message-avatar">
      <el-avatar :src="roleAvatar" />
    </div>
    <div class="message-content-left">
      <div>
        <el-text class="message-time">{{ parseTime(props.item.createTime) }}</el-text>
      </div>
      <div class="message-bubble-left">
        <message-reasoning
          :reasoning-content="props.item.reasoningContent || ''"
          :content="props.item.content || ''"
        />
        <markdown-it
          v-if="props.item.content"
          :content="props.item.content"
        />
      </div>
      <div class="message-actions-left">
        <el-button
          class="message-action-btn"
          link
          v-copyText="() => props.item.content"
          v-copyText:callback="copyTextSuccess"
        >
          <img class="message-action-icon" src="@/assets/images/ai/copy.svg" />
        </el-button>
        <el-button
          v-if="props.item.id > 0"
          class="message-action-btn"
          link
          @click="onDelete(props.item.id)"
        >
          <img class="message-action-icon" src="@/assets/images/ai/delete.svg" />
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import MarkdownIt from '@/components/MarkdownIt/index.vue'
import MessageReasoning from '@/views/ai/chat/components/Main/MessageReasoning.vue'
import useChatStore from '@/store/modules/chat'
import roleAvatarDefaultImg from '@/assets/images/ai/gpt.svg'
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
.message-left-container {
  display: flex;
  flex-direction: row;
  margin-top: 50px;

  .message-avatar {
    flex-shrink: 0;
  }

  .message-content-left {
    display: flex;
    flex-direction: column;
    text-align: left;
    margin: 0 15px;

    .message-time {
      text-align: left;
      line-height: 30px;
    }

    .message-bubble-left {
      display: flex;
      flex-direction: column;
      box-shadow: 0 0 0 1px var(--el-border-color-light);
      border-radius: 10px;
      padding: 5px 10px;
    }

    .message-actions-left {
      display: flex;
      flex-direction: row;
      margin-top: 8px;

      .message-action-btn {
        display: flex;
        background: transparent;
        align-items: center;
        cursor: pointer;

        &:hover {
          background-color: var(--el-fill-color-lighter);
        }

        .message-action-icon {
          height: 20px;
        }
      }
    }
  }
}
</style>