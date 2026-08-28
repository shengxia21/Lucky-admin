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
        placeholder="向 Lucky-AI 提问（Shift+Enter 换行，按下 Enter 发送）"
        rows="1"
      ></textarea>
      <div class="chat-footer-actions">
        <div class="chat-footer-toggles">
          <el-tooltip content="先思考后回答，解决推理问题" placement="top">
            <el-button
              round
              :icon="MagicStick"
              :class="{ 'is-active': enableThinking }"
              @click="enableThinking = !enableThinking"
            >
              深度思考
            </el-button>
          </el-tooltip>
          <el-tooltip :content="searchTooltip" placement="top">
            <el-button
              round
              :icon="Search"
              :class="{ 'is-active': enableSearch }"
              @click="enableSearch = !enableSearch"
            >
              {{ searchText }}
            </el-button>
          </el-tooltip>
          <el-select
            v-model="activeModelId"
            class="chat-footer-model-select"
            placeholder="请选择聊天模型"
          >
            <el-option-group
              v-for="group in groupedModelOptions"
              :key="group.provider"
              :label="group.label"
            >
              <el-option
                v-for="model in group.options"
                :key="model.id"
                :label="model.model"
                :value="model.id"
              />
            </el-option-group>
          </el-select>
        </div>
        <el-button
          v-if="!chatStore.conversationInProgress"
          type="primary"
          :disabled="!hasContent"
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
import { AiModelType } from '@/enums/ai'
import { YesNo } from '@/enums/system'
import { MagicStick, Search } from '@element-plus/icons-vue'
import { addMyChatConversation } from '@/api/ai/chat/conversation'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()
// 流式发送与停止
const { sendMessage, stopStream } = useChatStream()
// 提供商字典：用于将提供商 value 转为可读 label 作为分组名
const { ai_provider } = useDict('ai_provider')
// 注入父组件提供的侧边栏列表刷新方法（用于欢迎页发送消息创建新对话后刷新列表）
const refreshAsideConversationList = inject('refreshAsideConversationList', () => {})

// 本地输入内容（无活动对话时使用，如欢迎页输入框）
const localPrompt = ref('')

// 使用 computed get/set 绑定输入内容：有活动对话时绑到 store，否则用本地 ref
const promptModel = computed({
  get: () => (chatStore.activeConversationId ? chatStore.currentPrompt : localPrompt.value),
  set: (val) => {
    if (chatStore.activeConversationId) {
      chatStore.setCurrentPrompt(val)
    } else {
      localPrompt.value = val
    }
  }
})

// 深度思考开关
const enableThinking = ref(cache.local.getJSON('chat_enableThinking') ?? false)
// 联网搜索开关
const enableSearch = ref(cache.local.getJSON('chat_enableSearch') ?? false)
// 输入法组合状态
const isComposing = ref(false)

// 是否有可发送的内容（去除首尾空白后非空），控制发送按钮的禁用状态
const hasContent = computed(() => !!promptModel.value?.trim())
// 当前选中的模型 ID
const activeModelId = ref(cache.local.getJSON('chat_activeModelId') ?? null)

// 聊天模型列表
const modelOption = ref([])

// 按提供商分组的模型选项，供 el-option-group 使用
const groupedModelOptions = computed(() => {
  // 提供商 value -> 可读 label 的映射（字典未加载时回退为原始 value）
  const providerLabelMap = new Map(
    (ai_provider.value || []).map((dict) => [dict.value, dict.label])
  )
  const groupMap = new Map()
  modelOption.value.forEach((model) => {
    if (!groupMap.has(model.provider)) {
      groupMap.set(model.provider, {
        provider: model.provider,
        label: providerLabelMap.get(model.provider) ?? model.provider,
        options: []
      })
    }
    groupMap.get(model.provider).options.push(model)
  })
  return Array.from(groupMap.values())
})

// 当前选中的模型对象（用于读取模型能力字段，如 enableSearch）
const activeModel = computed(() =>
  modelOption.value.find((model) => model.id === activeModelId.value)
)

/**
 * 搜索按钮文案与提示
 * 模型 enableSearch=true：原生联网搜索，文案"联网搜索"，提示"模型原生搜索，由模型按需搜索网页"
 * 模型 enableSearch=false：智能搜索（非原生），文案"智能搜索"，提示"按需搜索网页"
 */
const searchText = computed(() =>
  activeModel.value?.enableSearch === YesNo.YES ? '联网搜索' : '智能搜索'
)
const searchTooltip = computed(() =>
  activeModel.value?.enableSearch === YesNo.YES
    ? '模型原生搜索，由模型按需搜索网页'
    : '按需搜索网页'
)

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
 * @returns {boolean} 是否已触发发送
 */
const validateAndSend = () => {
  // 无活动对话（欢迎页）：内容校验通过后异步创建对话并发送
  if (chatStore.activeConversationId == null) {
    const content = localPrompt.value?.trim()
    if (!content) {
      return false
    }
    // 同步返回 true，以便调用方（Enter 键）据此阻止默认换行；实际发送走异步流程
    sendFromWelcome(content)
    return true
  }
  // 有活动对话：原有同步发送逻辑
  const content = chatStore.currentPrompt?.trim()
  if (!content) {
    return false
  }
  sendMessage(content, {
    enableThinking: enableThinking.value,
    enableSearch: enableSearch.value,
    modelId: activeModelId.value
  })
  return true
}

/**
 * 欢迎页发送：先创建新对话并设为活动，再发送消息
 * 首次发送时按需创建对话，避免"开启新对话"即落库
 */
const sendFromWelcome = async (content) => {
  // 1. 创建新对话，后端返回创建后的对话 id
  const { data: newId } = await addMyChatConversation({ content: content })
  // 2. 直接拉取对话列表（含刚创建的新对话），并依据返回的新对话 id 在列表中定位
  const conversationList = await refreshAsideConversationList()
  const conversation = conversationList?.find((item) => item.id === newId)
  // 3. 设为当前活动对话（触发视图从欢迎页切换到对话页）
  chatStore.setActiveConversation(conversation)
  // 4. 清空本地输入
  localPrompt.value = ''
  // 5. 发送消息（此时 activeConversationId 已就绪，sendMessage 内部快照将使用新对话 ID）
  sendMessage(content, {
    enableThinking: enableThinking.value,
    enableSearch: enableSearch.value,
    modelId: activeModelId.value
  })
}

/** 处理 Enter 键发送 */
const handleEnter = (event) => {
  if (isComposing.value || chatStore.conversationInProgress) {
    event.preventDefault()
    return
  }
  // 校验通过后阻止默认换行并发送（空内容静默返回，允许换行）
  if (validateAndSend()) {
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
  validateAndSend()
}

/** 处理停止按钮点击 */
const handleStop = () => {
  stopStream()
}

// 拉取聊天模型下拉列表
onMounted(async () => {
  const { data: modelList } = await getModelOptionSelect(AiModelType.CHAT)
  modelOption.value = modelList
})
</script>

<style lang="scss" scoped>
.chat-footer {
  padding: 10px 20px 20px;

  .chat-footer-card {
    width: 100%;
    max-width: 774px;
    margin: 0 auto;
    padding: 9px 10px;
    border: 1px solid var(--el-border-color);
    border-radius: 20px;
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

          :deep(.el-select__wrapper) {
            box-shadow: none;
          }

          :deep(.el-select__placeholder) {
            position: static;
            transform: none;
          }
        }
      }
    }
  }
}
</style>
