import request from '@/utils/request'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { getToken } from '@/utils/auth'

// 获得【我的】指定对话的消息列表
export function getMyChatMessageListByConversationId(conversationId) {
  return request({
    url: '/ai/chat/message/my/list/' + conversationId,
    method: 'get',
  })
}

// 删除【我的】指定消息
export function deleteMyChatMessage(id) {
  return request({
    url: '/ai/chat/message/my/' + id,
    method: 'delete',
  })
}

// 删除【我的】指定对话的消息
export function deleteMyChatMessageByConversationId(conversationId) {
  return request({
    url: '/ai/chat/message/my/conversation/' + conversationId,
    method: 'delete',
  })
}

// 发送 Stream 消息
export function sendChatMessageStream(
  conversationId,
  content,
  enableThinking,
  enableWebSearch,
  attachmentUrls,
  ctrl,
  onMessage,
  onError,
  onClose
) {
  return fetchEventSource(import.meta.env.VITE_APP_BASE_API + '/ai/chat/stream', {
    method: 'post',
    headers: {
      'Authorization': 'Bearer ' + getToken(),
      'Content-Type': 'application/json'
    },
    openWhenHidden: true, //保持页面在后台（不可见时）的连接活跃
    body: JSON.stringify({
      conversationId,
      content,
      useThinking: enableThinking,
      useSearch: enableWebSearch,
      attachmentUrls: attachmentUrls || []
    }),
    signal: ctrl.signal,
    onmessage: onMessage,
    onerror: onError,
    onclose: onClose
  })
}
