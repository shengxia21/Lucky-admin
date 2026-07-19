import { fetchEventSource } from '@microsoft/fetch-event-source'
import { getToken } from '@/utils/auth'

// 发送流式消息
export function sendChatStream(
  conversationId,
  content,
  enableThinking,
  enableWebSearch,
  modelId,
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
      modelId: modelId,
      attachmentUrls: attachmentUrls || []
    }),
    signal: ctrl.signal,
    onmessage: onMessage,
    onerror: onError,
    onclose: onClose
  })
}
