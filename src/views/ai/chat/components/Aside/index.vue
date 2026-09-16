<template>
  <el-aside class="chat-aside" :class="{ 'is-collapsed': collapsed }">
    <!-- 头部：品牌信息 + 操作图标 + 开启新对话按钮 -->
    <div class="chat-aside-header">
      <!-- 第一行：Lucky-Ai，搜索 + 收起 -->
      <div class="chat-aside-header-row">
        <div class="chat-aside-header-brand">
          <span class="chat-aside-header-name">Lucky-AI</span>
        </div>
        <div class="chat-aside-header-actions">
          <el-tooltip v-if="!batchMode" content="搜索对话" placement="bottom">
            <el-button class="chat-aside-icon-btn" circle @click="openSearch">
              <el-icon><Search /></el-icon>
            </el-button>
          </el-tooltip>
          <el-tooltip content="收起对话列表" placement="bottom">
            <el-button class="chat-aside-icon-btn" circle @click="handleCollapse">
              <el-icon><Fold /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </div>
      <!-- 第二行：开启新对话（圆角白色按钮）/ 批量管理模式下展示选择状态 -->
      <div class="chat-aside-header-new">
        <el-button v-if="!batchMode" class="chat-aside-new-btn" @click="createConversation">
          <el-icon><Plus /></el-icon>
          <span>开启新对话</span>
        </el-button>
        <div v-else class="chat-aside-batch-header">
          <span class="chat-aside-batch-title">
            {{ selectedIds.length > 0 ? `已选择 ${selectedIds.length} 个对话` : '选择对话' }}
          </span>
          <el-tooltip content="退出批量管理" placement="bottom">
            <el-button
              class="chat-aside-icon-btn chat-aside-batch-exit"
              circle
              @click="exitBatchMode"
            >
              <el-icon><Close /></el-icon>
            </el-button>
          </el-tooltip>
        </div>
      </div>
    </div>

    <!-- 对话列表 -->
    <div class="chat-aside-list" v-loading="loading">
      <!-- 空状态提示：无任何对话时展示 -->
      <el-empty
        v-if="!loading && conversationList.length === 0"
        description="暂无对话，快来开启新对话吧~"
        :image-size="80"
      />
      <template v-for="conversationKey in Object.keys(conversationMap)" :key="conversationKey">
        <!-- 分组标题 -->
        <div v-if="conversationMap[conversationKey].length" class="chat-aside-group">
          <el-text class="chat-aside-group-text" size="small" tag="b">
            {{ conversationKey }}
          </el-text>
        </div>
        <!-- 分组下的对话项 -->
        <conversation-item
          v-for="conversation in conversationMap[conversationKey]"
          :key="conversation.id"
          :conversation="conversation"
          :is-active="!batchMode && conversation.id == chatStore.activeConversationId"
          :in-progress="!!chatStore.conversationStates[conversation.id]?.conversationInProgress"
          :batch-mode="batchMode"
          :checked="selectedIds.includes(String(conversation.id))"
          @select="handleConversationClick"
          @toggle="toggleSelectConversation"
          @command="handleItemCommand"
        />
      </template>
    </div>

    <!-- 底部工具栏 -->
    <div class="chat-aside-toolbar" v-if="conversationList.length > 0">
      <!-- 常规模式：角色仓库 + 批量管理入口 -->
      <template v-if="!batchMode">
        <div class="chat-aside-toolbar-item" @click="handleRoleRepository">
          <el-icon><User /></el-icon>
          <el-text class="chat-aside-toolbar-text" size="small">角色仓库</el-text>
        </div>
        <div class="chat-aside-toolbar-item" @click="enterBatchMode">
          <el-icon><Finished /></el-icon>
          <el-text class="chat-aside-toolbar-text" size="small">批量管理</el-text>
        </div>
      </template>
      <!-- 批量管理模式：置顶/取消置顶 + 删除（未选择对话时禁用） -->
      <template v-else>
        <div
          class="chat-aside-toolbar-item"
          :class="{ 'is-disabled': selectedIds.length === 0 }"
          @click="handleBatchPin"
        >
          <el-icon>
            <Top v-if="!allSelectedPinned" />
            <Bottom v-else />
          </el-icon>
          <el-text class="chat-aside-toolbar-text" size="small">{{ batchPinText }}</el-text>
        </div>
        <div
          class="chat-aside-toolbar-item is-danger"
          :class="{ 'is-disabled': selectedIds.length === 0 }"
          @click="handleBatchDelete"
        >
          <el-icon><Delete /></el-icon>
          <el-text class="chat-aside-toolbar-text" size="small">删除</el-text>
        </div>
      </template>
    </div>

    <!-- 角色仓库抽屉 -->
    <role-drawer ref="roleDrawerRef" @onUseRole="handleRoleUse" />

    <!-- 对话 Form -->
    <conversation-form ref="conversationFormRef" @success="refreshConversationList" />

    <!-- 搜索弹层（独立子组件，Teleport 到 body） -->
    <search-panel
      ref="searchPanelRef"
      :conversation-list="conversationList"
      :active-conversation-id="chatStore.activeConversationId"
      @select="handleSearchSelect"
    />
  </el-aside>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  getMyChatConversationList,
  addMyChatConversation,
  updateMyChatConversation,
  deleteMyChatConversation,
  updateMyChatConversationPinned,
} from '@/api/ai/chat/conversation'
import RoleDrawer from '../Role/index.vue'
import ConversationForm from './ConversationForm.vue'
import ConversationItem from './ConversationItem.vue'
import SearchPanel from './SearchPanel.vue'
import { groupByUpdateTime } from '../../composables/useConversationGroup.js'
import { useChatScrollBus } from '../../composables/useChatScrollBus'
import { useConversationUpdateBus } from '../../composables/useConversationUpdateBus'
import { YesNo } from '@/enums/system'
import useChatStore from '@/store/modules/chat'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()
// 滚动事件总线：切换对话后触发 Main 滚动到底部
const { emitScrollBottom } = useChatScrollBus()
// 对话更新事件总线：流式期间 update-conversation 事件触发，更新时间后重新分组
const { onConversationUpdate, offConversationUpdate } = useConversationUpdateBus()

