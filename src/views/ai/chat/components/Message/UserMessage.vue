<template>
  <div class="message-right-container">
    <div class="message-avatar">
      <el-avatar :src="userAvatar" />
    </div>
    <div class="message-content-right">
      <div>
        <el-text class="message-time">{{ parseTime(props.item.createTime) }}</el-text>
      </div>
      <!-- 文本内容行 -->
      <div class="message-text-right">
        <div v-if="props.item.content && props.item.content.trim()" class="message-user-bubble">
          {{ props.item.content }}
        </div>
      </div>
      <div class="message-actions-right">
        <el-button
          class="message-action-btn"
          link
          v-copyText="props.item.content"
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
        <el-button
          class="message-action-btn"
          link
          @click="onRefresh(props.item.content)"
        >
          <el-icon size="17"><RefreshRight /></el-icon>
        </el-button>
        <el-button
          class="message-action-btn"
          link
          @click="onEdit(props.item.content)"
        >
          <el-icon size="17"><Edit /></el-icon>
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import useUserStore from '@/store/modules/user'
import useChatStore from '@/store/modules/chat'
import userAvatarDefaultImg from '@/assets/images/profile.jpg'
import { RefreshRight, Edit } from '@element-plus/icons-vue'
import { deleteMyChatMessage } from '@/api/ai/chat/message'

const { proxy } = getCurrentInstance()
const userStore = useUserStore()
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

// 刷新消息
const onRefresh = (content) => {
  chatStore.sendMessage(content)
}

// 编辑消息
const onEdit = (content) => {
  chatStore.setCurrentPrompt(content)
}

/** 用户头像 */
const userAvatar = computed(() => userStore.avatar || userAvatarDefaultImg)

/** 复制成功提示 */
const copyTextSuccess = () => {
  proxy.$modal.msgSuccess('复制成功！')
}
</script>

<style lang="scss" scoped>
.message-right-container {
  display: flex;
  flex-direction: row-reverse;
  justify-content: flex-start;
  margin-top: 50px;

  .message-avatar {
    flex-shrink: 0;
  }

  .message-content-right {
    display: flex;
    flex-direction: column;
    text-align: left;
    margin: 0 15px;

    .message-time {
      text-align: left;
      line-height: 30px;
    }

    .message-text-right {
      display: flex;
      flex-direction: row-reverse;

      .message-user-bubble {
        font-size: 0.95rem;
        color: var(--el-color-white);
        display: inline;
        background-color: var(--el-color-primary);
        box-shadow: 0 0 0 1px var(--el-color-primary);
        border-radius: 10px;
        padding: 10px;
        width: auto;
        word-break: break-word;
        white-space: pre-wrap;
      }
    }

    .message-actions-right {
      display: flex;
      flex-direction: row-reverse;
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
          margin-right: 12px;
        }
      }
    }
  }
}
</style>