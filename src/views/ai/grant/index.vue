<template>
  <div class="p-2 app-container ai-grant-page">
    <el-tabs v-model="queryParams.resourceType" class="grant-tabs" @tab-change="handleResourceTypeChange">
      <el-tab-pane v-for="item in ai_resource_type" :key="item.value" :label="item.label" :name="item.value" />
    </el-tabs>

    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showSearch }">
        <template #header>
          <div class="panel-heading search-panel-toggle" @click.stop="showSearch = !showSearch">
            <div>
              <span class="panel-kicker">Search Filters</span>
              <h3>筛选条件</h3>
            </div>
          </div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="资源名称" prop="resourceName">
            <el-input v-model="queryParams.resourceName" placeholder="请输入资源名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="授权状态" prop="restricted">
            <el-select v-model="queryParams.restricted" style="width: 160px">
              <el-option label="全部" :value="0" />
              <el-option label="只看已限定" :value="1" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Resource Grant</span>
            <h3>资源授权</h3>
            <p>共 {{ total }} 个资源。未配置授权的资源默认不限制；配置后只有被授权的角色或用户可以使用。</p>
          </div>
          <div class="toolbar-actions">
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>

      <el-table v-loading="loading" border class="data-table" :data="rows">
        <el-table-column label="资源名称" align="left" prop="resourceName" min-width="240" show-overflow-tooltip>
          <template #default="scope">
            <span>{{ scope.row.resourceName }}</span>
            <el-tag
              v-if="!scope.row.roleIds.length && !scope.row.userIds.length"
              size="small"
              type="info"
              effect="plain"
              class="name-tag"
            >
              未限制
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="授权角色" align="left" min-width="220">
          <template #default="scope">
            <div v-if="scope.row.roles.length || scope.row.hiddenRoleCount" class="subject-tags">
              <el-tag v-for="item in scope.row.roles" :key="item.id" size="small">{{ item.name }}</el-tag>
              <el-tooltip v-if="scope.row.hiddenRoleCount" :content="hiddenSubjectTip('角色', scope.row.hiddenRoleCount)" placement="top">
                <el-tag size="small" type="warning" effect="plain">其他 {{ scope.row.hiddenRoleCount }} 个角色</el-tag>
              </el-tooltip>
            </div>
            <span v-else class="subject-empty">{{ scope.row.userIds.length ? '—' : '不限' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="授权用户" align="left" min-width="220">
          <template #default="scope">
            <div v-if="scope.row.users.length || scope.row.hiddenUserCount" class="subject-tags">
              <el-tag v-for="item in scope.row.users" :key="item.id" size="small" type="info">{{ item.name }}</el-tag>
              <el-tooltip v-if="scope.row.hiddenUserCount" :content="hiddenSubjectTip('用户', scope.row.hiddenUserCount)" placement="top">
                <el-tag size="small" type="warning" effect="plain">其他 {{ scope.row.hiddenUserCount }} 个用户</el-tag>
              </el-tooltip>
            </div>
            <span v-else class="subject-empty">{{ scope.row.roleIds.length ? '—' : '不限' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <el-tooltip content="授权" placement="top">
              <el-button v-hasPermi="['ai:grant:add']" link type="primary" icon="Edit" @click="openDialog(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="清空授权" placement="top">
              <el-button
                v-hasPermi="['ai:grant:add']"
                link
                type="danger"
                icon="CircleClose"
                :disabled="!scope.row.roleIds.length && !scope.row.userIds.length"
                @click="handleClear(scope.row)"
              ></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="560px" append-to-body>
      <el-form label-width="90px">
        <el-form-item label="授权角色">
          <el-select v-model="dialog.roleIds" multiple clearable filterable placeholder="按角色批量授权" style="width: 100%">
            <el-option v-for="item in dialogRoleOptions" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="授权用户">
          <el-select v-model="dialog.userIds" multiple clearable filterable placeholder="按用户单独授权" style="width: 100%">
            <el-option v-for="item in dialogUserOptions" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <div class="form-tip">{{ dialogStateText }}</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button v-hasPermi="['ai:grant:add']" type="primary" :loading="saving" @click="handleSave">保存授权</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="AiResourceGrant" lang="ts">
import { listExcludedGrantSubjects, pageGrantResources, saveGrants } from '@/api/ai/grant';
import type { GrantExcludedSubjects, GrantResourceItem } from '@/api/ai/grant/types';
import { AiResourceTypeEnum } from '@/api/ai/enums';
import { optionSelect as optionSelectRole } from '@/api/system/role';
import type { RoleVO } from '@/api/system/role/types';
import { optionSelect as optionSelectUser } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import type { LuckyAjaxResult } from '@/utils/api-types';
import { useDict } from '@/utils/dict';

const { ai_resource_type } = toRefs<any>(useDict('ai_resource_type'));

interface SubjectTag {
  id: number | string;
  name: string;
}

interface ResourceRow extends GrantResourceItem {
  roles: SubjectTag[];
  users: SubjectTag[];
  /** 取不到名称的角色/用户个数：不在当前账号的数据权限范围内（或已停用），只计数不展示名称 */
  hiddenRoleCount: number;
  hiddenUserCount: number;
}

type GrantQueryState = {
  pageNum: number;
  pageSize: number;
  resourceName: string;
  resourceType: string;
  /** 0 表示全部，1 表示只看已限定 */
  restricted: number;
};

const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const queryFormRef = ref<ElFormInstance>();
const total = ref(0);
const saving = ref(false);

const data = reactive<{ queryParams: GrantQueryState }>({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    resourceName: '',
    resourceType: AiResourceTypeEnum.MODEL,
    restricted: 0
  }
});
const { queryParams } = toRefs(data);

const resourceList = ref<GrantResourceItem[]>([]);
const roleOptions = ref<RoleVO[]>([]);
const userOptions = ref<UserVO[]>([]);
/** 超管账号与其角色不允许被授权；列表里遇到历史授权时按固定名称显示 */
const excluded = ref<GrantExcludedSubjects>({ roleIds: [], userIds: [] });
/** 角色、用户下拉是否已加载完：到位之前不下「取不到名称」的结论，避免页面先闪一下「其他 N 个」 */
const subjectsLoaded = ref(false);

const dialog = reactive<{
  visible: boolean;
  title: string;
  resourceId?: number | string;
  roleIds: (number | string)[];
  userIds: (number | string)[];
}>({
  visible: false,
  title: '',
  resourceId: undefined,
  roleIds: [],
  userIds: []
});

const roleNameMap = computed(() => {
  const map = new Map<string, string>(roleOptions.value.map(item => [String(item.roleId), item.roleName]));
  // 历史上可能留有给超管角色配的授权，它不在下拉里，但名称是确定的
  excluded.value.roleIds.forEach(id => map.set(String(id), '超级管理员'));
  return map;
});
const userNameMap = computed(() => {
  const map = new Map<string, string>(
    userOptions.value.map(item => [String(item.userId), item.nickName || item.userName])
  );
  excluded.value.userIds.forEach(id => map.set(String(id), '超级管理员'));
  return map;
});

/**
 * 把授权对象拆成「取得到名称的」和「取不到名称的」
 * <p>
 * 名称来自当前账号加载的角色、用户下拉，这两个接口带数据权限，范围外的对象不会返回。
 * 取不到名称的对象不展示名称、只汇总个数，由页面提示是数据权限所致；授权本身仍然生效。
 */
const splitSubjects = (ids: (number | string)[], nameMap: Map<string, string>) => {
  const named: SubjectTag[] = [];
  let hidden = 0;
  ids.forEach(id => {
    const name = nameMap.get(String(id));
    if (name) {
      named.push({ id, name });
    } else if (subjectsLoaded.value) {
      hidden += 1;
    }
  });
  return { named, hidden };
};

/** 名称在下拉数据到位后再映射，避免先到的列表把角色显示成ID */
const rows = computed<ResourceRow[]>(() =>
  resourceList.value.map(item => {
    const roleIds = item.roleIds || [];
    const userIds = item.userIds || [];
    const roles = splitSubjects(roleIds, roleNameMap.value);
    const users = splitSubjects(userIds, userNameMap.value);
    return {
      ...item,
      roleIds,
      userIds,
      roles: roles.named,
      users: users.named,
      hiddenRoleCount: roles.hidden,
      hiddenUserCount: users.hidden
    };
  })
);

const hiddenSubjectTip = (subject: '角色' | '用户', count: number) =>
  `因数据权限限制，当前账号无法查看这 ${count} 个${subject}的名称（已停用的${subject}同样不显示）。授权仍然生效，保存时会原样保留`;

const dialogStateText = computed(() => {
  const totalSubject = dialog.roleIds.length + dialog.userIds.length;
  if (totalSubject === 0) {
    return '未配置授权，该资源对所有有菜单权限的人开放';
  }
  return `已限定 ${dialog.roleIds.length} 个角色、${dialog.userIds.length} 个用户，只有这些对象可以使用`;
});

const userLabel = (item: UserVO) => {
  if (!item.nickName && !item.userName) {
    return `用户 #${item.userId}`;
  }
  return `${item.nickName || item.userName}（${item.userName}）`;
};

/**
 * 弹窗下拉 = 可选的对象 + 当前已选中但取不到名称的对象
 * <p>
 * 后者只补一个占位项，让已选标签显示成可读文案而不是一串ID；
 * 它不在可选项里，取消选中后不会再出现在下拉中。
 */
const withPlaceholders = (
  selected: (number | string)[],
  options: SubjectTag[],
  nameMap: Map<string, string>,
  fallback: string
): SubjectTag[] => {
  const known = new Set(options.map(item => String(item.id)));
  const placeholders = selected
    .filter(id => !known.has(String(id)))
    .map(id => ({ id, name: nameMap.get(String(id)) || fallback }));
  return [...options, ...placeholders];
};

const dialogRoleOptions = computed<SubjectTag[]>(() =>
  withPlaceholders(
    dialog.roleIds,
    roleOptions.value.map(item => ({ id: item.roleId, name: item.roleName })),
    roleNameMap.value,
    '其他角色（数据权限外）'
  )
);

const dialogUserOptions = computed<SubjectTag[]>(() =>
  withPlaceholders(
    dialog.userIds,
    userOptions.value.map(item => ({ id: item.userId, name: userLabel(item) })),
    userNameMap.value,
    '其他用户（数据权限外）'
  )
);

const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => handleQuery()
});

const fetchList = async () => {
  const res = await pageGrantResources({
    resourceType: queryParams.value.resourceType,
    resourceName: queryParams.value.resourceName,
    restricted: queryParams.value.restricted,
    pageNum: queryParams.value.pageNum,
    pageSize: queryParams.value.pageSize
  });
  resourceList.value = res.data?.rows || [];
  total.value = res.data?.total || 0;

  // 清空授权后当前页可能已经没有数据，回收到最后一页
  const maxPage = Math.max(1, Math.ceil(total.value / queryParams.value.pageSize));
  if (queryParams.value.pageNum > maxPage) {
    queryParams.value.pageNum = maxPage;
    await fetchList();
  }
};

const getList = async () => {
  await withLoading(fetchList);
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 资源类型已提升为页签，切换后回到第一页重新加载，避免停留在旧类型的页码上 */
const handleResourceTypeChange = (name: string | number) => {
  queryParams.value.resourceType = String(name);
  queryParams.value.pageNum = 1;
  getList();
};

/** 角色与用户下拉都用 optionselect，一次取全部启用项，供弹窗选择与列表回显 */
const loadSubjects = async () => {
  // 三个接口各自依赖不同的 system 权限，任一失败只影响对应的下拉，不影响授权列表
  const [roleRes, userRes, excludedRes] = await Promise.allSettled([
    optionSelectRole([]),
    optionSelectUser([]),
    // 超管账号与其角色默认拥有全部权限，判定侧直接放行，不该再出现在可授权的对象里
    listExcludedGrantSubjects()
  ]);
  try {
    const excludedData = settledData(excludedRes, { roleIds: [], userIds: [] });
    const excludedRoleIds = new Set(excludedData.roleIds.map(String));
    const excludedUserIds = new Set(excludedData.userIds.map(String));
    excluded.value = excludedData;
    roleOptions.value = settledData(roleRes, []).filter(role => !excludedRoleIds.has(String(role.roleId)));
    userOptions.value = settledData(userRes, []).filter(user => !excludedUserIds.has(String(user.userId)));
  } finally {
    // 无论成功与否都算到位：取不到名称的对象要计入「其他 N 个」，不能一直空着
    subjectsLoaded.value = true;
  }
};

/** allSettled 的结果取值：请求失败（多为没有对应的 system 权限）时退回默认值 */
const settledData = <T>(result: PromiseSettledResult<LuckyAjaxResult<T>>, fallback: T): T =>
  result.status === 'fulfilled' ? (result.value.data ?? fallback) : fallback;

const openDialog = (row: Partial<ResourceRow>) => {
  dialog.resourceId = row.resourceId;
  dialog.title = `授权 · ${row.resourceName ?? ''}`;
  dialog.roleIds = [...(row.roleIds ?? [])];
  dialog.userIds = [...(row.userIds ?? [])];
  dialog.visible = true;
};

const handleSave = async () => {
  const resourceId = dialog.resourceId;
  if (resourceId === undefined) {
    return;
  }
  saving.value = true;
  try {
    await saveGrants({
      resourceType: queryParams.value.resourceType,
      resourceId,
      roleIds: dialog.roleIds,
      userIds: dialog.userIds
    });
    modal.msgSuccess(dialog.roleIds.length || dialog.userIds.length ? '授权已更新' : '已清空授权，该资源恢复为不限制');
    dialog.visible = false;
    await getList();
  } catch (e: any) {
    modal.msgError(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
};

const handleClear = async (row: Partial<ResourceRow>) => {
  await modal.confirm(`清空「${row.resourceName ?? ''}」的授权后，该资源对所有有菜单权限的人开放，是否继续？`);
  try {
    await saveGrants({ resourceType: queryParams.value.resourceType, resourceId: row.resourceId!, roleIds: [], userIds: [] });
    modal.msgSuccess('已清空授权');
    await getList();
  } catch (e: any) {
    modal.msgError(e?.message || '操作失败');
  }
};

onMounted(() => {
  loadSubjects();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

/* 页签只作为资源类型切换入口，内容由下方搜索区与表格承载 */
.grant-tabs :deep(.el-tabs__content) {
  display: none;
}

/* 页签收起内容区后只剩标题栏：它自带的下边距会和 .p-2 的 12px 间距叠加，
   这里去掉标题栏下边距，只留外层一层间距，与评测中心页签到筛选区的距离一致 */
.grant-tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.name-tag {
  margin-left: 6px;
}

.subject-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.subject-empty {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.form-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}
</style>
