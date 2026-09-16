import request from '@/utils/request'

// 生成图片
export function generateImage(data) {
  return request({
    url: '/ai/image/generate',
    method: 'post',
    data: data,
  })
}

// 获取【我的】绘图分页
export function getMyImageList(query) {
  return request({
    url: '/ai/image/my/list',
    method: 'get',
    params: query,
  })
}

// 获取【我的】绘图记录
export function getMyImage(id) {
  return request({
    url: '/ai/image/my/' + id,
    method: 'get',
  })
}

// 获取【我的】绘图记录列表
export function getMyImageListByIds(ids) {
  return request({
    url: '/ai/image/my/list/' + ids.join(','),
    method: 'get',
  })
}

// 删除【我的】绘图记录
export function deleteMyImage(id) {
  return request({
    url: '/ai/image/my/' + id,
    method: 'delete',
  })
}
