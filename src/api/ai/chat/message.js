import request from '@/utils/request'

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
