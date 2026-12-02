import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  EvalCaseForm,
  EvalCaseQuery,
  EvalCaseVO,
  EvalDatasetForm,
  EvalDatasetQuery,
  EvalDatasetVO,
  EvalResultVO,
  EvalRunQuery,
  EvalRunVO
} from './types';

// 查询数据集列表
export function listDataset(query: EvalDatasetQuery): AxiosPromise<PageResult<EvalDatasetVO>> {
  return request({
    url: '/ai/eval/dataset/list',
    method: 'get',
    params: query
  });
}

// 查询数据集下拉
export function optionDataset(): AxiosPromise<EvalDatasetVO[]> {
  return request({
    url: '/ai/eval/dataset/option',
    method: 'get'
  });
}

// 数据集详情
export function getDataset(datasetId: number | string): AxiosPromise<EvalDatasetVO> {
  return request({
    url: '/ai/eval/dataset/' + datasetId,
    method: 'get'
  });
}

// 新增数据集
export function addDataset(data: EvalDatasetForm) {
  return request({
    url: '/ai/eval/dataset',
    method: 'post',
    data
  });
}

// 修改数据集
export function updateDataset(data: EvalDatasetForm) {
  return request({
    url: '/ai/eval/dataset',
    method: 'put',
    data
  });
}

// 删除数据集
export function delDataset(datasetId: number | string | (number | string)[]) {
  return request({
    url: '/ai/eval/dataset/' + datasetId,
    method: 'delete'
  });
}

// 查询用例列表
export function listCase(query: EvalCaseQuery): AxiosPromise<PageResult<EvalCaseVO>> {
  return request({
    url: '/ai/eval/case/list',
    method: 'get',
    params: query
  });
}

// 新增用例
export function addCase(data: EvalCaseForm) {
  return request({
    url: '/ai/eval/case',
    method: 'post',
    data
  });
}

// 修改用例
export function updateCase(data: EvalCaseForm) {
  return request({
    url: '/ai/eval/case',
    method: 'put',
    data
  });
}

// 删除用例
export function delCase(caseId: number | string | (number | string)[]) {
  return request({
    url: '/ai/eval/case/' + caseId,
    method: 'delete'
  });
}

// 查询运行批次
export function listRun(query: EvalRunQuery): AxiosPromise<PageResult<EvalRunVO>> {
  return request({
    url: '/ai/eval/run/list',
    method: 'get',
    params: query
  });
}

// 触发评测
export function triggerRun(datasetId: number | string): AxiosPromise<number | string> {
  return request({
    url: `/ai/eval/run/trigger/${datasetId}`,
    method: 'post'
  });
}

// 取消评测批次
export function cancelRun(runId: number | string): AxiosPromise<void> {
  return request({
    url: `/ai/eval/run/cancel/${runId}`,
    method: 'post'
  });
}

// 查询批次明细
export function listResult(runId: number | string, query: PageQuery): AxiosPromise<PageResult<EvalResultVO>> {
  return request({
    url: '/ai/eval/run/result/list',
    method: 'get',
    params: { ...query, runId }
  });
}
