import request from '@/utils/request'

// 查询AI API 秘钥列表
export function listKey(query) {
  return request({
    url: '/ai/apiKey/list',
    method: 'get',
    params: query,
  })
}

// 查询AI API 秘钥详细
export function getKey(id) {
  return request({
    url: '/ai/apiKey/' + id,
    method: 'get',
  })
}

// 新增AI API 秘钥
export function addKey(data) {
  return request({
    url: '/ai/apiKey',
    method: 'post',
    data: data,
  })
}

// 修改AI API 秘钥
export function updateKey(data) {
  return request({
    url: '/ai/apiKey',
    method: 'put',
    data: data,
  })
}

// 删除API 秘钥
export function delKey(id) {
  return request({
    url: '/ai/apiKey/' + id,
    method: 'delete',
  })
}

// 获得 API 密钥下拉列表
export function optionSelect() {
  return request({
    url: '/ai/apiKey/optionSelect',
    method: 'get',
  })
}
