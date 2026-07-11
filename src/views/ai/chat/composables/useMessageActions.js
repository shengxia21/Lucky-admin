import { deleteMyChatMessage } from '@/api/ai/chat/message'
import useChatStore from '@/store/modules/chat'

/**
 * 消息操作 composable — 封装删除与复制回调，消除 UserMessage/AssistantMessage 的重复逻辑
 */
export function useMessageActions() {
  const { proxy } = getCurrentInstance()
  const chatStore = useChatStore()

  /** 删除消息 */
  async function onDelete(id) {
    if (chatStore.conversationInProgress) {
      proxy.$modal.alert('回答中，不能删除!')
      return
    }
    await deleteMyChatMessage(id)
    proxy.$modal.msgSuccess('删除成功！')
    chatStore.deleteMessage(id)
  }

  /** 复制成功提示 */
  function copyTextSuccess() {
    proxy.$modal.msgSuccess('复制成功！')
  }

  return { onDelete, copyTextSuccess }
}
