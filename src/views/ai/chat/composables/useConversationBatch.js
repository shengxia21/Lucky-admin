import { computed, getCurrentInstance, ref } from 'vue'
import {
  deleteMyChatConversation,
  updateMyChatConversationPinned,
} from '@/api/ai/chat/conversation'
import { YesNo } from '@/enums/system'
import useChatStore from '@/store/modules/chat'

/**
 * 对话批量管理 composable
 *
 * 职责：封装侧边栏批量管理模式的全部逻辑 —— 模式进出、勾选切换、批量置顶/删除。
 * 勾选编号统一转为字符串，兼容前后端类型差异。
 */
export function useConversationBatch() {
  const { proxy } = getCurrentInstance()
  const chatStore = useChatStore()

  // 是否处于批量管理模式
  const batchMode = ref(false)
  // 已选择的对话编号
  const selectedIds = ref([])

  /** 已选择的对话列表 */
  const selectedConversations = computed(() => {
    return chatStore.conversationList.filter(item => selectedIds.value.includes(String(item.id)))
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
    await chatStore.fetchConversationList()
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
        await chatStore.fetchConversationList()
      })
      .catch(() => {})
  }

  return {
    batchMode,
    selectedIds,
    batchPinText,
    enterBatchMode,
    exitBatchMode,
    toggleSelectConversation,
    handleBatchPin,
    handleBatchDelete,
  }
}
