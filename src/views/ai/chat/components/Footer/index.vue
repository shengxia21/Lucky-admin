<template>
  <footer class="chat-footer">
    <div class="chat-footer-card">
      <textarea
        ref="textareaRef"
        class="chat-footer-textarea"
        v-model="promptModel"
        @keydown.enter.exact="handleEnter"
        @keydown.shift.enter="handleShiftEnter"
        @compositionstart="chatStore.isComposing = true"
        @compositionend="chatStore.isComposing = false"
        placeholder="问我任何问题...（Shift+Enter 换行，按下 Enter 发送）"
        rows="1"
      ></textarea>
      <div class="chat-footer-actions">
        <div class="chat-footer-toggles">
          <el-button
            round
            :class="{ 'is-active': chatStore.enableThinking }"
            @click="chatStore.enableThinking = !chatStore.enableThinking"
          >
            深度思考
          </el-button>
          <el-button
            round
            :class="{ 'is-active': chatStore.enableSearch }"
            @click="chatStore.enableSearch = !chatStore.enableSearch"
          >
            联网搜索
          </el-button>
        </div>
        <el-button
          v-if="!chatStore.conversationInProgress"
          type="primary"
          @click="handleSendByButton"
        >
          发送
        </el-button>
        <el-button
          v-else
          type="danger"
          @click="handleStop"
        >
          停止
        </el-button>
      </div>
    </div>
  </footer>
</template>

<script setup>
import useChatStore from '@/store/modules/chat'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

// 使用 computed get/set 实现 v-model 绑定到 conversationStates 中的 prompt
const promptModel = computed({
  get: () => chatStore.currentPrompt,
  set: (val) => chatStore.setCurrentPrompt(val)
})

// 缓存开关状态到本地存储
watch(() => chatStore.enableThinking, (val) => {
  proxy.$cache.local.setJSON('chat_enableThinking', val)
})
watch(() => chatStore.enableSearch, (val) => {
  proxy.$cache.local.setJSON('chat_enableSearch', val)
})

/** 处理 Enter 键发送 */
const handleEnter = (event) => {
  if (chatStore.isComposing || chatStore.conversationInProgress) {
    event.preventDefault()
    return
  }
  const content = chatStore.currentPrompt?.trim()
  if (content) {
    event.preventDefault()
    chatStore.sendMessage(content)
  }
}

/** 处理 Shift+Enter 换行 */
const handleShiftEnter = (event) => {
  if (chatStore.isComposing) {
    event.preventDefault()
    return
  }
}

/** 处理发送按钮点击 */
const handleSendByButton = () => {
  const content = chatStore.currentPrompt?.trim()
  if (chatStore.activeConversationId == null) {
    proxy.$modal.msgError('还没创建或选择对话，不能发送!')
    return
  }
  if (content.length < 1) {
    proxy.$modal.msgError('发送失败，原因：内容为空！')
    return
  }
  chatStore.sendMessage(content)
}

/** 处理停止按钮点击 */
const handleStop = () => {
  chatStore.stopStream()
}
</script>

<style lang="scss" scoped>
.chat-footer {
  padding: 10px 20px 20px;

  .chat-footer-card {
    padding: 9px 10px;
    border: 1px solid var(--el-border-color);
    border-radius: 12px;
    background-color: var(--el-bg-color);
    transition: border-color 0.2s;

    &:focus-within {
      border-color: var(--el-color-primary);
    }

    .chat-footer-textarea {
      display: block;
      width: 100%;
      min-height: 60px;
      max-height: 240px;
      field-sizing: content;
      padding: 0;
      border: none;
      outline: none;
      resize: none;
      font-size: 15px;
      line-height: 1.6;
      font-family: inherit;
      color: var(--el-text-color-primary);
      background-color: transparent;

      &::placeholder {
        color: var(--el-text-color-placeholder);
      }
    }

    .chat-footer-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;

      .chat-footer-toggles {
        display: flex;
        align-items: center;
        gap: 1px;

        .el-button.is-active {
          border-color: var(--el-color-primary);
          color: var(--el-color-primary);
          transition: border-color 0.2s, color 0.2s;
        }
      }
    }
  }
}
</style>
