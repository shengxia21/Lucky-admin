<template>
  <div class="chat-message chat-message--user">
    <div class="chat-message-header">
      <span class="chat-message-time">{{ parseTime(props.item.createTime) }}</span>
      <div class="chat-message-avatar">
        <el-avatar :src="userAvatar" />
      </div>
    </div>
    <div class="chat-message-body">
      <div v-if="props.item.content && props.item.content.trim()" class="chat-message-bubble">
        {{ props.item.content }}
      </div>
      <div class="chat-message-actions">
        <el-tooltip content="复制" placement="bottom">
          <el-button
            class="chat-message-action-btn"
            link
            v-copyText="props.item.content"
            v-copyText:callback="copyTextSuccess"
          >
            <el-icon size="17"><DocumentCopy /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip v-if="props.item.id > 0" content="删除" placement="bottom">
          <el-button
            class="chat-message-action-btn"
            link
            @click="onDelete(props.item.id)"
          >
            <el-icon size="17"><Delete /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="编辑" placement="bottom">
          <el-button
            class="chat-message-action-btn"
            link
            @click="onEdit(props.item.content)"
          >
            <el-icon size="17"><Edit /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>
  </div>
</template>

<script setup>
import useUserStore from '@/store/modules/user'
import useChatStore from '@/store/modules/chat'
import { useMessageActions } from '../../composables/useMessageActions.js'
import userAvatarDefaultImg from '@/assets/images/profile.jpg'

const userStore = useUserStore()
const chatStore = useChatStore()
const { onDelete, copyTextSuccess } = useMessageActions()

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

// 编辑消息
const onEdit = (content) => {
  chatStore.setCurrentPrompt(content)
}

/** 用户头像 */
const userAvatar = computed(() => userStore.avatar || userAvatarDefaultImg)
</script>

<style lang="scss" scoped>
.chat-message {
  &.chat-message--user {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    margin-top: 25px;

    .chat-message-header {
      display: flex;
      align-items: center;
      gap: 10px;

      .chat-message-avatar {
        flex-shrink: 0;
      }

      .chat-message-time {
        font-size: 0.9rem;
        text-align: right;
      }
    }

    .chat-message-body {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      margin-top: 8px;
      min-width: 0;

      .chat-message-bubble {
        font-size: 0.95rem;
        color: var(--el-text-color-primary);
        background-color: var(--chat-user-bubble-bg);
        border-radius: 10px;
        padding: 10px;
        word-break: break-word;
        white-space: pre-wrap;
      }

      .chat-message-actions {
        display: flex;
        flex-direction: row-reverse;
        margin-top: 8px;
        gap: 2px;

        .chat-message-action-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          padding: 0;
          margin: 0;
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