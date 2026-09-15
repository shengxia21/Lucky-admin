import request from '@/utils/request'

// 获得【我的】指定对话的消息列表
export function getMyChatMessageListByConversationId(conversationId) {
  return request({
    url: '/ai/chat/message/my/list/' + conversationId,
    method: 'get',
  })
}

// 删除【我的】消息
export function deleteMyChatMessageByIds(ids) {
  return request({
    url: '/ai/chat/message/my/' + ids.join(','),
    method: 'delete',
  })
}
