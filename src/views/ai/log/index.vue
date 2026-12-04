<template>
  <div class="p-2 app-container audit-page">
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
          <el-form-item label="部门" prop="deptId">
            <el-tree-select
              v-model="queryParams.deptId"
              :data="deptOptions"
              :props="{ value: 'id', label: 'label', children: 'children' } as any"
              value-key="id"
              check-strictly
              filterable
              clearable
              default-expand-all
              :render-after-expand="false"
              placeholder="全部部门"
              style="width: 200px"
            />
          </el-form-item>
          <el-form-item label="用户" prop="userId">
            <el-select v-model="queryParams.userId" placeholder="全部用户" clearable filterable style="width: 200px">
              <el-option v-for="item in userOptions" :key="item.userId" :label="userLabel(item)" :value="item.userId" />
            </el-select>
          </el-form-item>
          <el-form-item label="场景" prop="scene">
            <el-input v-model="queryParams.scene" placeholder="如 chat" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="模型" prop="modelId">
            <el-select v-model="queryParams.modelId" placeholder="全部模型" clearable filterable style="width: 180px">
              <el-option v-for="item in modelOptions" :key="item.modelId" :label="item.modelName" :value="item.modelId" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
              <el-option v-for="dict in ai_invocation_status" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="创建时间" style="width: 308px">
            <el-date-picker
              v-model="dateRange"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              range-separator="-"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
            ></el-date-picker>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-row :gutter="12" class="stat-row">
      <el-col v-for="card in statCards" :key="card.label" :lg="6" :md="12" :xs="24">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">{{ card.label }}</div>
          <div class="stat-value" :class="card.tone">{{ card.value }}</div>
          <div class="stat-hint">{{ card.hint }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Audit</span>
            <h3>模型调用日志</h3>
            <p>按用户、场景、模型、结果、时间排查模型调用；汇总与筛选条件保持一致。</p>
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
        <el-table-column label="用户" align="center" width="150" show-overflow-tooltip>
          <template #default="scope">
            {{ scope.row.userId ? userNameMap.get(String(scope.row.userId)) || scope.row.userId : '系统' }}
          </template>
        </el-table-column>
        <el-table-column label="场景" align="center" prop="scene" width="100" />
        <el-table-column label="模型" align="center" prop="modelKey" width="160" show-overflow-tooltip />
        <el-table-column label="Token" align="center" width="140">
          <template #default="scope">{{ scope.row.promptTokens }} / {{ scope.row.completionTokens }}</template>
        </el-table-column>
        <el-table-column label="成本" align="center" width="110">
          <template #default="scope">{{ formatCost(scope.row.cost) }}</template>
        </el-table-column>
        <el-table-column label="耗时" align="center" width="100">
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

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>
  </div>
</template>

<script setup name="AiAudit" lang="ts">
import { listInvocationLog, logStatistics } from '@/api/ai/log';
import type { InvocationLogQuery, InvocationLogVO, InvocationStatistics } from '@/api/ai/log/types';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { deptTreeSelect, optionSelect as optionSelectUser } from '@/api/system/user';
import type { DeptTreeVO } from '@/api/system/dept/types';
import type { UserVO } from '@/api/system/user/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';

const { ai_invocation_status } = toRefs<any>(useDict('ai_invocation_status'));

const { showSearch } = useSearchToggle();
const queryFormRef = ref<ElFormInstance>();
const modelOptions = ref<ModelVO[]>([]);
const userOptions = ref<UserVO[]>([]);
const deptOptions = ref<DeptTreeVO[]>([]);
const logList = ref<InvocationLogVO[]>([]);
const total = ref(0);
const dateRange = ref<string[]>(['', '']);
const statistics = ref<InvocationStatistics>({ total: 0, successCount: 0, failCount: 0, totalTokens: 0, totalCost: 0, avgLatency: 0 });

/** 成本按元展示，保留四位：单次调用常在 0.00x 量级，两位看不出差异 */
const formatCost = (value?: number | string | null) => `¥${Number(value ?? 0).toFixed(4)}`;

const { loading, withLoading } = useLoading(true);

const queryParams = ref<InvocationLogQuery>({
  pageNum: 1,
  pageSize: 10,
  userId: undefined,
  deptId: undefined,
  scene: '',
  modelId: undefined,
  status: '',
  traceId: '',
  beginTime: undefined,
  endTime: undefined
});

const statCards = computed(() => {
  const stat = statistics.value;
  const successRate = stat.total > 0 ? Math.round((stat.successCount / stat.total) * 100) : 0;
  return [
    { label: '调用总数', value: String(stat.total ?? 0), hint: '当前筛选条件', tone: '' },
    {
      label: '成功率',
      value: `${successRate}%`,
      hint: `成功 ${stat.successCount ?? 0} / 失败 ${stat.failCount ?? 0}`,
      tone: successRate >= 95 ? 'success' : 'danger'
    },
    { label: '总 Token', value: Number(stat.totalTokens ?? 0).toLocaleString(), hint: '输入 + 输出', tone: '' },
    { label: '总成本', value: formatCost(stat.totalCost), hint: '按模型单价累计', tone: '' },
    { label: '平均耗时', value: `${stat.avgLatency ?? 0} ms`, hint: '单次调用均值', tone: '' }
  ];
});

const userNameMap = computed(
  () => new Map(userOptions.value.map(item => [String(item.userId), item.nickName || item.userName] as [string, string]))
);

const userLabel = (item: UserVO) => {
  if (!item.nickName && !item.userName) {
    return `用户 #${item.userId}`;
  }
  return `${item.nickName || item.userName}（${item.userName}）`;
};

const applyRange = () => {
  queryParams.value.beginTime = dateRange.value?.[0] || undefined;
  queryParams.value.endTime = dateRange.value?.[1] || undefined;
};

/** 过滤停用部门，与用户管理「归属部门」保持一致：停用部门不再产生新的调用 */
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

const loadOptions = async () => {
  // 三个下拉各自依赖不同的 system 权限，任一失败只影响对应筛选项，不影响日志列表；
  // 模型不按类型过滤：向量化调用（rag-embedding）同样产生成本，需要能按向量模型筛选
  const [modelRes, userRes, deptRes] = await Promise.allSettled([
    optionModel(),
    optionSelectUser([]),
    deptTreeSelect()
  ]);
  modelOptions.value = modelRes.status === 'fulfilled' ? modelRes.value.data || [] : [];
  userOptions.value = userRes.status === 'fulfilled' ? userRes.value.data || [] : [];
  deptOptions.value = deptRes.status === 'fulfilled' ? filterDisabledDept(deptRes.value.data || []) : [];
};

const getList = async () => {
  applyRange();
  await withLoading(async () => {
    const [listRes, statRes] = await Promise.all([listInvocationLog(queryParams.value), logStatistics(queryParams.value)]);
    logList.value = listRes.data?.rows;
    total.value = listRes.data?.total;
    statistics.value = statRes.data;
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
  resetExtras: () => {
    dateRange.value = ['', ''];
  },
  afterReset: () => handleQuery()
});

onMounted(() => {
  loadOptions();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.stat-row {
  margin-bottom: 12px;
  row-gap: 12px;
}

.stat-card {
  .stat-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .stat-value {
    font-size: 24px;
    font-weight: 600;
    line-height: 1.4;
    margin: 4px 0 2px;

    &.success {
      color: var(--el-color-success);
    }

    &.danger {
      color: var(--el-color-danger);
    }
  }

  .stat-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
</style>
