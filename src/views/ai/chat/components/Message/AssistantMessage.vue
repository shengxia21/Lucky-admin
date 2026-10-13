<template>
  <div
    class="chat-message chat-message--assistant"
    :class="{ 'is-select-mode': chatStore.messageSelectMode }"
  >
    <div class="chat-message-header">
      <!-- 勾选项统一挂在用户消息一侧（一组仅一个），助手消息始终展示头像 -->
      <div class="chat-message-avatar">
        <el-avatar :src="roleAvatar" />
      </div>
      <!-- 助手消息以完成时间为显示时间 -->
      <span v-if="item.finishTime" class="chat-message-time">
        {{ parseTime(item.finishTime) }}
      </span>
    </div>
    <div class="chat-message-body">
      <div class="chat-message-bubble">
        <!-- 气泡内失败提示：failed 展示失败原因文本 -->
        <div v-if="bubbleErrorState" class="chat-message-status is-failed">
          <span class="chat-message-status__tip">{{ bubbleErrorState.tip }}</span>
        </div>
        <assistant-reasoning
          :reasoning-content="item.reasoningContent || ''"
          :thinking="item.thinking ?? false"
        />
        <markdown-stream
          v-if="item.content"
          :content="item.content"
          :final="item.streamFinal ?? true"
        />
        <loading-dots v-if="item.loading" />
      </div>
      <message-actions :item="item" placement="top">
        <el-tooltip v-if="item.provider" content="提供商" placement="top">
          <span class="chat-message-meta">{{ providerLabel }}</span>
        </el-tooltip>
        <el-tooltip v-if="item.model" content="模型" placement="top">
          <span class="chat-message-meta">{{ item.model }}</span>
        </el-tooltip>
        <!-- 总Token（0 或 null 视为无消耗，不展示） -->
        <el-tooltip v-if="item.totalTokens > 0" content="消耗总Token数" placement="top">
          <span class="chat-message-meta">{{ item.totalTokens }} tokens</span>
        </el-tooltip>
        <!-- 生成耗时（秒）：完成时间 - 创建时间，随流终结的 update-message 事件与历史数据展示 -->
        <el-tooltip v-if="durationSeconds != null" content="生成耗时" placement="top">
          <span class="chat-message-meta">{{ durationSeconds }}s</span>
        </el-tooltip>
        <!-- 终态标记：aborted 展示取消提示，failed 展示请求错误，悬浮展示记忆轮数说明 -->
        <el-tooltip v-if="terminalStatus" :content="terminalStatus.tip" placement="top">
          <span class="chat-message-meta" :class="`is-${terminalStatus.type}`">
            {{ terminalStatus.label }}
          </span>
        </el-tooltip>
      </message-actions>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDict } from '@/utils/dict'
import { FlowStatus } from '@/enums/ai'
import MarkdownStream from '@/components/MarkdownStream/index.vue'
import AssistantReasoning from './AssistantReasoning.vue'
import LoadingDots from './LoadingDots.vue'
import MessageActions from './MessageActions.vue'
import { resolveAssetUrl } from '../../utils/asset'
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'
import useChatStore from '@/store/modules/chat'

const chatStore = useChatStore()
// 提供商字典：用于将提供商 value 翻译为可读 label 展示
const { ai_provider } = useDict('ai_provider')

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

/** 角色头像（与侧边栏列表的头像映射保持一致） */
const roleAvatar = computed(() => {
  return resolveAssetUrl(chatStore.activeConversation?.avatar) ?? roleAvatarDefaultImg
})

/** 提供商字段翻译为字典 label（字典未加载时回退为原始 value） */
const providerLabel = computed(() => {
  const provider = props.item.provider
  if (!provider) return ''
  const dict = (ai_provider.value || []).find(d => d.value === provider)
  return dict ? dict.label : provider
})

/**
 * 生成耗时（秒）：完成时间 - 创建时间（缺任一或差值为负时为 null 不显示）
 */
const durationSeconds = computed(() => {
  const { createTime, finishTime } = props.item
  if (!createTime || !finishTime) return null
  // 兼容 "yyyy-MM-dd HH:mm:ss" 格式：'-' 换 '/' 后交由 Date 解析（与 parseTime 行为一致）
  const start = new Date(String(createTime).replace(/-/g, '/'))
  const end = new Date(String(finishTime).replace(/-/g, '/'))
  const seconds = Math.round((end.getTime() - start.getTime()) / 1000)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null
})

/**
 * 气泡内失败提示：流状态 failed 时展示失败原因
 */
const bubbleErrorState = computed(() => {
  if (props.item.flowStatus === FlowStatus.FAILED) {
    return { tip: props.item.errorMessage || '回答生成失败' }
  }
  return null
})

/**
 * 操作区终态标记：aborted → 客户端已取消，failed → LLM 请求错误（label 主文案，tip 为悬浮说明）；其余状态为 null 不渲染
 */
const terminalStatus = computed(() => {
  const flowStatus = props.item.flowStatus
  if (flowStatus === FlowStatus.ABORTED)
    return { type: FlowStatus.ABORTED, label: '客户端已取消', tip: '无内容则不计入记忆轮数' }
  if (flowStatus === FlowStatus.FAILED)
    return { type: FlowStatus.FAILED, label: 'LLM请求错误', tip: '本组消息不计入记忆轮数' }
  return null
})
</script>

<style lang="scss" scoped>
.chat-message {
  &.chat-message--assistant {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    margin-top: 25px;

    // 勾选模式：气泡（含思考内容展开）与操作行保留展示但不响应自身点击，
    // 点击穿透到分组容器仅切换勾选状态
    &.is-select-mode {
      .chat-message-bubble,
      .chat-message-actions {
        pointer-events: none;
      }
    }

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
      align-items: stretch;
      margin-top: 8px;
      min-width: 0;

      .chat-message-bubble {
        display: flex;
        flex-direction: column;
        border-radius: 10px;
        padding: 5px 10px;

        .chat-message-status {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
          font-size: 0.8rem;

          // 失败态：醒目红色
          &.is-failed {
            color: var(--el-color-danger);
          }
        }
      }

      .chat-message-actions {
        .chat-message-meta {
          font-size: 0.75rem;
          color: var(--el-text-color-secondary);

          // 终态标记配色：取消态为警告色，失败态为错误色
          &.is-aborted {
            color: var(--el-color-warning);
          }

          &.is-failed {
            color: var(--el-color-danger);
          }
        }
      }
    }
  }
}
</style>
