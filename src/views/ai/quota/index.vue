<template>
  <div class="p-2 app-container ai-quota-page">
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
          <el-form-item label="主体名称" prop="subjectName">
            <el-input v-model="queryParams.subjectName" placeholder="部门名称 / 用户昵称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="主体类型" prop="subjectType">
            <el-select v-model="queryParams.subjectType" placeholder="全部主体" clearable style="width: 160px">
              <el-option v-for="item in ai_quota_subject" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="统计周期" prop="period">
            <el-select v-model="queryParams.period" placeholder="全部周期" clearable style="width: 140px">
              <el-option v-for="item in ai_quota_period" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
              <el-option v-for="item in sys_normal_disable" :key="item.value" :label="item.label" :value="item.value" />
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
            <span class="panel-kicker">Quota & Usage</span>
            <h3>配额与用量</h3>
            <p>按「用户 → 部门 → 全局」三层校验，任一超限即拒绝调用；限额填 0 表示不限。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:quota:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="quotaList">
        <el-table-column label="主体" align="center" width="100">
          <template #default="scope">
            <dict-tag :options="ai_quota_subject" :value="scope.row.subjectType" />
          </template>
        </el-table-column>
        <el-table-column label="主体名称" align="center" min-width="160" show-overflow-tooltip>
          <template #default="scope">{{ displaySubjectName(scope.row) }}</template>
        </el-table-column>
        <el-table-column label="周期" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="ai_quota_period" :value="scope.row.period" />
          </template>
        </el-table-column>
        <el-table-column label="Token 用量" align="center" width="220">
          <template #default="scope">
            <el-progress
              :percentage="percent(scope.row.usedTokens, scope.row.tokenLimit)"
              :status="percent(scope.row.usedTokens, scope.row.tokenLimit) >= 90 ? 'exception' : undefined"
              :stroke-width="10"
            />
            <div class="usage-text">{{ formatNumber(scope.row.usedTokens) }} / {{ limitText(scope.row.tokenLimit) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="费用用量（元）" align="center" width="220">
          <template #default="scope">
            <el-progress
              :percentage="percent(scope.row.usedCost, scope.row.costLimit)"
              :status="percent(scope.row.usedCost, scope.row.costLimit) >= 90 ? 'exception' : undefined"
              :stroke-width="10"
            />
            <div class="usage-text">{{ formatCost(scope.row.usedCost) }} / {{ limitText(scope.row.costLimit) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="下次重置" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.resetTime) }}</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190" align="center">
          <template #default="scope">
            <el-tooltip content="重置用量" placement="top">
              <el-button v-hasPermi="['ai:quota:reset']" link type="warning" icon="RefreshRight" @click="handleReset(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:quota:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:quota:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="560px" append-to-body>
      <el-form ref="quotaFormRef" :model="form" :rules="rules" label-width="125px">
        <el-form-item label="主体类型" prop="subjectType">
          <el-radio-group v-model="form.subjectType" @change="handleSubjectTypeChange">
            <el-radio v-for="dict in ai_quota_subject" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.subjectType !== 'global'" prop="subjectId">
          <template #label>
            <span class="form-label">
              <el-tooltip
                :content="subjectTip"
                placement="top"
                :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              {{ subjectLabel }}
            </span>
          </template>
          <el-tree-select
            v-if="form.subjectType === 'dept'"
            v-model="form.subjectId"
            :data="deptOptions"
            :props="{ value: 'id', label: 'label', children: 'children' } as any"
            value-key="id"
            check-strictly
            filterable
            clearable
            default-expand-all
            :render-after-expand="false"
            empty-text="暂无部门数据，请确认当前账号具备部门查看权限"
            placeholder="请选择部门"
            style="width: 100%"
          />
          <el-select
            v-else
            v-model="form.subjectId"
            filterable
            clearable
            :loading="userLoading"
            no-data-text="暂无用户数据，请确认当前账号具备用户查看权限"
            placeholder="请选择用户"
            style="width: 100%"
          >
            <el-option v-for="user in userOptions" :key="user.userId" :label="userLabel(user)" :value="user.userId" />
          </el-select>
        </el-form-item>
        <el-form-item label="统计周期" prop="period">
          <el-radio-group v-model="form.period">
            <el-radio v-for="dict in ai_quota_period" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip
                content="0 表示不限制，按周期累计，到期自动清零"
                placement="top"
                :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              Token 限额
            </span>
          </template>
          <el-input-number v-model="form.tokenLimit" :min="0" :step="100000" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip
                content="按模型配置的千 Token 单价计算，0 表示不限制"
                placement="top"
                :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              费用限额（元）
            </span>
          </template>
          <el-input-number v-model="form.costLimit" :min="0" :precision="2" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="dialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="AiQuota" lang="ts">
import { addQuota, delQuota, listQuota, resetQuota, updateQuota } from '@/api/ai/quota';
import type { QuotaForm, QuotaQuery, QuotaVO } from '@/api/ai/quota/types';
import type { DeptTreeVO } from '@/api/system/dept/types';
import { deptTreeSelect, optionSelect as optionSelectUser } from '@/api/system/user';
import type { UserVO } from '@/api/system/user/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_quota_subject, ai_quota_period } = toRefs<any>(
  useDict('sys_normal_disable', 'ai_quota_subject', 'ai_quota_period')
);

