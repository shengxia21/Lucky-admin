import type { UserVO } from '@/api/system/user/types';

/**
 * 用户下拉展示文案
 * <p>
 * 昵称与账号都可能为空（账号被清空、接口只返回部分字段），
 * 统一在这里降级，避免各页面各写一份后出现「空标签」或「账号（账号）」这种重复展示。
 */
export const userLabel = (item: Partial<UserVO>) => {
  const name = item.nickName || item.userName;
  if (!name) {
    return `用户 #${item.userId ?? ''}`;
  }
  return item.nickName && item.userName ? `${name}（${item.userName}）` : name;
};
