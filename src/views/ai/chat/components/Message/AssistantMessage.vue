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
        <!-- 等待首字返回时的简易加载动画 -->
        <div v-if="props.item.loading" class="chat-message-loading">
          <span class="chat-message-loading-dot"></span>
          <span class="chat-message-loading-dot"></span>
          <span class="chat-message-loading-dot"></span>
        </div>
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
import { useMessageActions } from '../../composables/useMessageActions.js'
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()
const { onDelete, copyTextSuccess } = useMessageActions()

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

/** 角色头像 */
const roleAvatar = computed(() => chatStore.activeConversation?.avatar || roleAvatarDefaultImg)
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

      .chat-message-loading {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 0;

        .chat-message-loading-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: var(--el-text-color-placeholder);
          animation: chat-message-loading-bounce 1.2s infinite ease-in-out;

          &:nth-child(2) {
            animation-delay: 0.2s;
          }

          &:nth-child(3) {
            animation-delay: 0.4s;
          }
        }
      }

      @keyframes chat-message-loading-bounce {
        0%,
        60%,
        100% {
          transform: translateY(0);
          opacity: 0.4;
        }

        30% {
          transform: translateY(-4px);
          opacity: 1;
        }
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