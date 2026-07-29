<template>
  <footer class="chat-footer">
    <div class="chat-footer-card">
      <textarea
        ref="textareaRef"
        class="chat-footer-textarea"
        v-model="promptModel"
        @keydown.enter.exact="handleEnter"
        @keydown.shift.enter="handleShiftEnter"
        @compositionstart="isComposing = true"
        @compositionend="isComposing = false"
        placeholder="给 Lucky-AI 发送消息（Shift+Enter 换行，按下 Enter 发送）"
        rows="1"
      ></textarea>
      <div class="chat-footer-actions">
        <div class="chat-footer-toggles">
          <el-button
            round
            :class="{ 'is-active': enableThinking }"
            @click="enableThinking = !enableThinking"
          >
            深度思考
          </el-button>
          <el-button
            round
            :class="{ 'is-active': enableSearch }"
            @click="enableSearch = !enableSearch"
          >
            联网搜索
          </el-button>
          <el-select
            v-model="activeModelId"
            class="chat-footer-model-select"
            placeholder="请选择模型"
          >
            <el-option
              v-for="model in modelOption"
              :key="model.id"
              :label="model.platform + ' / ' + model.model"
              :value="model.id"
            />
          </el-select>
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
import { useChatStream } from '../../composables/useChatStream'
import cache from '@/plugins/cache'
import { optionSelect as getModelOptionSelect } from '@/api/ai/console/model'
import { AiModelTypeEnum } from '@/views/ai/utils/aiConstant'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()
// 流式发送与停止
const { sendMessage, stopStream } = useChatStream()

// 使用 computed get/set 实现 v-model 绑定到 conversationStates 中的 prompt
const promptModel = computed({
  get: () => chatStore.currentPrompt,
  set: (val) => chatStore.setCurrentPrompt(val)
})

// 深度思考开关
const enableThinking = ref(cache.local.getJSON('chat_enableThinking') ?? false)
// 联网搜索开关
const enableSearch = ref(cache.local.getJSON('chat_enableSearch') ?? false)
// 输入法组合状态
const isComposing = ref(false)
// 当前选中的模型 ID
const activeModelId = ref(cache.local.getJSON('chat_activeModelId') ?? null)

// 聊天模型列表
const modelOption = ref([])

// 缓存开关状态到本地存储
watch(enableThinking, (val) => {
  proxy.$cache.local.setJSON('chat_enableThinking', val)
})
watch(enableSearch, (val) => {
  proxy.$cache.local.setJSON('chat_enableSearch', val)
})
watch(activeModelId, (val) => {
  proxy.$cache.local.setJSON('chat_activeModelId', val)
})

/**
 * 校验并发送消息
 * @param {boolean} silent 校验不通过时是否静默（Enter 键静默，按钮点击提示）
 * @returns {boolean} 是否已触发发送
 */
const validateAndSend = (silent = false) => {
  if (chatStore.activeConversationId == null) {
    if (!silent) proxy.$modal.msgError('还没创建或选择对话，不能发送!')
    return false
  }
  const content = chatStore.currentPrompt?.trim()
  if (!content) {
    if (!silent) proxy.$modal.msgError('发送失败，内容不能为空！')
    return false
  }
  sendMessage(content, {
    enableThinking: enableThinking.value,
    enableSearch: enableSearch.value,
    modelId: activeModelId.value
  })
  return true
}

/** 处理 Enter 键发送 */
const handleEnter = (event) => {
  if (isComposing.value || chatStore.conversationInProgress) {
    event.preventDefault()
    return
  }
  // 校验通过后阻止默认换行并发送（空内容静默返回，允许换行）
  if (validateAndSend(true)) {
    event.preventDefault()
  }
}

/** 处理 Shift+Enter 换行 */
const handleShiftEnter = (event) => {
  if (isComposing.value) {
    event.preventDefault()
    return
  }
}

/** 处理发送按钮点击 */
const handleSendByButton = () => {
  validateAndSend(false)
}

/** 处理停止按钮点击 */
const handleStop = () => {
  stopStream()
}

// 拉取聊天模型下拉列表，并默认选中第一个
onMounted(async () => {
  const { data: modelList } = await getModelOptionSelect(AiModelTypeEnum.CHAT)
  modelOption.value = modelList
  if (modelOption.value.length > 0 && activeModelId.value == null) {
    activeModelId.value = modelOption.value[0].id
  }
})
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

        .chat-footer-model-select {
          margin-left: 12px;
          width: 240px;
        }
      }
    }
  }
}
</style>