// 是否收起对话列表（true 收起，false 展开）
defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
})

// 定义事件
const emit = defineEmits(['update:collapsed'])

// 定义属性
const conversationList = ref([]) // 对话列表（全集，用于搜索匹配）
const conversationMap = ref({}) // 对话分组 (置顶、今天、昨天、7天内、30天内、年-月)
const loading = ref(false) // 加载中
const roleDrawerRef = ref() // 角色仓库引用
const conversationFormRef = ref() // 更新对话 Form 引用
const searchPanelRef = ref() // 搜索弹层引用
const batchMode = ref(false) // 是否处于批量管理模式
const selectedIds = ref([]) // 批量管理模式下已选择的对话编号（统一转为字符串，兼容前后端类型差异）

/** 已选择的对话列表 */
const selectedConversations = computed(() => {
  return conversationList.value.filter(item => selectedIds.value.includes(String(item.id)))
})

/** 已选对话是否全部为置顶（仅包含置顶对话时按钮文案显示"取消置顶"） */
const allSelectedPinned = computed(() => {
  return (
    selectedConversations.value.length > 0 &&
    selectedConversations.value.every(item => item.pinned === YesNo.YES)
  )
})

/** 置顶按钮文案：选中仅包含置顶对话时为"取消置顶"，包含未置顶对话时始终为"置顶" */
const batchPinText = computed(() => {
  return allSelectedPinned.value ? '取消置顶' : '置顶'
})

/** 打开搜索弹层（委托给 SearchPanel 子组件） */
const openSearch = () => {
  searchPanelRef.value?.open()
}

