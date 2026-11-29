import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { ModelForm, ModelQuery, ModelTestResult, ModelVO } from './types';

// 查询模型列表
export function listModel(query: ModelQuery): AxiosPromise<PageResult<ModelVO>> {
  return request({
    url: '/ai/model/list',
    method: 'get',
    params: query
  });
}

// 查询启用模型下拉
export function optionModel(modelType?: string): AxiosPromise<ModelVO[]> {
  return request({
    url: '/ai/model/option',
    method: 'get',
    params: { modelType }
  });
}

// 查询当前用户可使用的模型，按资源授权收窄，用于对话等消费场景
export function usableModels(modelType?: string): AxiosPromise<ModelVO[]> {
  return request({
    url: '/ai/model/usable',
    method: 'get',
    params: { modelType }
  });
}

// 查询模型详情
export function getModel(modelId: number | string): AxiosPromise<ModelVO> {
  return request({
    url: '/ai/model/' + modelId,
    method: 'get'
  });
}

// 新增模型
export function addModel(data: ModelForm) {
  return request({
    url: '/ai/model',
    method: 'post',
    data
  });
}

// 修改模型
export function updateModel(data: ModelForm) {
  return request({
    url: '/ai/model',
    method: 'put',
    data
  });
}

// 删除模型
export function delModel(modelId: number | string | (number | string)[]) {
  return request({
    url: '/ai/model/' + modelId,
    method: 'delete'
  });
}

// 连通性测试
export function testModel(modelId: number | string, message: string): AxiosPromise<ModelTestResult> {
  return request({
    url: '/ai/chat/test',
    method: 'post',
    params: { modelId, message }
  });
}
