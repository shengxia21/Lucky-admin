import request from '@/utils/request'

// 获得【我的】聊天对话列表
export function getMyChatConversationList() {
  return request({
    url: '/ai/chat/conversation/my/list',
    method: 'get',
  })
}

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
    data: data,
  })
}

// 更新【我的】聊天对话
export function updateMyChatConversation(data) {
  return request({
    url: '/ai/chat/conversation/my',
    method: 'put',
    data: data,
  })
}

// 删除【我的】聊天对话
export function deleteMyChatConversation(ids) {
  return request({
    url: '/ai/chat/conversation/my/' + ids.join(','),
    method: 'delete',
  })
}

// 置顶/取消置顶【我的】聊天对话
export function updateMyChatConversationPinned(data) {
  return request({
    url: '/ai/chat/conversation/my/pinned',
    method: 'put',
    data: data,
  })
}
