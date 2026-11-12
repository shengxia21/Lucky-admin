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
          <el-form-item label="场景" prop="scene">
            <el-input v-model="queryParams.scene" placeholder="如 chat" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="模型" prop="modelId">
            <el-select v-model="queryParams.modelId" placeholder="全部模型" clearable filterable style="width: 220px">
              <el-option v-for="item in modelOptions" :key="item.modelId" :label="item.modelName" :value="item.modelId" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 140px">
              <el-option v-for="dict in ai_invocation_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="链路ID" prop="traceId">
            <el-input v-model="queryParams.traceId" placeholder="请输入 traceId" clearable @keyup.enter="handleQuery" />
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
            <span class="panel-kicker">Invocation Logs</span>
            <h3>调用日志</h3>
            <p>共 {{ total }} 条记录，含每次调用的模型、Token 与耗时。</p>
          </div>
          <div class="toolbar-actions">
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border :data="logList">
        <el-table-column label="调用时间" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="场景" align="center" prop="scene" width="120" />
        <el-table-column label="模型" align="center" prop="modelKey" width="160" />
        <el-table-column label="输入" align="center" prop="promptTokens" width="80" />
        <el-table-column label="输出" align="center" prop="completionTokens" width="80" />
        <el-table-column label="总Token" align="center" prop="totalTokens" width="90" />
        <el-table-column label="耗时" align="center" width="90">
          <template #default="scope">{{ scope.row.latencyMs }} ms</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="ai_invocation_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="失败原因" align="left" prop="errorMsg" show-overflow-tooltip />
        <el-table-column label="链路ID" align="center" prop="traceId" width="200" show-overflow-tooltip />
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>
  </div>
</template>

<script setup name="AiInvocationLog" lang="ts">
import { listInvocationLog } from '@/api/ai/log';
import type { InvocationLogQuery, InvocationLogVO } from '@/api/ai/log/types';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useDict } from '@/utils/dict';
import { parseTime } from '@/utils/common';

const { ai_invocation_status } = toRefs<any>(useDict('ai_invocation_status'));

const logList = ref<InvocationLogVO[]>([]);
const modelOptions = ref<ModelVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();

const queryParams = ref<InvocationLogQuery>({
  pageNum: 1,
  pageSize: 10,
  scene: '',
  modelId: undefined,
  status: '',
  traceId: ''
});

const { resetQuery } = useSearchReset({
  queryFormRef,
  queryParams,
  pageNumKey: 'pageNum',
  afterReset: () => handleQuery()
});

const getModels = async () => {
  const res = await optionModel();
  modelOptions.value = res.data || [];
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listInvocationLog(queryParams.value);
    logList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

onMounted(() => {
  getModels();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;
</style>
