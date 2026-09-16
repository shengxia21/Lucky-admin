import request from '@/utils/request'

// 查询AI 聊天对话列表
export function listConversation(query) {
  return request({
    url: '/ai/chat/conversation/list',
    method: 'get',
    params: query,
  })
}

// 查询AI 聊天消息列表
export function listMessage(query) {
  return request({
    url: '/ai/chat/message/list',
    method: 'get',
    params: query,
  })
}
