<template>
  <div class="p-2 app-container ai-key-page">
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
          <el-form-item label="密钥名称" prop="keyName">
            <el-input v-model="queryParams.keyName" placeholder="请输入密钥名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="厂商" prop="providerId">
            <el-select v-model="queryParams.providerId" placeholder="全部厂商" clearable style="width: 200px">
              <el-option v-for="item in providerOptions" :key="item.providerId" :label="item.providerName" :value="item.providerId" />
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
            <span class="panel-kicker">API Keys</span>
            <h3>密钥列表</h3>
            <p>共 {{ total }} 个密钥，接口仅返回脱敏值，明文不出服务端。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:key:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <el-button v-hasPermi="['ai:key:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">
              删除
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="keyList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="密钥名称" align="center" prop="keyName" />
        <el-table-column label="厂商" align="center" prop="providerName" width="140" />
        <el-table-column label="密钥" align="center" prop="maskedKey" width="240">
          <template #default="scope">
            <span class="mono">{{ scope.row.maskedKey }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:key:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:key:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="560px" append-to-body>
      <el-form ref="keyFormRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="所属厂商" prop="providerId">
          <el-select v-model="form.providerId" placeholder="请选择厂商" style="width: 100%">
            <el-option v-for="item in providerOptions" :key="item.providerId" :label="item.providerName" :value="item.providerId" />
          </el-select>
        </el-form-item>
        <el-form-item label="密钥名称" prop="keyName">
          <el-input v-model="form.keyName" placeholder="如 生产环境-主账号" />
        </el-form-item>
        <el-form-item label="访问密钥" prop="apiKey">
          <el-input
            v-model="form.apiKey"
            type="password"
            show-password
            :placeholder="form.keyId ? '留空表示不修改' : '请输入 API Key'"
          />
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

<script setup name="AiApiKey" lang="ts">
import { addKey, delKey, listKey, updateKey } from '@/api/ai/key';
import type { KeyForm, KeyQuery, KeyVO } from '@/api/ai/key/types';
import { optionProvider } from '@/api/ai/provider';
import type { ProviderVO } from '@/api/ai/provider/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/common';

const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

const keyList = ref<KeyVO[]>([]);
const providerOptions = ref<ProviderVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, multiple, handleSelectionChange } = useTableSelection<KeyVO>(item => item.keyId);
const total = ref(0);
const keyFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const initFormData: KeyForm = {
  keyId: undefined,
  providerId: undefined,
  keyName: '',
  apiKey: '',
  status: '0',
  remark: ''
};

const data = reactive<PageData<KeyForm, KeyQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    providerId: undefined,
    keyName: ''
  },
  rules: {
    // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
    // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
    providerId: [{ required: true, message: '厂商不能为空', trigger: 'blur' }],
    keyName: [{ required: true, message: '密钥名称不能为空', trigger: 'blur' }],
    apiKey: [
      {
        validator: (rule: any, value: string, callback: any) => {
          if (!form.value.keyId && !value) {
            callback(new Error('请输入 API Key'));
          } else {
            callback();
          }
        },
        trigger: 'blur'
      }
    ]
  }
});

const { queryParams, form, rules } = toRefs<PageData<KeyForm, KeyQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: keyFormRef,
  initialFormData: initFormData
});
const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => handleQuery()
});

const getProviders = async () => {
  const res = await optionProvider();
  providerOptions.value = res.data || [];
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listKey(queryParams.value);
    keyList.value = res.data?.rows;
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
  openDialog('新增密钥');
};

const handleUpdate = (row: Partial<KeyVO>) => {
  resetForm();
  Object.assign(form.value, {
    keyId: row.keyId,
    providerId: row.providerId,
    keyName: row.keyName,
    apiKey: '',
    status: row.status,
    remark: row.remark
  });
  showDialog('修改密钥');
};

const submitForm = () => {
  keyFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.keyId ? await updateKey(form.value) : await addKey(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row?: Partial<KeyVO>) => {
  const target = row?.keyId || ids.value;
  await modal.confirm('是否确认删除选中的密钥？');
  await delKey(target);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(() => {
  getProviders();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.mono {
  font-family: var(--font-mono, monospace);
  letter-spacing: 0.5px;
}
</style>
