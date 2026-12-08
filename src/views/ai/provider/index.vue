<template>
  <div class="p-2 app-container ai-provider-page">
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
          <el-form-item label="厂商编码" prop="providerCode">
            <el-input v-model="queryParams.providerCode" placeholder="请输入厂商编码" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="厂商名称" prop="providerName">
            <el-input v-model="queryParams.providerName" placeholder="请输入厂商名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="状态" clearable style="width: 160px">
              <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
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
            <span class="panel-kicker">AI Providers</span>
            <h3>厂商列表</h3>
            <p>共 {{ total }} 个厂商，模型接入统一走 OpenAI 兼容协议。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:provider:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <el-button v-hasPermi="['ai:provider:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">
              删除
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="providerList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="厂商编码" align="center" prop="providerCode" />
        <el-table-column label="厂商名称" align="center" prop="providerName" />
        <el-table-column label="接口地址" align="left" prop="baseUrl" show-overflow-tooltip />
        <el-table-column label="协议" align="center" width="120">
          <template #default="scope">
            <dict-tag :options="ai_provider_protocol" :value="scope.row.protocol" />
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center" prop="sortOrder" width="80" />
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:provider:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:provider:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="600px" append-to-body>
      <el-form ref="providerFormRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="厂商编码" prop="providerCode">
          <el-input v-model="form.providerCode" placeholder="如 deepseek、qwen" />
        </el-form-item>
        <el-form-item label="厂商名称" prop="providerName">
          <el-input v-model="form.providerName" placeholder="请输入厂商名称" />
        </el-form-item>
        <el-form-item label="接口地址" prop="baseUrl">
          <el-input v-model="form.baseUrl" placeholder="如 https://api.deepseek.com/v1" />
        </el-form-item>
        <el-form-item label="协议" prop="protocol">
          <el-select v-model="form.protocol" style="width: 100%">
            <el-option v-for="dict in ai_provider_protocol" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="form.sortOrder" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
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

<script setup name="AiProvider" lang="ts">
import { addProvider, delProvider, getProvider, listProvider, updateProvider } from '@/api/ai/provider';
import type { ProviderForm, ProviderQuery, ProviderVO } from '@/api/ai/provider/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/common';

const { sys_normal_disable, ai_provider_protocol } = toRefs<any>(useDict('sys_normal_disable', 'ai_provider_protocol'));

const providerList = ref<ProviderVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, multiple, handleSelectionChange } = useTableSelection<ProviderVO>(item => item.providerId);
const total = ref(0);
const providerFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const initFormData: ProviderForm = {
  providerId: undefined,
  providerCode: '',
  providerName: '',
  baseUrl: '',
  protocol: 'openai',
  status: '0',
  sortOrder: 0,
  remark: ''
};

const data = reactive<PageData<ProviderForm, ProviderQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    providerCode: '',
    providerName: '',
    status: ''
  },
  rules: {
    providerCode: [{ required: true, message: '厂商编码不能为空', trigger: 'blur' }],
    providerName: [{ required: true, message: '厂商名称不能为空', trigger: 'blur' }],
    baseUrl: [{ required: true, message: '接口地址不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<ProviderForm, ProviderQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: providerFormRef,
  initialFormData: initFormData
});
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => handleQuery()
});

const getList = async () => {
  await withLoading(async () => {
    const res = await listProvider(queryParams.value);
    providerList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const cancel = () => {
  closeDialog();
  resetForm();
};

const handleAdd = () => {
  resetForm();
  openDialog('新增厂商');
};

const handleUpdate = async (row: Partial<ProviderVO>) => {
  resetForm();
  const res = await getProvider(row.providerId!);
  Object.assign(form.value, res.data);
  showDialog('修改厂商');
};

const submitForm = () => {
  providerFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.providerId ? await updateProvider(form.value) : await addProvider(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row?: Partial<ProviderVO>) => {
  const target = row?.providerId || ids.value;
  await modal.confirm('是否确认删除选中的厂商？');
  await delProvider(target);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
