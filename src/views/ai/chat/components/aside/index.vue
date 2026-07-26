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
          <el-tooltip content="搜索对话" placement="bottom">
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
      <!-- 第二行：开启新对话（圆角白色按钮） -->
      <div class="chat-aside-header-new">
        <el-button class="chat-aside-new-btn" @click="createConversation">
          <el-icon><Plus /></el-icon>
          <span>开启新对话</span>
        </el-button>
      </div>
    </div>

    <!-- 对话列表 -->
    <div class="chat-aside-list" v-loading="loading">
      <template v-for="conversationKey in Object.keys(conversationMap)" :key="conversationKey">
        <!-- 分组标题 -->
        <div v-if="conversationMap[conversationKey].length" class="chat-aside-group">
          <el-text class="chat-aside-group-text" size="small" tag="b">
            {{ conversationKey }}
          </el-text>
        </div>
        <!-- 分组下的对话项 -->
        <div
          v-for="conversation in conversationMap[conversationKey]"
          :key="conversation.id"
          class="chat-aside-item"
          :class="{ 'chat-aside-item--active': conversation.id == chatStore.activeConversationId }"
          @click="handleConversationClick(conversation.id)"
        >
          <div class="chat-aside-item-info">
            <img class="chat-aside-item-avatar" :src="conversation.avatar" />
            <span class="chat-aside-item-title">
              {{ conversation.title }}
            </span>
            <div class="chat-aside-item-trigger">
              <el-dropdown trigger="click" placement="bottom-end" popper-class="chat-aside-popper" @command="(cmd) => handleItemCommand(cmd, conversation)">
                <el-button class="chat-aside-more-btn" link @click.stop>
                  <el-icon><MoreFilled /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item :command="conversation.pinned ? 'unpin' : 'pin'">
                      <el-icon><Top v-if="!conversation.pinned"/><Bottom v-if="conversation.pinned"/></el-icon>
                      {{ conversation.pinned ? '取消' : '置顶' }}
                    </el-dropdown-item>
                    <el-dropdown-item command="edit">
                      <el-icon><Edit /></el-icon>
                      编辑
                    </el-dropdown-item>
                    <el-dropdown-item command="delete" style="color: var(--el-color-danger)">
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- 底部工具栏 -->
    <div class="chat-aside-toolbar" v-if="conversationList.length > 0">
      <div class="chat-aside-toolbar-item" @click="handleRoleRepository">
        <el-icon><User /></el-icon>
        <el-text class="chat-aside-toolbar-text" size="small">角色仓库</el-text>
      </div>
      <div class="chat-aside-toolbar-item" @click="handleClearConversation">
        <el-icon><Delete /></el-icon>
        <el-text class="chat-aside-toolbar-text" size="small">清空未置顶对话</el-text>
      </div>
    </div>

    <!-- 角色仓库抽屉 -->
    <role-drawer ref="roleDrawerRef" @onUseRole="handleRoleUse" />

    <!-- 对话 Form -->
    <conversation-form
      ref="conversationFormRef"
      @success="refreshConversationList"
    />

    <!-- 搜索弹层（Teleport 到 body，避免收起时随侧边栏隐藏） -->
    <Teleport to="body">
      <transition name="fade">
        <div
          v-if="searchVisible"
          class="chat-search-mask"
          @click.self="closeSearch"
        >
          <div class="chat-search-popup">
            <el-input
              v-model="searchKeyword"
              ref="searchInputRef"
              size="large"
              class="chat-search-input"
              placeholder="搜索"
              clearable
              @input="filterSearchList"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            <div class="chat-search-list">
              <template v-if="filteredSearchList.length">
                <div
                  v-for="conversation in filteredSearchList"
                  :key="conversation.id"
                  class="chat-search-item"
                  :class="{ 'chat-search-item--active': conversation.id == chatStore.activeConversationId }"
                  @click="handleSearchItemClick(conversation)"
                >
                  {{ conversation.title }}
                </div>
              </template>
              <el-empty v-else description="暂无匹配的对话" :image-size="64" />
            </div>
          </div>
        </div>
      </transition>
    </Teleport>
  </el-aside>
</template>

<script setup>
import { getMyChatConversationList, addMyChatConversation,
  updateMyChatConversation, deleteMyChatConversation,
  deleteMyUnpinnedChatConversation } from '@/api/ai/chat/conversation'
import roleAvatarDefaultImg from '@/assets/images/chat/gpt.png'
import RoleDrawer from '../Role/index.vue'
import ConversationForm from './ConversationForm.vue'
import { groupByUpdateTime } from '../../composables/useConversationGroup.js'
import useChatStore from '@/store/modules/chat'

const { proxy } = getCurrentInstance()
const chatStore = useChatStore()

