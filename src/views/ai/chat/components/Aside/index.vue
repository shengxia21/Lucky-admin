<template>
  <aside class="chat-aside" :class="{ 'is-collapsed': collapsed }">
    <!-- 头部：品牌信息 + 操作图标 + 开启新对话按钮 -->
    <div class="chat-aside-header">
      <!-- 第一行：Lucky-Ai，搜索 + 收起 -->
      <div class="chat-aside-header-row">
        <div class="chat-aside-header-brand">
          <span class="chat-aside-header-name">Lucky-AI</span>
        </div>
        <div class="chat-aside-header-actions">
          <el-tooltip v-if="!batchMode" content="搜索对话" placement="bottom">
            <el-button class="chat-aside-icon-btn" circle @click="openChatSearch">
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
        <el-button
          v-if="!batchMode"
          class="chat-aside-new-btn"
          @click="chatStore.startNewConversation()"
        >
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
    <div class="chat-aside-list" v-loading="chatStore.conversationListLoading">
      <!-- 空状态提示：无任何对话时展示 -->
      <el-empty
        v-if="!chatStore.conversationListLoading && chatStore.conversationList.length === 0"
        description="暂无对话，快来开启新对话吧~"
        :image-size="80"
      />
      <template v-for="(group, label) in chatStore.conversationGroups" :key="label">
        <!-- 分组标题 -->
        <div v-if="group.length" class="chat-aside-group">
          <el-text class="chat-aside-group-text" size="small" tag="b">
            {{ label }}
          </el-text>
        </div>
        <!-- 分组下的对话项 -->
        <conversation-item
          v-for="conversation in group"
          :key="conversation.id"
          :conversation="conversation"
          :is-active="!batchMode && conversation.id == chatStore.activeConversationId"
          :in-progress="!!chatStore.conversationStates[conversation.id]?.conversationInProgress"
          :batch-mode="batchMode"
          :checked="selectedIds.includes(String(conversation.id))"
          @select="chatStore.selectConversation"
          @toggle="toggleSelectConversation"
          @command="handleItemCommand"
        />
      </template>
    </div>

    <!-- 底部工具栏 -->
    <div class="chat-aside-toolbar" v-if="chatStore.conversationList.length > 0">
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
    <role-drawer ref="roleDrawerRef" @use-role="handleRoleUse" />

    <!-- 对话 Form -->
    <conversation-form ref="conversationFormRef" @success="refreshConversationList" />
  </aside>
</template>

<script setup>
import { getCurrentInstance, inject, onMounted, ref } from 'vue'
import {
  addMyChatConversation,
  updateMyChatConversation,
  deleteMyChatConversation,
} from '@/api/ai/chat/conversation'
import RoleDrawer from '../Role/index.vue'
import ConversationForm from './ConversationForm.vue'
import ConversationItem from './ConversationItem.vue'
import { useConversationBatch } from '../../composables/useConversationBatch'
import { YesNo } from '@/enums/system'
import useChatStore from '@/store/modules/chat'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

// 注入页面级提供的搜索弹层触发方法
const openChatSearch = inject('openChatSearch', () => {})

// 批量管理模式（模式进出、勾选、批量置顶/删除）
const {
  batchMode,
  selectedIds,
  allSelectedPinned,
  batchPinText,
  enterBatchMode,
  exitBatchMode,
  toggleSelectConversation,
  handleBatchPin,
  handleBatchDelete,
} = useConversationBatch()

// 是否收起对话列表（true 收起，false 展开）
defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
})

// 定义事件
const emit = defineEmits(['update:collapsed'])

const roleDrawerRef = ref() // 角色仓库引用
const conversationFormRef = ref() // 更新对话 Form 引用

/** 收起对话列表 */
const handleCollapse = () => {
  emit('update:collapsed', true)
}

/** 编辑对话 */
const handleEditConversation = id => {
  conversationFormRef.value.openForm(id)
}

/** 角色仓库 */
const handleRoleRepository = () => {
  roleDrawerRef.value.openDrawer()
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
      await chatStore.fetchConversationList()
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
  // 2. 拉取对话列表（含刚创建的角色对话）
  await chatStore.fetchConversationList()
  // 3. 选中新对话（store 内部加载消息列表并滚动，确保角色的系统消息立即展示）
  await chatStore.selectConversation(newId)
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
  await chatStore.fetchConversationList()
}

/** 刷新对话列表（编辑对话配置成功后），并同步 store 中的当前对话信息 */
const refreshConversationList = async id => {
  await chatStore.fetchConversationList()
  const conversation = chatStore.conversationList.find(item => item.id === id)
  chatStore.setActiveConversation(conversation)
}

onMounted(() => {
  // 获取对话列表
  chatStore.fetchConversationList()
})
</script>

<style lang="scss" scoped>
.chat-aside {
  display: flex;
  flex-direction: column;
  width: 260px;
  flex-shrink: 0;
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
