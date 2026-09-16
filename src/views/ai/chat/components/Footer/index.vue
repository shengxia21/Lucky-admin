<template>
  <footer class="chat-footer">
    <!-- 勾选模式：输入框区域替换为 全选 / 取消 / 删除 操作栏 -->
    <div v-if="chatStore.messageSelectMode" class="chat-footer-select-bar">
      <el-checkbox
        class="chat-footer-select-all"
        :model-value="allSelected"
        :indeterminate="indeterminate"
        @change="handleSelectAll"
      >
        全选
      </el-checkbox>
      <div class="chat-footer-select-actions">
        <el-button round @click="handleCancelSelect">取消</el-button>
        <el-button round color="#1a1a1a" :disabled="selectedCount === 0" @click="handleBatchDelete">
          删除
        </el-button>
      </div>
    </div>
    <div v-else class="chat-footer-card">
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
import { computed, getCurrentInstance, inject, onMounted, ref, watch } from 'vue'
import { useDict } from '@/utils/dict'
import useChatStore from '@/store/modules/chat'
import { useChatStream } from '../../composables/useChatStream'
import cache from '@/plugins/cache'
import { deleteMyChatMessageByIds } from '@/api/ai/chat/message'
import { YesNo } from '@/enums/system'
import { MagicStick, Search } from '@element-plus/icons-vue'
import { addMyChatConversation } from '@/api/ai/chat/conversation'
import { buildMessageGroupMap } from '../../utils/messageFactory'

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

// 聊天模型列表（取自 store 缓存，首次进入聊天模块时请求一次，组件重建时复用）
const modelOption = computed(() => chatStore.modelOptions)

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

// ========== 消息勾选模式（批量删除） ==========

// 全部组编号列表（每组即用户消息编号，占位/系统消息不参与勾选）
const allGroupIds = computed(() =>
  chatStore.activeMessageList
    .filter((m) => m.type === 'user' && m.id > 0)
    .map((m) => m.id)
)

// 勾选的组数量
const selectedCount = computed(() => chatStore.selectedMessageIds.length)

// 是否全选（有组且全部勾选）
const allSelected = computed(() =>
  allGroupIds.value.length > 0 && selectedCount.value === allGroupIds.value.length
)

// 部分选中态（全选框的半选样式）
const indeterminate = computed(() =>
  selectedCount.value > 0 && selectedCount.value < allGroupIds.value.length
)

/** 全选/清空所有组 */
const handleSelectAll = (selected) => {
  chatStore.setMessageGroupsSelected(allGroupIds.value, selected)
}

/** 取消勾选，退出勾选模式 */
const handleCancelSelect = () => {
  chatStore.exitMessageSelectMode()
}

/** 批量删除勾选的对话记录（一组仅提交用户消息编号，后端依据 reply_id 级联删除助手回复） */
const handleBatchDelete = () => {
  if (selectedCount.value === 0) return
  proxy.$modal.confirm(`删除选中${selectedCount.value}组对话记录？`).then(async () => {
    const ids = [...chatStore.selectedMessageIds]
    await deleteMyChatMessageByIds(ids)
    proxy.$modal.msgSuccess('删除成功！')
    // 本地移除勾选组的消息（用户消息 + 其助手回复）并退出勾选模式
    chatStore.removeSelectedMessageGroups(buildMessageGroupMap(chatStore.activeMessageList))
  }).catch(() => {})
}

// 拉取聊天模型下拉列表（store 内缓存，组件重建时不会重复请求；失败时由请求拦截器统一提示）
onMounted(() => {
  chatStore.ensureModelOptions()
})
</script>

<style lang="scss" scoped>
.chat-footer {
  padding: 10px 20px 20px;
  // 与消息区（.chat-main）背景保持一致，避免透明底透出后台深色
  background-color: var(--el-bg-color);

  // 勾选模式操作栏：与输入框卡片同宽同高，左侧全选、右侧取消/删除
  .chat-footer-select-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    max-width: 774px;
    margin: 0 auto;
    padding: 9px 10px;
    // 与输入框卡片常规高度（122px）一致，避免模式切换时 footer 高度变化导致窗口整体偏移
    min-height: 122px;

    .chat-footer-select-all {
      height: auto;

      :deep(.el-checkbox__label) {
        font-size: 15px;
        color: var(--el-text-color-primary);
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

    .chat-footer-select-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }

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