// 是否收起对话列表（true 收起，false 展开）
const props = defineProps({
  collapsed: {
    type: Boolean,
    default: false
  }
})

// 定义事件
const emit = defineEmits(['update:collapsed'])

// 定义属性
const conversationList = ref([]) // 对话列表（全集，用于搜索匹配）
const conversationMap = ref({}) // 对话分组 (置顶、今天、昨天、7天内、30天内、年-月)
const loading = ref(false) // 加载中
const roleDrawerRef = ref() // 角色仓库引用
const conversationFormRef = ref() // 更新对话 Form 引用

// 搜索弹层状态
const searchVisible = ref(false) // 搜索弹层是否显示
const searchKeyword = ref('') // 搜索关键字
const searchInputRef = ref() // 搜索输入框引用
const filteredSearchList = ref([]) // 搜索过滤后的对话列表

/** 打开搜索弹层（聚焦输入框） */
const openSearch = () => {
  searchVisible.value = true
  // 立即基于内存中最新的对话列表同步搜索结果，避免残留已删除的对话
  filteredSearchList.value = [...conversationList.value]
  nextTick(() => {
    searchInputRef.value?.focus?.()
  })
}

/** 收起对话列表 */
const handleCollapse = () => {
  emit('update:collapsed', true)
}

/** 关闭搜索弹层 */
const closeSearch = () => {
  searchVisible.value = false
  // 清空搜索关键字
  searchKeyword.value = ''
  // 重置过滤列表，避免下次打开时残留上次的搜索结果
  filteredSearchList.value = [...conversationList.value]
}

/** 根据关键字过滤搜索列表（不区分大小写、按标题包含匹配） */
const filterSearchList = () => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) {
    filteredSearchList.value = [...conversationList.value]
  } else {
    filteredSearchList.value = conversationList.value.filter((item) => {
      return (item.title || '').toLowerCase().includes(keyword)
    })
  }
}

/** 点击搜索结果中的对话 */
const handleSearchItemClick = async (conversation) => {
  // 关闭弹层
  closeSearch()
  // 选中对话（内部已处理 store 更新与消息加载）
  await handleConversationClick(conversation.id)
  // 选中后展开侧边栏，方便用户查看列表位置
  if (props.collapsed) {
    emit('update:collapsed', false)
  }
}

/** 编辑对话 */
const handleEditConversation = (id) => {
  conversationFormRef.value.openForm(id)
}

/** 角色仓库 */
const handleRoleRepository = () => {
  roleDrawerRef.value.openDrawer()
}

/** 点击对话 */
const handleConversationClick = async (id) => {
  // 查找选中的对话
  const conversation = conversationList.value.find((item) => item.id === id)
  // 更新选中的对话
  chatStore.setActiveConversation(conversation)

  // 如果目标对话没有缓存的消息列表，则从 API 加载
  if (!chatStore.conversationStates[id]) {
    await chatStore.getMessageList()
  }

  // 等待 DOM 渲染完成后滚动到底部（有缓存时不走 API 请求，需主动等待渲染）
  await nextTick()
  // 滚动到底部
  chatStore.scrollToBottom(true)
}

/** 获取对话列表 */
const getChatConversationList = async () => {
  try {
    // 加载中
    loading.value = true
    // 1.1 获取对话数据
    const { data: conversationListData } = await getMyChatConversationList()
    conversationList.value = conversationListData.map(item => {
      return {
        ...item,
        avatar: item.avatar ? import.meta.env.VITE_APP_BASE_API + item.avatar : roleAvatarDefaultImg
      }
    })
    // 1.2 排序（以更新时间 updateTime 为准，倒序）
    conversationList.value.sort((a, b) => {
      return new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime()
    })
    // 1.3 没有任何对话情况
    if (conversationList.value.length === 0) {
      chatStore.clearActiveConversation()
      conversationMap.value = {}
      return
    }
    // 2. 对话根据更新时间分组(置顶、今天、昨天、7天内、30天内、年-月)
    conversationMap.value = groupByUpdateTime(conversationList.value)
    // 3. 同步搜索过滤列表（搜索弹层打开时列表会跟随变化）
    filteredSearchList.value = [...conversationList.value]
  } finally {
    // 加载完成
    loading.value = false
  }
}

/** 新建对话 */
const createConversation = async () => {
  // 1. 新建对话
  await addMyChatConversation({})
  // 2. 刷新会话列表
  await getChatConversationList()
}

/** 删除聊天对话 */
const deleteChatConversation = (conversation) => {
  // 删除的二次确认
  proxy.$modal.confirm(`是否确认删除对话 - ${conversation.title}?`).then(() => {
    return deleteMyChatConversation(conversation.id)
  }).then(async () => {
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
  }).catch(() => {})
}

