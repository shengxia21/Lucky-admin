<template>
  <el-aside class="ai-chat-aside" :class="{ 'is-collapsed': collapsed }">
    <!-- 头部：新建对话 + 收起 -->
    <div class="ai-chat-aside-header">
      <el-button class="ai-chat-aside-new-btn" type="primary" @click="createConversation">
        <el-icon><Plus /></el-icon>
        <span>新建对话</span>
      </el-button>
      <el-tooltip content="收起对话列表" placement="bottom">
        <el-button class="ai-chat-aside-collapse-btn" @click="handleCollapse">
          <el-icon><Fold /></el-icon>
        </el-button>
      </el-tooltip>
    </div>

    <!-- 搜索 -->
    <el-input
      v-model="searchName"
      size="large"
      class="ai-chat-aside-search"
      placeholder="搜索历史记录"
      @keyup="searchConversation"
    >
      <template #prefix>
        <el-icon><Search /></el-icon>
      </template>
    </el-input>

    <!-- 对话列表 -->
    <div class="ai-chat-aside-list" v-loading="loading">
      <div v-for="conversationKey in Object.keys(conversationMap)" :key="conversationKey">
        <div class="ai-chat-aside-group" v-if="conversationMap[conversationKey].length">
          <el-text class="ai-chat-aside-group-text" size="small" tag="b">
            {{ conversationKey }}
          </el-text>
        </div>
        <div
          v-for="conversation in conversationMap[conversationKey]"
          :key="conversation.id"
          class="ai-chat-aside-item-wrap"
          @click="handleConversationClick(conversation.id)"
          @mouseover="hoverConversationId = conversation.id"
          @mouseout="hoverConversationId = ''"
        >
          <div
            class="ai-chat-aside-item"
            :class="{ 'ai-chat-aside-item--active': conversation.id == chatStore.activeConversationId }"
          >
            <div class="ai-chat-aside-item-info">
              <img class="ai-chat-aside-item-avatar" :src="conversation.roleAvatar" />
              <span class="ai-chat-aside-item-title">
                {{ conversation.title }}
              </span>
              <div
                class="ai-chat-aside-item-trigger"
                :class="{ 'is-hidden': hoverConversationId !== conversation.id }"
              >
                <el-dropdown trigger="click" placement="bottom-end" popper-class="ai-chat-aside-popper" @command="(cmd) => handleItemCommand(cmd, conversation)">
                  <el-button class="ai-chat-aside-more-btn" link @click.stop>
                    <el-icon><MoreFilled /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item :command="conversation.pinned ? 'unpin' : 'pin'">
                        <el-icon><Top v-if="!conversation.pinned"/><Bottom v-if="conversation.pinned"/></el-icon>
                        {{ conversation.pinned ? '取消置顶' : '置顶' }}
                      </el-dropdown-item>
                      <el-dropdown-item command="edit">
                        <el-icon><Edit /></el-icon>
                        编辑
                      </el-dropdown-item>
                      <el-dropdown-item command="delete">
                        <el-icon><Delete /></el-icon>
                        删除对话
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部工具栏 -->
    <div class="ai-chat-aside-toolbar" v-if="conversationList.length > 0">
      <div class="ai-chat-aside-toolbar-item" @click="handleRoleRepository">
        <el-icon><User /></el-icon>
        <el-text class="ai-chat-aside-toolbar-text" size="small">角色仓库</el-text>
      </div>
      <div class="ai-chat-aside-toolbar-item" @click="handleClearConversation">
        <el-icon><Delete /></el-icon>
        <el-text class="ai-chat-aside-toolbar-text" size="small">清空未置顶对话</el-text>
      </div>
    </div>

    <!-- 角色仓库抽屉 -->
    <role-drawer ref="roleDrawerRef" @onUseRole="handleRoleUse" />

    <!-- 更新对话 Form -->
    <conversation-update-form
      ref="conversationUpdateFormRef"
      @success="refreshConversationList"
    />
  </el-aside>
</template>