/** 收起对话列表 */
const handleCollapse = () => {
  emit('update:collapsed', true)
}

/** 搜索弹层选中对话 */
const handleSearchSelect = async id => {
  // 选中对话（内部已处理 store 更新与消息加载）
  await handleConversationClick(id)
}

/** 编辑对话 */
const handleEditConversation = id => {
  conversationFormRef.value.openForm(id)
}

/** 角色仓库 */
const handleRoleRepository = () => {
  roleDrawerRef.value.openDrawer()
}

/** 点击对话 */
const handleConversationClick = async id => {
  // 查找选中的对话
  const conversation = conversationList.value.find(item => item.id === id)
  // 更新选中的对话
  chatStore.setActiveConversation(conversation)

  // 无缓存时从 API 加载消息（流式期间切走的对话，其占位消息已由 meta 事件就地补齐缓存，无需重新加载）
  const state = chatStore.conversationStates[id]
  if (!state) {
    await chatStore.getMessageList()
  }

  // 等待 DOM 渲染完成后滚动到底部（有缓存时不走 API 请求，需主动等待渲染）
  await nextTick()
  // 滚动到底部（通过事件总线通知 Main）
  emitScrollBottom(true)
}

/** 应用对话更新事件：更新对应对话的更新时间并重新计算时间分组 */
const applyConversationUpdate = ({ id, updateTime }) => {
  // 按对话编号查找目标对话（编号统一为字符串，兼容前后端类型差异）
  const conversation = conversationList.value.find(item => String(item.id) === String(id))
  if (!conversation || !updateTime) return
  // 对话对象引用不变，仅更新时间后重新计算分组
  conversation.updateTime = updateTime
  conversationMap.value = groupByUpdateTime(conversationList.value)
}

/** 获取对话列表 */
const getChatConversationList = async () => {
  try {
    // 加载中
    loading.value = true
    // 获取对话数据
    const { data: conversationData } = await getMyChatConversationList()
    conversationList.value = conversationData
    // 没有任何对话情况
    if (conversationList.value.length === 0) {
      chatStore.clearActiveConversation()
      conversationMap.value = {}
      return conversationList.value
    }
    // 对话根据更新时间分组(置顶、今天、昨天、7天内、30天内、年-月)
    conversationMap.value = groupByUpdateTime(conversationList.value)
    // 返回对话列表（供创建新对话后按返回的 id 定位选中）
    return conversationList.value
  } finally {
    // 加载完成
    loading.value = false
  }
}

/** 新建对话 */
const createConversation = async () => {
  // 当前已是欢迎页（无活动对话），提示用户
  if (chatStore.activeConversationId == null) {
    proxy.$modal.msgSuccess('已是最新对话')
    return
  }
  // 仅取消选中当前对话以展示欢迎页（实际对话在首次发送消息时按需创建）
  // 保留原对话缓存与进行中的流：流式期间切走时流继续在后台执行，
  // 流结束时由 meta 事件就地补齐缓存中的占位消息，切回后直接展示真实数据
  chatStore.deactivateActiveConversation()
}

/** 删除聊天对话（走批量删除接口，单个编号以列表形式提交） */
const deleteChatConversation = conversation => {
  // 删除的二次确认
  proxy.$modal
    .confirm(`是否确认删除对话 - ${conversation.title}?`)
    .then(() => {
      return deleteMyChatConversation([conversation.id])
    })
    .then(async () => {
      proxy.$modal.msgSuccess('对话已删除')
      // 刷新列表
      await getChatConversationList()
      // 如果删除的是当前选中的对话，则清空;否则移除缓存状态
      if (chatStore.activeConversationId === conversation.id) {
        chatStore.clearActiveConversation()
      } else {
        // 移除缓存状态
        chatStore.removeConversationState(conversation.id)
      }
    })
    .catch(() => {})
}

