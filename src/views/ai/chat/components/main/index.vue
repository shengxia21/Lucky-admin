<template>
  <el-main class="chat-main">
    <div class="chat-main-body">
      <div ref="messageContainer" class="chat-main-body-scroll">
        <!-- 消息内容包装层：供 ResizeObserver 监听渲染高度变化，异步渲染完成后自动滚动到底部 -->
        <!-- 勾选模式：容器追加 is-select-mode，按组渲染灰色圆角分组块 -->
        <div
          ref="messageContent"
          class="chat-main-body-content"
          :class="{ 'is-select-mode': chatStore.messageSelectMode }"
        >
          <!-- key 优先使用占位消息的本地稳定 key（localKey）：流结束补齐真实 ID 后 key 不变，DOM 不重建，避免闪烁与滚动跳动；真实消息回退使用 id -->
          <!-- 每条消息仍保持一个 .chat-main-message 节点，MessageNavigator 依赖其下标与 messageList 下标一一对应 -->
          <div
            v-for="(item, index) in chatStore.messageList"
            :key="item.localKey ?? item.id"
            class="chat-main-message"
            :class="messageGroupClass(index)"
            @click="handleSelectGroup(index)"
          >
            <assistant-message v-if="item.type !== 'user'" :item="item" />
            <user-message v-else :item="item" />
          </div>
        </div>
      </div>
      <!-- 回到底部 -->
      <transition name="el-fade-in">
        <div v-if="isAboveBottom" class="chat-main-back-bottom" @click="handleGoBottom">
          <el-button :icon="ArrowDownBold" circle />
        </div>
      </transition>
      <!-- 消息导航器：用户消息数大于 1 时展示，短横定位当前消息位置，点击可跳转 -->
      <message-navigator :scroll-container="messageContainer" />
    </div>
  </el-main>
</template>

<script setup>
import { computed, ref } from 'vue'
import AssistantMessage from '../Message/AssistantMessage.vue'
import UserMessage from '../Message/UserMessage.vue'
import MessageNavigator from '../MessageNavigator/index.vue'
import useChatStore from '@/store/modules/chat'
import { useChatScroll } from '../../composables/useChatScroll'
import { buildMessageGroupMap } from '../../utils/messageFactory'
import { ArrowDownBold } from '@element-plus/icons-vue'

const chatStore = useChatStore()
const messageContainer = ref(null)
// 消息内容包装层 ref：用于监听渲染高度变化，异步渲染增高时自动滚动到底部
const messageContent = ref(null)

// 消息列表滚动：订阅事件总线，处理来自 store / Aside / Header 的滚动指令
const { isAboveBottom, scrollToBottom } = useChatScroll(messageContainer, messageContent)

/**
 * 每条消息所属的组编号数组（下标与 chatStore.messageList 一一对应）
 * - 用户消息：组编号为自身编号
 * - 助手消息：优先 replyId，旧数据缺失时回退为前面最近的用户消息
 * - 系统消息及未持久化的占位消息为 null（不参与分组与勾选）
 */
const messageGroupIds = computed(() => {
  const list = chatStore.messageList
  const groupMap = buildMessageGroupMap(list)
  const ids = []
  let lastUserId = null
  for (const item of list) {
    let groupId = null
    if (item.type === 'user' && item.id > 0) {
      groupId = item.id
      lastUserId = item.id
    } else if (item.type === 'assistant') {
      groupId = groupMap.get(item.id) ?? lastUserId
    }
    ids.push(groupId)
  }
  return ids
})

/**
 * 勾选模式下的分组块样式类：组内首条圆角在上、末条圆角在下，
 * 中间无缝衔接形成一整块背景；组与组之间保留间距
 * @param {number} index 消息下标
 */
const messageGroupClass = (index) => {
  if (!chatStore.messageSelectMode) return null
  const groupIds = messageGroupIds.value
  const groupId = groupIds[index]
  return {
    'is-group-start': index === 0 || groupIds[index - 1] !== groupId,
    'is-group-end': index === groupIds.length - 1 || groupIds[index + 1] !== groupId
  }
}

/**
 * 勾选模式下点击分组内容区域：按组联动勾选
 * （非勾选模式不处理；组内操作按钮的点击已由 pointer-events 穿透到这里）
 * @param {number} index 消息下标
 */
const handleSelectGroup = (index) => {
  if (!chatStore.messageSelectMode) return
  const groupId = messageGroupIds.value[index]
  if (groupId == null) return
  chatStore.toggleMessageGroup(groupId)
}

/** 回到底部（"回到底部"按钮专用，直接跳转不做平滑滚动） */
const handleGoBottom = () => {
  scrollToBottom(true)
}
</script>

<style lang="scss" scoped>
.chat-main {
  display: flex;
  flex-direction: column;
  padding: 0;
  height: 100%;
  overflow: hidden;
  background-color: var(--el-bg-color);

  .chat-main-body {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: hidden;

    .chat-main-body-scroll {
      height: 100%;
      overflow-y: auto;
      padding: 0 20px;

      .chat-main-message {
        display: flex;
        flex-direction: column;
        width: 100%;
        max-width: 774px;
        margin: 0 auto;
      }

      // 勾选模式：用户消息 + 其助手回复为一组，整组包裹灰色圆角背景块。
      // 组内消息的 margin-top 置零、改由分组块统一承担内外边距，保证同一组的背景连续无缝；
      // 首条圆角在上、末条圆角在下，组与组之间保留间距
      .chat-main-body-content.is-select-mode {
        .chat-main-message {
          padding: 0 14px;
          background-color: var(--chat-select-group-bg);
          cursor: pointer;

          .chat-message {
            margin-top: 0;
            padding: 12px 0;
          }

          &.is-group-start {
            margin-top: 12px;
            padding-top: 4px;
            border-radius: 12px 12px 0 0;
          }

          &.is-group-end {
            padding-bottom: 4px;
            border-radius: 0 0 12px 12px;
          }

          &.is-group-start.is-group-end {
            border-radius: 12px;
          }
        }
      }
    }

    .chat-main-back-bottom {
      position: absolute;
      z-index: 10;
      bottom: 5px;
      left: 50%;
      transform: translateX(-50%);
    }
  }
}
</style>