/** 使用角色 */
const handleRoleUse = async (role) => {
  // 1. 创建角色对话
  await addMyChatConversation({ roleId: role.id })
  // 2. 刷新列表
  await getChatConversationList()
}

/** 清空对话 */
const handleClearConversation = () => {
  proxy.$modal.confirm('确认后对话会全部清空，置顶的对话除外。').then(() => {
    return deleteMyUnpinnedChatConversation()
  }).then(() => {
    proxy.$modal.msgSuccess('操作成功!')
    // 清除所有对话的缓存状态，中止进行中的流
    chatStore.clearAllConversationStates()
    // 清空当前选中的对话
    chatStore.clearActiveConversation()
    // 获取对话列表
    getChatConversationList()
  }).catch(() => {})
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
const handleTop = async (conversation) => {
  // 更新对话置顶
  const pinned = !conversation.pinned
  await updateMyChatConversation({ id: conversation.id, pinned: pinned })
  proxy.$modal.msgSuccess('操作成功!')
  // 刷新对话
  await getChatConversationList()
}

/** 刷新对话列表 */
const refreshConversationList = async (id) => {
  // 更新对话列表
  await getChatConversationList()
  // 查找需要刷新的对话
  const conversation = conversationList.value.find(item => item.id === id)
  // 更新 store 中的对话信息
  chatStore.setActiveConversation(conversation)
}

// 暴露 openSearch 与 createConversation 方法给父组件使用
defineExpose({ openSearch, createConversation })

// 监听 ESC 关闭搜索弹层
const onKeydown = (e) => {
  if (e.key === 'Escape' && searchVisible.value) {
    closeSearch()
  }
}

onMounted(async () => {
  // 获取对话列表
  await getChatConversationList()
  // 全局监听 ESC 关闭搜索弹层
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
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
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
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
    scrollbar-width: thin;
    scrollbar-color: var(--el-border-color) transparent;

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

    .chat-aside-item {
      margin-top: 4px;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 36px;
      padding: 0 8px;
      border-radius: var(--el-border-radius-base);
      cursor: pointer;
      transition: background-color 0.2s ease;

      &:hover {
        background-color: var(--chat-aside-item-hover-bg);

        .chat-aside-item-info {
          .chat-aside-item-trigger {
            opacity: 1;
            pointer-events: auto;
          }
        }
      }

      &.chat-aside-item--active {
        background-color: var(--chat-aside-item-active-bg);
        border: 1px solid var(--chat-aside-item-active-border);

        .chat-aside-item-info {
          .chat-aside-item-title {
            color: var(--chat-aside-item-active-title-color);
          }
        }
      }

      .chat-aside-item-info {
        display: flex;
        align-items: center;
        min-width: 0;
        flex: 1;

        .chat-aside-item-avatar {
          width: 24px;
          height: 24px;
          border-radius: var(--el-border-radius-base);
          flex-shrink: 0;
        }

        .chat-aside-item-title {
          flex: 1;
          min-width: 0;
          padding: 0 8px;
          font-size: 14px;
          font-weight: 400;
          color: var(--el-text-color-regular);
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .chat-aside-item-trigger {
          display: flex;
          align-items: center;
          flex-shrink: 0;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.15s ease;

          .chat-aside-more-btn {
            padding: 2px;
            z-index: 1;
          }
        }
      }
    }
  }

  // ========== 底部工具栏 ==========
  .chat-aside-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 36px;
    padding: 0 20px;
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
    }
  }
}

// ========== 搜索弹层（Teleport 到 body，不受 scoped 限制时使用 :global，但这里 Teleport 仍处于组件内） ==========
.chat-search-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background-color: rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;

  .chat-search-popup {
    width: 520px;
    max-width: calc(100vw - 32px);
    max-height: 70vh;
    display: flex;
    flex-direction: column;
    background-color: var(--el-bg-color);
    border-radius: 16px;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
    overflow: hidden;
    padding: 16px 16px 8px;

    .chat-search-input {
      flex-shrink: 0;
      --el-input-border-radius: 999px;
    }

    .chat-search-list {
      flex: 1;
      margin: 10px -8px 0;
      padding: 0 8px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--el-border-color) transparent;

      .chat-search-item {
        height: 40px;
        line-height: 40px;
        padding: 0 12px;
        border-radius: var(--el-border-radius-base);
        font-size: 14px;
        color: var(--el-text-color-regular);
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        &:hover {
          background-color: var(--el-fill-color-light);
          color: var(--el-text-color-primary);
        }

        &.chat-search-item--active {
          background-color: var(--el-color-primary-light-9);
          color: var(--el-color-primary);
        }
      }
    }
  }
}
</style>