<template>
  <div
    class="chat-message chat-message--user"
    :class="{ 'is-select-mode': chatStore.messageSelectMode }"
  >
    <!-- 勾选模式：勾选框位于消息内容最左侧（一组一个勾选项，用户/助手回复联动；点击整组亦可勾选） -->
    <div
      v-if="chatStore.messageSelectMode && item.id > 0"
      class="chat-message-checkbox"
      @click.stop="onToggleGroup"
    >
      <el-checkbox :model-value="groupChecked" />
    </div>
    <div class="chat-message-main">
      <div class="chat-message-header">
        <!-- 发送时占位消息无时间，等待 update-message(user) 事件补齐后端创建时间后显示 -->
        <span v-if="item.createTime" class="chat-message-time">
          {{ parseTime(item.createTime) }}
        </span>
        <div class="chat-message-avatar">
          <el-avatar :src="userAvatar" />
        </div>
      </div>
      <div class="chat-message-body">
        <div v-if="item.content && item.content.trim()" class="chat-message-bubble">
          {{ item.content }}
        </div>
        <message-actions :item="item" placement="bottom" reverse>
          <el-tooltip content="编辑" placement="bottom">
            <el-button class="chat-message-action-btn" link @click="onEdit(item.content)">
              <el-icon size="17"><Edit /></el-icon>
            </el-button>
          </el-tooltip>
        </message-actions>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import useUserStore from '@/store/modules/user'
import useChatStore from '@/store/modules/chat'
import MessageActions from './MessageActions.vue'
import userAvatarDefaultImg from '@/assets/images/profile.jpg'

const userStore = useUserStore()
const chatStore = useChatStore()

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

/** 编辑消息：将内容回填到输入框 */
const onEdit = content => {
  chatStore.setCurrentPrompt(content)
}

/** 所属组编号（用户消息编号）：用户消息即自身编号 */
const groupUserId = computed(() => props.item.id)

/** 所在组是否已勾选 */
const groupChecked = computed(() => chatStore.selectedMessageIds.includes(groupUserId.value))

/** 切换所在组勾选状态 */
const onToggleGroup = () => {
  chatStore.toggleMessageGroup(groupUserId.value)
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

    // 勾选模式：横向布局，消息内容最左侧勾选框 + 右侧消息内容
    &.is-select-mode {
      flex-direction: row;
      align-items: flex-start;

      .chat-message-main {
        flex: 1;
        min-width: 0;
        // 承接原父容器的整体右对齐（时间/头像/气泡靠右）
        display: flex;
        flex-direction: column;
        align-items: flex-end;
      }

      // 勾选模式下气泡与操作行不响应自身点击：点击穿透到分组容器，仅切换勾选状态
      .chat-message-bubble,
      .chat-message-actions {
        pointer-events: none;
      }
    }

    .chat-message-checkbox {
      display: flex;
      align-items: center;
      // 位于消息内容左侧顶部（一组仅此一个勾选项）
      align-self: flex-start;
      margin-top: 0;
      flex-shrink: 0;
      margin-right: 12px;
      cursor: pointer;

      .el-checkbox {
        height: auto;
      }

      :deep(.el-checkbox__inner) {
        width: 18px;
        height: 18px;
        border-radius: 4px;

        // 只缩放对勾尺寸：EP 用 left/top 50% + translate(-45%, -60%) 居中，
        // 若改成像素定位会与它自带的 transform 叠加，导致选中时对勾偏移
        &::after {
          width: 4px;
          height: 9px;
        }
      }
    }

    .chat-message-header {
      display: flex;
      align-items: center;
      // header 撑满消息内容宽度，需显式靠右，否则时间/头像会贴左
      justify-content: flex-end;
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
    }
  }
}
</style>