/** 使用角色 */
const handleRoleUse = async role => {
  // 1. 创建角色对话，后端返回创建后的对话 id
  const { data: newId } = await addMyChatConversation({ roleId: role.id })
  // 2. 直接拉取对话列表（含刚创建的角色对话）
  await getChatConversationList()
  // 3. 依据返回的新对话 id 选中对话（内部会加载消息列表，确保角色的系统消息立即展示）
  await handleConversationClick(newId)
}

/** 进入批量管理模式 */
const enterBatchMode = () => {
  batchMode.value = true
  selectedIds.value = []
}

/** 退出批量管理模式 */
const exitBatchMode = () => {
  batchMode.value = false
  selectedIds.value = []
}

/** 批量管理模式下切换对话选中状态 */
const toggleSelectConversation = id => {
  const key = String(id)
  const index = selectedIds.value.indexOf(key)
  if (index > -1) {
    selectedIds.value.splice(index, 1)
  } else {
    selectedIds.value.push(key)
  }
}

/** 批量置顶/取消置顶（未选择对话时禁用） */
const handleBatchPin = async () => {
  if (selectedIds.value.length === 0) return
  // 仅包含置顶对话时执行取消置顶，包含未置顶对话时执行置顶
  const pinned = allSelectedPinned.value ? YesNo.NO : YesNo.YES
  await updateMyChatConversationPinned({
    ids: selectedIds.value,
    pinned: pinned,
  })
  proxy.$modal.msgSuccess('操作成功!')
  // 退出批量管理并刷新对话列表
  exitBatchMode()
  await getChatConversationList()
}

/** 批量删除（未选择对话时禁用） */
const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) return
  proxy.$modal
    .confirm(`是否确认删除已选择的 ${selectedIds.value.length} 个对话?`)
    .then(async () => {
      const ids = [...selectedIds.value]
      await deleteMyChatConversation(ids)
      proxy.$modal.msgSuccess('对话已删除')
      // 逐一移除已删除对话的缓存状态（中止进行中的流）
      ids.forEach(id => chatStore.removeConversationState(id))
      // 删除的对话包含当前选中的对话时，清空选中
      if (ids.includes(String(chatStore.activeConversationId))) {
        chatStore.setActiveConversation(null)
      }
      // 退出批量管理并刷新对话列表
      exitBatchMode()
      await getChatConversationList()
    })
    .catch(() => {})
}

/** 下拉菜单命令分发 */
const handleItemCommand = (command, conversation) => {
  switch (command) {
    case 'pin':
    case 'unpin':
      handleTop(conversation)
      break
    case 'edit':
      handleEditConversation(conversation.id)
      break
    case 'delete':
      deleteChatConversation(conversation)
      break
  }
}

/** 对话置顶 */
const handleTop = async conversation => {
  // 更新对话置顶
  const pinned = conversation.pinned === YesNo.YES ? YesNo.NO : YesNo.YES
  await updateMyChatConversation({ id: conversation.id, pinned: pinned })
  proxy.$modal.msgSuccess('操作成功!')
  // 刷新对话
  await getChatConversationList()
}

/** 刷新对话列表 */
const refreshConversationList = async id => {
  // 更新对话列表
  await getChatConversationList()
  // 查找需要刷新的对话
  const conversation = conversationList.value.find(item => item.id === id)
  // 更新 store 中的对话信息
  chatStore.setActiveConversation(conversation)
}

// 暴露 openSearch、createConversation、getChatConversationList 方法给父组件使用
defineExpose({ openSearch, createConversation, getChatConversationList })

onMounted(async () => {
  // 订阅对话更新事件（流式期间更新对话时间后重新分组）
  onConversationUpdate(applyConversationUpdate)
  // 获取对话列表
  await getChatConversationList()
})

onBeforeUnmount(() => {
  // 取消订阅，避免组件销毁后仍处理对话更新
  offConversationUpdate(applyConversationUpdate)
})
</script>

