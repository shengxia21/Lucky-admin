import type { DeptTreeVO } from '@/api/system/dept/types';

/**
 * 过滤停用部门，并返回独立的新树
 * <p>
 * 部门树接口返回的是完整树（含停用），下拉选择、可见范围、配额等场景只需要启用部门；
 * 这里递归复制节点，不修改入参，避免污染页面左侧的完整部门树。
 */
export const filterDisabledDept = (deptList: DeptTreeVO[]): DeptTreeVO[] =>
  (deptList || []).reduce<DeptTreeVO[]>((result, dept) => {
    if (dept.disabled) {
      return result;
    }
    result.push({
      ...dept,
      children: dept.children?.length ? filterDisabledDept(dept.children) : []
    });
    return result;
  }, []);
