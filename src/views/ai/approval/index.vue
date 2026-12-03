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
          <el-form-item label="智能体" prop="agentId">
            <el-select v-model="queryParams.agentId" placeholder="全部智能体" clearable filterable style="width: 180px">
              <el-option v-for="item in agentOptions" :key="item.agentId" :label="item.agentName" :value="item.agentId" />
            </el-select>
          </el-form-item>
          <el-form-item label="工具编码" prop="toolCode">
            <el-input v-model="queryParams.toolCode" placeholder="如 refund_order" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="风险" prop="riskLevel">
            <el-select v-model="queryParams.riskLevel" placeholder="全部风险" clearable style="width: 140px">
              <el-option v-for="dict in ai_tool_risk" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
              <el-option v-for="dict in ai_approval_status" :key="dict.value" :label="dict.label" :value="dict.value" />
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

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <span class="panel-kicker">Approvals</span>
            <h3>审批中心</h3>
            <p>工具调用全量留痕：待审批记录在此确认，已执行与历史调用可按筛选条件回查。</p>
          </div>
          <div class="toolbar-actions">
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border :data="invocationList">
        <el-table-column type="expand">
          <template #default="scope">
            <div class="detail-box">
              <div class="detail-title">调用参数</div>
              <pre class="detail-pre">{{ scope.row.arguments || '—' }}</pre>
              <div v-if="scope.row.result" class="detail-title">执行结果</div>
              <pre v-if="scope.row.result" class="detail-pre">{{ scope.row.result }}</pre>
              <div v-if="scope.row.errorMsg" class="detail-title">失败原因</div>
              <pre v-if="scope.row.errorMsg" class="detail-pre error">{{ scope.row.errorMsg }}</pre>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="智能体" align="center" prop="agentCode" width="150" />
        <el-table-column label="工具" align="center" prop="toolName" width="160" show-overflow-tooltip />
        <el-table-column label="参数" align="left" prop="arguments" show-overflow-tooltip />
        <el-table-column label="风险" align="center" width="100">
          <template #default="scope">
            <dict-tag :options="ai_tool_risk" :value="scope.row.riskLevel" />
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="110">
          <template #default="scope">
            <dict-tag :options="ai_approval_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="审批时间" align="center" width="170">
          <template #default="scope">{{ scope.row.approveTime ? parseTime(scope.row.approveTime) : '-' }}</template>
        </el-table-column>
        <el-table-column label="链路ID" align="center" prop="traceId" width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="160" align="center">
          <template #default="scope">
            <template v-if="scope.row.status === AiApprovalStatusEnum.PENDING">
              <el-button v-hasPermi="['ai:approval:approve']" link type="success" @click="handleApprove(scope.row)">通过</el-button>
              <el-button v-hasPermi="['ai:approval:approve']" link type="danger" @click="handleReject(scope.row)">拒绝</el-button>
            </template>
            <span v-else class="muted">{{ scope.row.approveRemark || '—' }}</span>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>
  </div>
</template>

<script setup name="AiApproval" lang="ts">
import { optionAgent } from '@/api/ai/agent';
import type { AgentVO } from '@/api/ai/agent/types';
import { approveInvocation, listApproval, rejectInvocation } from '@/api/ai/approval';
import type { ToolInvocationQuery, ToolInvocationVO } from '@/api/ai/approval/types';
import { AiApprovalStatusEnum } from '@/api/ai/enums';
import { useLoading } from '@/hooks/async/useLoading';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';

const { ai_approval_status, ai_tool_risk } = toRefs<any>(useDict('ai_approval_status', 'ai_tool_risk'));

const { showSearch } = useSearchToggle();
const queryFormRef = ref<ElFormInstance>();
const invocationList = ref<ToolInvocationVO[]>([]);
const agentOptions = ref<AgentVO[]>([]);
const { loading, withLoading } = useLoading(true);
const total = ref(0);
const dateRange = ref<string[]>(['', '']);

const queryParams = ref<ToolInvocationQuery>({
  pageNum: 1,
  pageSize: 10,
  agentId: undefined,
  toolCode: '',
  riskLevel: '',
  status: AiApprovalStatusEnum.PENDING,
  beginTime: undefined,
  endTime: undefined
});

const applyRange = () => {
  queryParams.value.beginTime = dateRange.value?.[0] || undefined;
  queryParams.value.endTime = dateRange.value?.[1] || undefined;
};

const loadAgentOptions = async () => {
  // 智能体下拉依赖 ai:agent:list，审批人没有该权限时只是无法按智能体筛选
  const res = await optionAgent().catch(() => null);
  agentOptions.value = res?.data || [];
};

const getList = async () => {
  applyRange();
  await withLoading(async () => {
    const res = await listApproval(queryParams.value);
    invocationList.value = res.data?.rows;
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
  resetExtras: () => {
    dateRange.value = ['', ''];
  },
  afterReset: () => handleQuery()
});

const handleApprove = async (row: Partial<ToolInvocationVO>) => {
  const { value } = await ElMessageBox.prompt('确认执行该工具调用？可填写审批意见', '审批通过', {
    confirmButtonText: '确认执行',
    cancelButtonText: '取消',
    inputPlaceholder: '审批意见（可选）',
    inputValue: ''
  });
  await approveInvocation(row.invocationId, value);
  modal.msgSuccess('已通过并执行');
  await getList();
};

const handleReject = async (row: Partial<ToolInvocationVO>) => {
  const { value } = await ElMessageBox.prompt('请填写拒绝原因', '审批拒绝', {
    confirmButtonText: '确认拒绝',
    cancelButtonText: '取消',
    inputPlaceholder: '拒绝原因',
    inputValidator: (val: string) => (val && val.trim() ? true : '请填写拒绝原因')
  });
  await rejectInvocation(row.invocationId, value);
  modal.msgSuccess('已拒绝');
  await getList();
};

onMounted(() => {
  loadAgentOptions();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.detail-box {
  padding: 12px 20px;
  background: var(--el-fill-color-lighter);
}

.detail-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin: 6px 0 4px;
}

.detail-pre {
  margin: 0 0 8px;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: var(--font-mono, monospace);
}

.detail-pre.error {
  color: var(--el-color-danger);
}

.muted {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