<style lang="scss" scoped>
.chat-aside {
  display: flex;
  flex-direction: column;
  width: 260px;
  height: 100%;
  padding: 10px 10px 0;
  overflow: hidden;
  background-color: var(--chat-aside-bg);
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &.is-collapsed {
    width: 0;
    padding: 10px 0 0;
  }

  // ========== 头部 ==========
  .chat-aside-header {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 240px;
    overflow: hidden;

    .chat-aside-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 32px;
    }

    .chat-aside-header-brand {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;

      .chat-aside-header-name {
        font-size: 18px;
        font-weight: 600;
        color: var(--el-text-color-primary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .chat-aside-header-actions {
      display: flex;
      align-items: center;
      flex-shrink: 0;

      .chat-aside-icon-btn {
        font-size: 16px;
        color: var(--el-text-color-regular);
        border: none;
        background-color: var(--chat-aside-bg);

        &:hover {
          color: var(--el-color-primary);
          background-color: var(--chat-aside-item-hover-bg);
        }
      }
    }

    .chat-aside-header-new {
      .chat-aside-new-btn {
        width: 100%;
        height: 40px;
        border-radius: 999px;
        background-color: var(--el-bg-color);
        border: 1px solid var(--el-border-color-lighter);
        color: var(--el-text-color-primary);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        font-size: 14px;

        &:hover {
          background-color: var(--el-fill-color-light);
          border-color: var(--el-border-color-light);
          color: var(--el-color-primary);
        }
      }

      // 批量管理模式：选择状态 + 退出按钮
      .chat-aside-batch-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 40px;
        padding: 0 4px;

        .chat-aside-batch-title {
          font-size: 14px;
          color: var(--el-text-color-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .chat-aside-batch-exit {
          border: 1px solid var(--el-border-color);
          background-color: var(--el-bg-color);

          &:hover {
            color: var(--el-color-primary);
            border-color: var(--el-color-primary);
            background-color: var(--el-bg-color);
          }
        }
      }
    }
  }

  // ========== 对话列表 ==========
  .chat-aside-list {
    flex: 1;
    min-width: 240px;
    margin-top: 12px;
    margin-right: -10px;
    padding-right: 10px;
    overflow-y: auto;
    overflow-x: hidden;
    // 滚动条默认隐藏（thumb 透明但仍占位，避免显隐时内容抖动），悬浮时才显示
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;

    &:hover {
      scrollbar-color: var(--el-border-color) transparent;
    }

    .chat-aside-group {
      position: sticky;
      top: 0;
      z-index: 1;
      margin: 4px -10px 0;
      padding: 10px 10px 0;
      background-color: var(--chat-aside-bg);

      .chat-aside-group-text {
        margin: 0 4px;
      }
    }
  }

  // ========== 底部工具栏 ==========
  .chat-aside-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 36px;
    // 左右内边距加大，使工具项向中间靠拢，避免文本贴边
    padding: 0 36px;
    margin: 0 -10px;
    background-color: var(--chat-aside-toolbar-bg);
    box-shadow: var(--chat-aside-toolbar-shadow);
    color: var(--el-text-color-regular);
    min-width: 240px;
    overflow: hidden;
    flex-shrink: 0;

    .chat-aside-toolbar-item {
      display: flex;
      align-items: center;
      cursor: pointer;
      white-space: nowrap;
      transition: opacity 0.2s ease;

      &:hover {
        opacity: 0.8;
      }

      .chat-aside-toolbar-text {
        margin-left: 4px;
      }

      // 删除操作：字体及图标红色显示
      &.is-danger {
        color: var(--el-color-danger);

        .chat-aside-toolbar-text {
          color: var(--el-color-danger);
        }
      }

      // 未选择对话时禁用置顶/删除
      &.is-disabled {
        opacity: 0.45;
        cursor: not-allowed;
        pointer-events: none;
      }
    }
  }
}
</style>
