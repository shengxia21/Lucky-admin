import request from '@/utils/request'

// 查询AI 聊天角色列表
export function listRole(query) {
  return request({
    url: '/ai/chatRole/list',
    method: 'get',
    params: query
  })
}

// 查询AI 聊天角色详细
export function getRole(id) {
  return request({
    url: '/ai/chatRole/' + id,
    method: 'get',
  })
}

// 新增AI 聊天角色
export function addRole(data) {
  return request({
    url: '/ai/chatRole',
    method: 'post',
    data: data
  })
}

// 修改AI 聊天角色
export function updateRole(data) {
  return request({
    url: '/ai/chatRole',
    method: 'put',
    data: data
  })
}

// 删除AI 聊天角色
export function delRole(id) {
  return request({
    url: '/ai/chatRole/' + id,
    method: 'delete',
  })
}

// 查询【我的】AI 聊天角色列表
export function listMyRole(query) {
  return request({
    url: '/ai/chatRole/my/list',
    method: 'get',
    params: query
  })
}

// 查询【我的】AI 聊天角色详细
export function getMyRole(id) {
  return request({
    url: '/ai/chatRole/my/' + id,
    method: 'get',
  })
}

// 新增【我的】AI 聊天角色
export function addMyRole(data) {
  return request({
    url: '/ai/chatRole/my',
    method: 'post',
    data: data
  })
}

// 修改【我的】AI 聊天角色
export function updateMyRole(data) {
  return request({
    url: '/ai/chatRole/my',
    method: 'put',
    data: data
  })
}

// 删除【我的】AI 聊天角色
export function delMyRole(id) {
  return request({
    url: '/ai/chatRole/my/' + id,
    method: 'delete',
  })
}

// 获取聊天角色分类列表
export function getCategoryList() {
  return request({
    url: '/ai/chatRole/categoryList',
    method: 'get'
  })
}
