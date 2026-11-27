import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { GrantQuery, GrantVO } from './types';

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
 * 覆盖式保存角色授权
 * <p>
 * 传空数组表示清空，资源回到「未配置 = 不限制」。
 */
export function saveRoleGrants(resourceType: string, resourceId: number | string, roleIds: (number | string)[]) {
  return request({
    url: '/ai/grant/role',
    method: 'post',
    params: { resourceType, resourceId },
    data: roleIds
  });
}

// 删除授权
export function delGrant(grantId: number | string | (number | string)[]) {
  return request({
    url: '/ai/grant/' + grantId,
    method: 'delete'
  });
}
