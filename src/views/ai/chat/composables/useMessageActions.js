import { getCurrentInstance } from 'vue'
import useChatStore from '@/store/modules/chat'
import { buildMessageGroupMap } from '@/views/ai/chat/utils/messageFactory'

/**
 * 消息操作 composable — 封装勾选删除与复制回调，消除 UserMessage/AssistantMessage 的重复逻辑
 */
export function useMessageActions(item) {
  const { proxy } = getCurrentInstance()
  const chatStore = useChatStore()

  /**
   * 点击删除：进入消息勾选模式并预选该消息所在组
   * 一组仅一个勾选项（用户/助手回复联动），删除时仅提交用户消息编号，后端依据 reply_id 级联删除
   */
  function onDelete() {
    if (chatStore.conversationInProgress) {
      proxy.$modal.alert('回答中，不能删除!')
      return
    }
    // 所属组编号（用户消息编号）：优先 replyId，旧数据缺失时回退为前面最近的用户消息
    const groupMap = buildMessageGroupMap(chatStore.activeMessageList)
    const groupUserId = groupMap.get(item.id) ?? item.id
    chatStore.enterMessageSelectMode(groupUserId)
  }

  /** 复制成功提示 */
  function copyTextSuccess() {
    proxy.$modal.msgSuccess('复制成功！')
  }

  return { onDelete, copyTextSuccess }
}