<script setup>
import { getMyChatConversationList, addMyChatConversation,
  updateMyChatConversation, deleteMyChatConversation,
  deleteMyUnpinnedChatConversation } from '@/api/ai/chat/conversation'
import roleAvatarDefaultImg from '@/assets/images/gpt.svg'
import RoleDrawer from '../Role/index.vue'
import ConversationUpdateForm from './ConversationUpdateForm.vue'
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
const searchName = ref('') // 对话搜索
const hoverConversationId = ref(null) // 悬浮上去的对话
const conversationList = ref([]) // 对话列表
const conversationMap = ref({}) // 对话分组 (置顶、今天、三天前、一星期前、一个月前)
const loading = ref(false) // 加载中
const roleDrawerRef = ref() // 角色仓库引用
const conversationUpdateFormRef = ref() // 更新对话 Form 引用

/** 收起对话列表 */
const handleCollapse = () => {
  emit('update:collapsed', true)
}

/** 编辑对话 */
const handleEditConversation = (id) => {
  conversationUpdateFormRef.value.openForm(id)
}

/** 角色仓库 */
const handleRoleRepository = () => {
  roleDrawerRef.value.openDrawer()
}

/** 搜索对话 */
const searchConversation = () => {
  // 恢复数据
  if (!searchName.value.trim().length) {
    conversationMap.value = getConversationGroupByCreateTime(conversationList.value)
  } else {
    // 过滤
    const filterValues = conversationList.value.filter((item) => {
      return item.title.includes(searchName.value.trim())
    })
    conversationMap.value = getConversationGroupByCreateTime(filterValues)
  }
}

/** 点击对话 */
const handleConversationClick = async (id) => {
  // 过滤出选中的对话
  const filterConversation = conversationList.value.filter((item) => item.id === id)

  // 更新选中的对话
  chatStore.setActiveConversation(filterConversation[0])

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
        roleAvatar: item.roleAvatar ? import.meta.env.VITE_APP_BASE_API + item.roleAvatar : roleAvatarDefaultImg
      }
    })
    // 1.2 排序
    conversationList.value.sort((a, b) => {
      return new Date(b.createTime).getTime() - new Date(a.createTime).getTime()
    })
    // 1.3 没有任何对话情况
    if (conversationList.value.length === 0) {
      chatStore.clearActiveConversation()
      conversationMap.value = {}
      return
    }
    // 2. 对话根据时间分组(置顶、今天、一天前、三天前、七天前、30 天前)
    conversationMap.value = getConversationGroupByCreateTime(conversationList.value)
  } finally {
    // 加载完成
    loading.value = false
  }
}

/** 按照 creteTime 创建时间，进行分组 */
const getConversationGroupByCreateTime = (list) => {
  // 排序、指定、时间分组(今天、一天前、三天前、七天前、30天前)
  const groupMap = {
    '置顶': [],
    '今天': [],
    '一天前': [],
    '三天前': [],
    '七天前': [],
    '三十天前': []
  }
  // 当前时间的时间戳
  const now = Date.now()
  // 定义时间间隔常量（单位：毫秒）
  const oneDay = 24 * 60 * 60 * 1000
  const threeDays = 3 * oneDay
  const sevenDays = 7 * oneDay
  const thirtyDays = 30 * oneDay
  
  for (const conversation of list) {
    // 置顶
    if (conversation.pinned) {
      groupMap['置顶'].push(conversation)
      continue
    }
    // 计算时间差（单位：毫秒）
    const diff = now - new Date(conversation.createTime).getTime()
    // 根据时间间隔判断
    if (diff < oneDay) {
      groupMap['今天'].push(conversation)
    } else if (diff < threeDays) {
      groupMap['一天前'].push(conversation)
    } else if (diff < sevenDays) {
      groupMap['三天前'].push(conversation)
    } else if (diff < thirtyDays) {
      groupMap['七天前'].push(conversation)
    } else {
      groupMap['三十天前'].push(conversation)
    }
  }
  return groupMap
}

