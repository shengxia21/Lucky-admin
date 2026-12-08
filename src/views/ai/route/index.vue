<template>
  <div class="p-2 app-container ai-route-page">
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
          <el-form-item label="场景标识" prop="scene">
            <el-input v-model="queryParams.scene" placeholder="如 chat" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="场景名称" prop="sceneName">
            <el-input v-model="queryParams.sceneName" placeholder="如 通用对话" clearable @keyup.enter="handleQuery" />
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
            <span class="panel-kicker">Model Routes</span>
            <h3>路由配置</h3>
            <p>按业务场景指定主模型与备用模型，主模型失败时按顺序自动降级。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:route:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="routeList">
        <el-table-column label="场景标识" align="center" prop="scene" width="160" />
        <el-table-column label="场景名称" align="center" prop="sceneName" width="180" />
        <el-table-column label="主模型" align="center" prop="primaryModelName" />
        <el-table-column label="备用模型" align="center" prop="fallbackModelNames">
          <template #default="scope">
            <span class="fallback-text">{{ scope.row.fallbackModelNames || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip />
        <el-table-column label="操作" width="150" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:route:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:route:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="600px" append-to-body>
      <el-form ref="routeFormRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="场景标识" prop="scene">
          <el-input v-model="form.scene" placeholder="如 chat、rag、document-review" :disabled="!!form.routeId" />
        </el-form-item>
        <el-form-item label="场景名称" prop="sceneName">
          <el-input v-model="form.sceneName" placeholder="如 通用对话" />
        </el-form-item>
        <el-form-item label="主模型" prop="primaryModelId">
          <el-select v-model="form.primaryModelId" placeholder="请选择主模型" style="width: 100%">
            <el-option v-for="item in modelOptions" :key="item.modelId" :label="`${item.modelName}（${item.providerName}）`" :value="item.modelId" />
          </el-select>
        </el-form-item>
        <el-form-item label="备用模型">
          <el-select v-model="fallbackIds" multiple clearable placeholder="按顺序选择备用模型" style="width: 100%">
            <el-option v-for="item in modelOptions" :key="item.modelId" :label="`${item.modelName}（${item.providerName}）`" :value="item.modelId" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="AiModelRoute" lang="ts">
import { AiModelTypeEnum } from '@/api/ai/enums';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { addRoute, delRoute, listRoute, updateRoute } from '@/api/ai/route';
import type { RouteForm, RouteQuery, RouteVO } from '@/api/ai/route/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

const routeList = ref<RouteVO[]>([]);
const modelOptions = ref<ModelVO[]>([]);
const fallbackIds = ref<(number | string)[]>([]);
const { loading, withLoading } = useLoading(true);
const total = ref(0);
const routeFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();
const { showSearch } = useSearchToggle();

const initFormData: RouteForm = {
  routeId: undefined,
  scene: '',
  sceneName: '',
  primaryModelId: undefined,
  fallbackModelIds: '',
  status: '0',
  remark: ''
};

const data = reactive<PageData<RouteForm, RouteQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    scene: '',
    sceneName: '',
    status: ''
  },
  rules: {
    scene: [{ required: true, message: '场景标识不能为空', trigger: 'blur' }],
    // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
    // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
    primaryModelId: [{ required: true, message: '主模型不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<RouteForm, RouteQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: routeFormRef,
  initialFormData: initFormData
});

const getModels = async () => {
  const res = await optionModel(AiModelTypeEnum.CHAT);
  modelOptions.value = res.data || [];
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listRoute(queryParams.value);
    routeList.value = res.data?.rows;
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

const cancel = () => {
  closeDialog();
  resetForm();
  fallbackIds.value = [];
};

const handleAdd = () => {
  resetForm();
  fallbackIds.value = [];
  openDialog('新增路由');
};

const handleUpdate = (row: Partial<RouteVO>) => {
  resetForm();
  fallbackIds.value = row.fallbackModelIds ? row.fallbackModelIds.split(',').filter(Boolean) : [];
  Object.assign(form.value, {
    routeId: row.routeId,
    scene: row.scene,
    sceneName: row.sceneName,
    primaryModelId: row.primaryModelId,
    fallbackModelIds: row.fallbackModelIds,
    status: row.status,
    remark: row.remark
  });
  showDialog('修改路由');
};

const submitForm = () => {
  routeFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.fallbackModelIds = fallbackIds.value.join(',');
    form.value.routeId ? await updateRoute(form.value) : await addRoute(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row: Partial<RouteVO>) => {
  await modal.confirm('是否确认删除该路由？');
  await delRoute(row.routeId!);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(() => {
  getModels();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.fallback-text {
  color: var(--el-text-color-secondary);
}
</style>
