import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  GrantExcludedSubjects,
  GrantQuery,
  GrantResourceItem,
  GrantResourceQuery,
  GrantSaveForm,
  GrantVO
} from './types';

// 分页查询授权
export function listGrant(query: GrantQuery): AxiosPromise<PageResult<GrantVO>> {
  return request({
    url: '/ai/grant/list',
    method: 'get',
    params: query
  });
}

// 查询某个资源已配置的授权
export function listGrantByResource(resourceType: string, resourceId: number | string): AxiosPromise<GrantVO[]> {
  return request({
    url: '/ai/grant/resource',
    method: 'get',
    params: { resourceType, resourceId }
  });
}

/**
 * 分页查询某类型的资源及其授权情况
 * <p>
 * 一行一个资源，直接带上已授权的角色与用户，不需要先选中资源才知道分配给了谁。
 */
export function pageGrantResources(query: GrantResourceQuery): AxiosPromise<PageResult<GrantResourceItem>> {
  return request({
    url: '/ai/grant/resources',
    method: 'get',
    params: query
  });
}

/**
 * 查询不需要、也不允许被授权的对象
 * <p>
 * 超级管理员及其角色默认拥有全部资源的使用权限，授权页的角色、用户下拉都不应再把它们列为可选项。
 */
export function listExcludedGrantSubjects(): AxiosPromise<GrantExcludedSubjects> {
  return request({
    url: '/ai/grant/excluded-subjects',
    method: 'get'
  });
}

/**
 * 覆盖式保存资源授权
 * <p>
 * 角色与用户一次提交，本次未提交的对象会被清空；
 * 两者都传空数组表示清空授权，资源回到「未配置 = 不限制」。
 */
export function saveGrants(data: GrantSaveForm) {
  return request({
    url: '/ai/grant/save',
    method: 'post',
    data
  });
}

// 删除授权
export function delGrant(grantId: number | string | (number | string)[]) {
  return request({
    url: '/ai/grant/' + grantId,
    method: 'delete'
  });
}