/** 新建对话 */
const createConversation = async () => {
  // 1. 新建对话
  const { data: conversationId } = await addMyChatConversation({})
  // 2. 刷新会话列表
  await getChatConversationList()
  // 3. 选中对话（内部已处理 store 更新和消息获取）
  await handleConversationClick(conversationId)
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
  const { data: conversationId } = await addMyChatConversation({ roleId: role.id })
  // 2. 刷新列表
  await getChatConversationList()
  // 3. 选中对话并获取消息
  await handleConversationClick(conversationId)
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

/** 初始化 */
onMounted(async () => {
  // 获取对话列表
  await getChatConversationList()
  // 存在会话则默认选中第一个
  if (conversationList.value.length) {
    // 选中对话并获取消息
    await handleConversationClick(conversationList.value[0].id)
  }
})
</script>

<style lang="scss" scoped>
.ai-chat-aside {
  display: flex;
  flex-direction: column;
  width: 260px;
  height: 100%;
  padding: 10px 10px 0;
  overflow: hidden;
  background-color: var(--ai-aside-bg);
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
              padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &.is-collapsed {
    width: 0;
    padding: 10px 0 0;
  }

  // ========== 头部 ==========
  .ai-chat-aside-header {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 240px;
    overflow: hidden;

    .ai-chat-aside-new-btn {
      flex: 1;
      padding: 18px 0;

      .el-icon {
        margin-right: 4px;
      }
    }

    .ai-chat-aside-collapse-btn {
      flex-shrink: 0;
      padding: 18px 12px;
    }
  }

  // ========== 搜索 ==========
  .ai-chat-aside-search {
    margin-top: 12px;
    min-width: 240px;
    overflow: hidden;
  }

  // ========== 对话列表 ==========
  .ai-chat-aside-list {
    flex: 1;
    min-width: 240px;
    overflow-y: auto;
    overflow-x: hidden;

    &::-webkit-scrollbar {
      display: none;
    }

    .ai-chat-aside-group {
      padding-top: 10px;
      margin-top: 4px;

      .ai-chat-aside-group-text {
        margin: 0 4px;
      }
    }

    .ai-chat-aside-item-wrap {
      margin-top: 4px;

      .ai-chat-aside-item {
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
          background-color: var(--ai-aside-item-hover-bg);
        }

        &.ai-chat-aside-item--active {
          background-color: var(--ai-aside-item-active-bg);
          border: 1px solid var(--ai-aside-item-active-border);

          .ai-chat-aside-item-info {
            .ai-chat-aside-item-title {
              color: var(--ai-aside-item-active-title-color);
            }
          }
        }

        .ai-chat-aside-item-info {
          display: flex;
          align-items: center;
          min-width: 0;
          flex: 1;

          .ai-chat-aside-item-avatar {
            width: 24px;
            height: 24px;
            border-radius: var(--el-border-radius-base);
            flex-shrink: 0;
          }

          .ai-chat-aside-item-title {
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

          .ai-chat-aside-item-trigger {
            display: flex;
            align-items: center;
            flex-shrink: 0;
            transition: opacity 0.15s ease;

            &.is-hidden {
              opacity: 0;
              pointer-events: none;
            }

            .ai-chat-aside-more-btn {
              padding: 2px;
              z-index: 1;
            }
          }
        }
      }
    }
  }

  // ========== 底部工具栏 ==========
  .ai-chat-aside-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 36px;
    padding: 0 20px;
    margin: 0 -10px;
    background-color: var(--ai-aside-toolbar-bg);
    box-shadow: var(--ai-aside-toolbar-shadow);
    color: var(--el-text-color-regular);
    min-width: 240px;
    overflow: hidden;
    flex-shrink: 0;

    .ai-chat-aside-toolbar-item {
      display: flex;
      align-items: center;
      cursor: pointer;
      white-space: nowrap;
      transition: opacity 0.2s ease;

      &:hover {
        opacity: 0.8;
      }

      .ai-chat-aside-toolbar-text {
        margin-left: 4px;
      }
    }
  }
}
</style>
