<template>
  <div class="p-2 app-container">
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
          <el-form-item label="资源类型" prop="resourceType">
            <el-select v-model="queryParams.resourceType" style="width: 160px" @change="handleQuery">
              <el-option v-for="dict in ai_resource_type" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="授权状态" prop="restricted">
            <el-select v-model="queryParams.restricted" style="width: 160px">
              <el-option label="全部" value="" />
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

      <el-table v-loading="loading" border :data="rows">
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
            <div v-if="scope.row.roles.length" class="subject-tags">
              <el-tag v-for="item in scope.row.roles" :key="item.id" size="small">{{ item.name }}</el-tag>
            </div>
            <span v-else class="subject-empty">{{ scope.row.userIds.length ? '—' : '不限' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="授权用户" align="left" min-width="220">
          <template #default="scope">
            <div v-if="scope.row.users.length" class="subject-tags">
              <el-tag v-for="item in scope.row.users" :key="item.id" size="small" type="info">{{ item.name }}</el-tag>
            </div>
            <span v-else class="subject-empty">{{ scope.row.roleIds.length ? '—' : '不限' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="scope">
            <el-button v-hasPermi="['ai:grant:add']" link type="primary" icon="Edit" @click="openDialog(scope.row)">授权</el-button>
            <el-button
              v-hasPermi="['ai:grant:add']"
              link
              type="danger"
              icon="CircleClose"
              :disabled="!scope.row.roleIds.length && !scope.row.userIds.length"
              @click="handleClear(scope.row)"
            >
              清空
            </el-button>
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
          <el-select v-model="dialog.roleIds" multiple filterable placeholder="按角色批量授权" style="width: 100%">
            <el-option v-for="item in roleOptions" :key="item.roleId" :label="item.roleName" :value="item.roleId" />
          </el-select>
        </el-form-item>
        <el-form-item label="授权用户">
          <el-select v-model="dialog.userIds" multiple filterable placeholder="按用户单独授权" style="width: 100%">
            <el-option v-for="item in userOptions" :key="item.userId" :label="userLabel(item)" :value="item.userId" />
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
import { pageGrantResources, saveGrants } from '@/api/ai/grant';
import type { GrantResourceItem } from '@/api/ai/grant/types';
import { AiResourceTypeEnum } from '@/api/ai/enums';
import { optionSelect as optionSelectRole } from '@/api/system/role';
import type { RoleVO } from '@/api/system/role/types';
import { optionSelect as optionSelectUser } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { ai_resource_type } = toRefs<any>(useDict('ai_resource_type'));

interface SubjectTag {
  id: number | string;
  name: string;
}

interface ResourceRow extends GrantResourceItem {
  roles: SubjectTag[];
  users: SubjectTag[];
}

type GrantQueryState = {
  pageNum: number;
  pageSize: number;
  resourceName: string;
  resourceType: string;
  /** '' 表示全部，1 表示只看已限定 */
  restricted: number | '';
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
    restricted: ''
  }
});
const { queryParams } = toRefs(data);

const resourceList = ref<GrantResourceItem[]>([]);
const roleOptions = ref<RoleVO[]>([]);
const userOptions = ref<UserVO[]>([]);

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

const roleNameMap = computed(
  () => new Map(roleOptions.value.map(item => [String(item.roleId), item.roleName] as [string, string]))
);
const userNameMap = computed(
  () =>
    new Map(
      userOptions.value.map(item => [String(item.userId), item.nickName || item.userName] as [string, string])
    )
);

/** 名称在下拉数据到位后再映射，避免先到的列表把角色显示成ID */
const rows = computed<ResourceRow[]>(() =>
  resourceList.value.map(item => {
    const roleIds = item.roleIds || [];
    const userIds = item.userIds || [];
    return {
      ...item,
      roleIds,
      userIds,
      // 授权对象可能已停用，取不到名称时回退为 ID，避免显示成空白
      roles: roleIds.map(id => ({ id, name: roleNameMap.value.get(String(id)) || `角色 #${id}` })),
      users: userIds.map(id => ({ id, name: userNameMap.value.get(String(id)) || `用户 #${id}` }))
    };
  })
);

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
    restricted: queryParams.value.restricted === '' ? undefined : Number(queryParams.value.restricted),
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

/** 角色与用户下拉都用 optionselect，一次取全部启用项，供弹窗选择与列表回显 */
const loadSubjects = async () => {
  const [roleRes, userRes] = await Promise.all([optionSelectRole([]), optionSelectUser([])]);
  roleOptions.value = roleRes.data || [];
  userOptions.value = userRes.data || [];
};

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
