<template>
  <div class="chat-message chat-message--assistant">
    <div class="chat-message-header">
      <div class="chat-message-avatar">
        <el-avatar :src="roleAvatar" />
      </div>
      <span class="chat-message-time">{{ parseTime(props.item.createTime) }}</span>
    </div>
    <div class="chat-message-body">
      <div class="chat-message-bubble">
        <assistant-reasoning
          :reasoning-content="props.item.reasoningContent || ''"
          :thinking="props.item.thinking ?? false"
        />
        <markdown-stream
          v-if="props.item.content"
          :content="props.item.content"
          :final="props.item.streamFinal ?? true"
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
        <el-tooltip v-if="props.item.provider" content="提供商" placement="top">
          <span class="chat-message-meta">{{ providerLabel }}</span>
        </el-tooltip>
        <el-tooltip v-if="props.item.model" content="模型" placement="top">
          <span class="chat-message-meta">{{ props.item.model }}</span>
        </el-tooltip>
        <el-tooltip v-if="props.item.totalTokens != null" content="消耗总Token数" placement="top">
          <span class="chat-message-meta">{{ props.item.totalTokens }} tokens</span>
        </el-tooltip>
      </div>
    </div>
  </div>
</template>

<script setup>
import MarkdownStream from '@/components/MarkdownStream/index.vue'
import AssistantReasoning from './AssistantReasoning.vue'
import { useMessageActions } from '../../composables/useMessageActions.js'
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()
const { onDelete, copyTextSuccess } = useMessageActions()
// 提供商字典：用于将提供商 value 翻译为可读 label 展示
const { ai_provider } = useDict('ai_provider')

const props = defineProps({
  item: {
    type: Object,
    required: true
  }
})

/** 角色头像（拼接 base API，与侧边栏列表的头像映射保持一致） */
const roleAvatar = computed(() => {
  return chatStore.activeConversation?.avatar
    ? import.meta.env.VITE_APP_BASE_API + chatStore.activeConversation.avatar
    : roleAvatarDefaultImg
})

/** 提供商字段翻译为字典 label（字典未加载时回退为原始 value） */
const providerLabel = computed(() => {
  const provider = props.item.provider
  if (!provider) return ''
  const dict = (ai_provider.value || []).find((d) => d.value === provider)
  return dict ? dict.label : provider
})
</script>

<style lang="scss" scoped>
.chat-message {
  &.chat-message--assistant {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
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
        text-align: left;
      }
    }

    .chat-message-body {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      margin-top: 8px;
      min-width: 0;

      .chat-message-bubble {
        display: flex;
        flex-direction: column;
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
        align-items: center;
        gap: 8px;
        margin-top: 8px;

        .chat-message-meta {
          font-size: 0.75rem;
          color: var(--el-text-color-secondary);
        }

        .chat-message-action-btn {
          display: flex;
          margin: 0;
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