const quotaList = ref<QuotaVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const quotaFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();
const deptOptions = ref<DeptTreeVO[]>([]);
const userOptions = ref<UserVO[]>([]);
const userLoading = ref(false);

const percent = (used: number, limit: number) => (limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0);
const formatNumber = (value: number) => (value ?? 0).toLocaleString();
const formatCost = (value: number) => Number(value ?? 0).toFixed(2);
const limitText = (limit: number) => (limit > 0 ? formatNumber(limit) : '不限');

const initFormData: QuotaForm = {
  quotaId: undefined,
  subjectType: 'global',
  subjectId: 0,
  period: 'monthly',
  tokenLimit: 0,
  costLimit: 0,
  status: '0',
  remark: ''
};

const data = reactive<PageData<QuotaForm, QuotaQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, subjectType: '', subjectName: '', period: '', status: '' },
  rules: {
    subjectType: [{ required: true, message: '主体类型不能为空', trigger: 'change' }],
    // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、切换类型清空主体）时同样会触发 change 校验；
    // blur 只在用户操作和提交时校验
    subjectId: [
      {
        validator: (_rule: any, value: any, callback: (error?: Error) => void) => {
          if (form.value.subjectType === 'global' || value) {
            callback();
            return;
          }
          callback(new Error(form.value.subjectType === 'dept' ? '请选择部门' : '请选择用户'));
        },
        trigger: 'blur'
      }
    ],
    period: [{ required: true, message: '统计周期不能为空', trigger: 'change' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<QuotaForm, QuotaQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: quotaFormRef,
  initialFormData: initFormData
});

/** 主体字段文案：按部门/用户限额时分别选择部门树与用户下拉 */
const subjectLabel = computed(() => (form.value.subjectType === 'dept' ? '所属部门' : '所属用户'));

/** 主体字段说明，随主体类型切换 */
const subjectTip = computed(() =>
  form.value.subjectType === 'dept'
    ? '部门配额对该部门全部成员生效，与用户、全局额度同时校验'
    : '用户配额只对本人生效，与所属部门、全局额度同时校验'
);

/** 过滤停用的部门，与用户管理「归属部门」保持一致：停用部门不参与配额选择 */
const filterDisabledDept = (list: DeptTreeVO[]): DeptTreeVO[] =>
  (list || []).reduce<DeptTreeVO[]>((result, item) => {
    if (item.disabled) {
      return result;
    }
    result.push({
      ...item,
      children: item.children?.length ? filterDisabledDept(item.children) : []
    });
    return result;
  }, []);

/** 部门下拉树，页面加载时请求一次；接口无权限时置空并给出空态提示 */
const loadDeptTree = async () => {
  try {
    const res = await deptTreeSelect();
    deptOptions.value = filterDisabledDept(res.data || []);
  } catch (e) {
    console.warn('部门树加载失败', e);
    deptOptions.value = [];
  }
};

const userLabel = (user: UserVO) => {
  const name = user.nickName || user.userName;
  return user.nickName && user.userName ? `${name}（${user.userName}）` : name;
};

/** 用户下拉，页面加载时请求一次供弹窗选择；接口无权限时置空 */
const loadUsers = async () => {
  userLoading.value = true;
  try {
    const res = await optionSelectUser([]);
    userOptions.value = res.data || [];
  } catch (e) {
    console.warn('用户列表加载失败', e);
    userOptions.value = [];
  } finally {
    userLoading.value = false;
  }
};

/** 切换主体类型时清空已选主体，下拉数据已在页面加载时准备好 */
const handleSubjectTypeChange = (value: string) => {
  form.value.subjectId = value === 'global' ? 0 : undefined;
};

/**
 * 主体名称：全局配额无需名称，部门/用户用后端随行返回的名称
 * <p>
 * 名称不能拿页面加载的部门树、用户列表去拼：它们受 system:user 权限和数据范围限制，
 * 覆盖不到的主体会整列显示成 ID。后端取不到名称（主体已删除）时才回退成 #ID。
 */
const displaySubjectName = (row: Partial<QuotaVO>) => {
  if (row.subjectType === 'global') {
    return '—';
  }
  return row.subjectName || (row.subjectId ? `#${row.subjectId}` : '—');
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listQuota(queryParams.value);
    quotaList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => handleQuery()
});

const handleAdd = () => {
  resetForm();
  openDialog('新增配额');
};

const handleUpdate = (row: Partial<QuotaVO>) => {
  resetForm();
  Object.assign(form.value, row);
  showDialog('修改配额');
};

const submitForm = () => {
  quotaFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.quotaId ? await updateQuota(form.value) : await addQuota(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleReset = async (row: Partial<QuotaVO>) => {
  await modal.confirm('重置后已用 Token 与费用将清零，当前周期重新开始累计，是否继续？');
  await resetQuota(row.quotaId!);
  await getList();
  modal.msgSuccess('已重置');
};

const handleDelete = async (row: Partial<QuotaVO>) => {
  await modal.confirm('删除配额后该主体将不再受限，是否继续？');
  await delQuota(row.quotaId!);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(async () => {
  // 部门树与用户列表供弹窗下拉选择，页面加载时取一次；列表里的主体名称由后端随行返回
  await Promise.all([loadDeptTree(), loadUsers()]);
  await getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.usage-text {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
