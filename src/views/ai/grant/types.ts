import type { GrantResourceItem } from '@/api/ai/grant/types';

export interface SubjectTag {
  id: number | string;
  name: string;
}

export interface ResourceRow extends GrantResourceItem {
  roles: SubjectTag[];
  users: SubjectTag[];
  /** 取不到名称的角色/用户个数：不在当前账号的数据权限范围内（或已停用），只计数不展示名称 */
  hiddenRoleCount: number;
  hiddenUserCount: number;
}

export type GrantQueryState = {
  pageNum: number;
  pageSize: number;
  resourceName: string;
  resourceType: string;
  /** 0 表示全部，1 表示只看已限定 */
  restricted: number;
};
