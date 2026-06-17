import request from '@/utils/request'

// 获得【我的】聊天对话
export function getMyChatConversation(id) {
  return request({
    url: '/ai/chat/conversation/my/' + id,
    method: 'get',
  })
}

// 新增【我的】聊天对话
export function addMyChatConversation(data) {
  return request({
    url: '/ai/chat/conversation/my',
    method: 'post',
    data: data
  })
}

// 更新【我的】聊天对话
export function updateMyChatConversation(data) {
  return request({
    url: '/ai/chat/conversation/my',
    method: 'put',
    data: data
  })
}

// 删除【我的】聊天对话
export function deleteMyChatConversation(id) {
  return request({
    url: '/ai/chat/conversation/my/' + id,
    method: 'delete',
  })
}

// 删除【我的】未置顶聊天对话
export function deleteMyUnpinnedChatConversation() {
  return request({
    url: '/ai/chat/conversation/my/unpinned',
    method: 'delete'
  })
}

// 获得【我的】聊天对话列表
export function getMyChatConversationList() {
  return request({
    url: '/ai/chat/conversation/my/list',
    method: 'get'
  })
}
