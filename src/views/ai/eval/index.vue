<template>
  <div class="p-2 app-container ai-eval-page">
    <el-tabs v-model="activeTab" class="eval-tabs">
      <el-tab-pane label="数据集" :name="TAB_DATASET">
        <div class="search-wrap">
          <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showDatasetSearch }">
            <template #header>
              <div class="panel-heading search-panel-toggle" @click.stop="showDatasetSearch = !showDatasetSearch">
                <div>
                  <span class="panel-kicker">Search Filters</span>
                  <h3>筛选条件</h3>
                </div>
              </div>
            </template>
            <el-form ref="datasetQueryFormRef" :model="datasetQuery" :inline="true" class="query-form">
              <el-form-item label="数据集名称" prop="datasetName">
                <el-input v-model="datasetQuery.datasetName" placeholder="请输入数据集名称" clearable @keyup.enter="handleDatasetQuery" />
              </el-form-item>
              <el-form-item label="评测目标" prop="targetType">
                <el-select v-model="datasetQuery.targetType" placeholder="全部目标" clearable style="width: 140px">
                  <el-option v-for="dict in ai_eval_target" :key="dict.value" :label="dict.label" :value="dict.value" />
                </el-select>
              </el-form-item>
              <el-form-item label="状态" prop="status">
                <el-select v-model="datasetQuery.status" placeholder="全部状态" clearable style="width: 140px">
                  <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
                </el-select>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" icon="Search" @click="handleDatasetQuery">搜索</el-button>
                <el-button icon="Refresh" @click="resetDatasetQuery">重置</el-button>
              </el-form-item>
            </el-form>
          </el-card>
        </div>

        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <span class="panel-kicker">Eval Datasets</span>
                <h3>评测数据集</h3>
                <p>数据集绑定被测目标，同一批用例可随配置变化反复回归。</p>
              </div>
              <div class="toolbar-actions">
                <el-button v-hasPermi="['ai:eval:add']" type="primary" plain icon="Plus" @click="handleAddDataset">新增数据集</el-button>
                <right-toolbar v-model:show-search="showDatasetSearch" :search="false" @query-table="getDatasets"></right-toolbar>
              </div>
            </div>
          </template>
          <el-table v-loading="loading" border class="data-table" :data="datasetList">
            <el-table-column label="数据集名称" align="left" prop="datasetName" show-overflow-tooltip />
            <el-table-column label="评测目标" align="center" width="130">
              <template #default="scope">
                <dict-tag :options="ai_eval_target" :value="scope.row.targetType" />
              </template>
            </el-table-column>
            <el-table-column label="被测对象" align="center" width="150">
              <template #default="scope">{{ targetLabel(scope.row) }}</template>
            </el-table-column>
            <el-table-column label="用例数" align="center" prop="caseCount" width="90" />
            <el-table-column label="状态" align="center" width="90">
              <template #default="scope">
                <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200" align="center">
              <template #default="scope">
                <el-tooltip content="用例" placement="top">
                  <el-button link type="primary" icon="Document" @click="openCases(scope.row)"></el-button>
                </el-tooltip>
                <el-tooltip content="运行" placement="top">
                  <el-button
                    v-hasPermi="['ai:eval:run']"
                    link
                    type="success"
                    icon="VideoPlay"
                    @click="handleTrigger(scope.row)"
                  ></el-button>
                </el-tooltip>
                <el-tooltip content="修改" placement="top">
                  <el-button v-hasPermi="['ai:eval:edit']" link type="primary" icon="Edit" @click="handleUpdateDataset(scope.row)"></el-button>
                </el-tooltip>
                <el-tooltip content="删除" placement="top">
                  <el-button v-hasPermi="['ai:eval:remove']" link type="danger" icon="Delete" @click="handleDeleteDataset(scope.row)"></el-button>
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
          <pagination v-show="datasetTotal > 0" v-model:page="datasetQuery.pageNum" v-model:limit="datasetQuery.pageSize" :total="datasetTotal" @pagination="getDatasets" />
        </el-card>
      </el-tab-pane>

      <el-tab-pane label="运行记录" :name="TAB_RUN">
        <div class="search-wrap">
          <el-card shadow="hover" class="search-panel" :class="{ 'is-collapsed': !showRunSearch }">
            <template #header>
              <div class="panel-heading search-panel-toggle" @click.stop="showRunSearch = !showRunSearch">
                <div>
                  <span class="panel-kicker">Search Filters</span>
                  <h3>筛选条件</h3>
                </div>
              </div>
            </template>
            <el-form ref="runQueryFormRef" :model="runQuery" :inline="true" class="query-form">
              <el-form-item label="数据集" prop="datasetId">
                <el-select v-model="runQuery.datasetId" placeholder="全部数据集" clearable filterable style="width: 220px">
                  <el-option v-for="item in datasetOptions" :key="item.datasetId" :label="item.datasetName" :value="item.datasetId" />
                </el-select>
              </el-form-item>
              <el-form-item label="状态" prop="status">
                <el-select v-model="runQuery.status" placeholder="全部状态" clearable style="width: 140px">
                  <el-option v-for="dict in ai_eval_run_status" :key="dict.value" :label="dict.label" :value="dict.value" />
                </el-select>
              </el-form-item>
              <el-form-item label="开始时间" style="width: 308px">
                <el-date-picker
                  v-model="runDateRange"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  type="daterange"
                  range-separator="-"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
                ></el-date-picker>
              </el-form-item>
              <el-form-item>
                <el-button type="primary" icon="Search" @click="handleRunQuery">搜索</el-button>
                <el-button icon="Refresh" @click="resetRunQuery">重置</el-button>
              </el-form-item>
            </el-form>
          </el-card>
        </div>

        <el-card shadow="hover" class="table-panel">
          <template #header>
            <div class="toolbar-shell">
              <div class="table-heading">
                <span class="panel-kicker">Eval Runs</span>
                <h3>运行记录</h3>
                <p>通过率按「关键词命中 + 引用命中」计算，运行中需手动刷新。</p>
              </div>
              <div class="toolbar-actions">
                <right-toolbar v-model:show-search="showRunSearch" :search="false" @query-table="getRuns"></right-toolbar>
              </div>
            </div>
          </template>
          <el-table v-loading="runLoading" border class="data-table" :data="runList">
            <el-table-column label="数据集" align="left" prop="datasetName" min-width="220" show-overflow-tooltip />
            <el-table-column label="目标" align="center" width="110">
              <template #default="scope">
                <dict-tag :options="ai_eval_target" :value="scope.row.targetType" />
              </template>
            </el-table-column>
            <el-table-column label="通过率" align="center" width="180">
              <template #default="scope">
                <el-progress
                  :percentage="passRateOf(scope.row)"
                  :status="passRateStatus(scope.row)"
                  :stroke-width="10"
                />
              </template>
            </el-table-column>
            <el-table-column label="通过/失败/总数" align="center" width="150">
              <template #default="scope">{{ scope.row.passCount }} / {{ scope.row.failCount ?? 0 }} / {{ scope.row.totalCount }}</template>
            </el-table-column>
            <el-table-column label="平均耗时" align="center" width="110">
              <template #default="scope">{{ scope.row.avgLatencyMs || 0 }} ms</template>
            </el-table-column>
            <el-table-column label="引用命中率" align="center" width="150">
              <template #default="scope">
                <template v-if="scope.row.docHitRate !== null && scope.row.docHitRate !== undefined">
                  <el-progress :percentage="Number(scope.row.docHitRate)" :stroke-width="8" />
                  <div class="rate-text">{{ scope.row.docHitCount }} / {{ scope.row.docCaseCount }} 条</div>
                </template>
                <span v-else class="rate-text">未统计</span>
              </template>
            </el-table-column>
            <el-table-column label="成本" align="center" width="110">
              <template #default="scope">{{ formatCost(scope.row.totalCost) }}</template>
            </el-table-column>
            <el-table-column label="状态" align="center" width="100">
              <template #default="scope">
                <el-tooltip
                  :disabled="!scope.row.errorMsg"
                  :content="scope.row.errorMsg || ''"
                  placement="top"
                  :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                >
                  <dict-tag :options="ai_eval_run_status" :value="scope.row.status" />
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column label="开始时间" align="center" width="170">
              <template #default="scope">{{ parseTime(scope.row.startTime) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="150" align="center" fixed="right">
              <template #default="scope">
                <el-tooltip content="明细" placement="top">
                  <el-button link type="primary" icon="View" @click="openResults(scope.row)"></el-button>
                </el-tooltip>
                <el-tooltip v-if="scope.row.status === AiEvalRunStatusEnum.RUNNING" content="取消" placement="top">
                  <el-button
                    v-hasPermi="['ai:eval:cancel']"
                    link
                    type="danger"
                    icon="CircleClose"
                    @click="handleCancelRun(scope.row)"
                  ></el-button>
                </el-tooltip>
              </template>
            </el-table-column>
          </el-table>
          <pagination v-show="runTotal > 0" v-model:page="runQuery.pageNum" v-model:limit="runQuery.pageSize" :total="runTotal" @pagination="getRuns" />
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <eval-dataset-dialog
      v-model:visible="datasetDialog.visible"
      v-model:form="datasetForm"
      :title="datasetDialog.title"
      :agent-select-options="agentSelectOptions"
      :kb-select-options="kbSelectOptions"
      :scene-tip="sceneTip"
      :target-dict="ai_eval_target"
      :status-dict="sys_normal_disable"
      :rules="datasetRules"
      @submit="submitDataset"
      @cancel="datasetDialog.visible = false"
      @target-change="onTargetChange"
      @agent-change="onAgentChange"
    />

    <eval-case-drawer
      v-model:visible="caseDrawer.visible"
      :dataset="currentDataset"
      :agent-options="agentOptions"
      @changed="getDatasets"
    />

    <eval-result-drawer v-model:visible="resultDrawer.visible" :run="currentRun" />
  </div>
</template>

<script setup name="AiEval" lang="ts">
import { usableAgents } from '@/api/ai/agent';
import type { AgentVO } from '@/api/ai/agent/types';
import { AI_SCENE_CHAT, AI_SCENE_RAG } from '@/constants/ai';
import { AiEvalRunStatusEnum, AiEvalTargetEnum } from '@/enums/ai';
import {
  addDataset,
  cancelRun,
  delDataset,
  getDataset,
  listDataset,
  listRun,
  optionDataset,
  triggerRun,
  updateDataset
} from '@/api/ai/eval';
import type {
  EvalDatasetForm,
  EvalDatasetQuery,
  EvalDatasetVO,
  EvalRunQuery,
  EvalRunVO
} from '@/api/ai/eval/types';
import { usableKbs } from '@/api/ai/knowledge';
import type { KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';
import { formatCost } from '@/utils/format';
import EvalCaseDrawer from './components/EvalCaseDrawer.vue';
import EvalDatasetDialog from './components/EvalDatasetDialog.vue';
import EvalResultDrawer from './components/EvalResultDrawer.vue';
import type { TargetOption } from './types';

const { sys_normal_disable, ai_eval_target, ai_eval_run_status } = toRefs<any>(
  useDict('sys_normal_disable', 'ai_eval_target', 'ai_eval_run_status')
);

/** 页签标识，与 el-tab-pane 的 name 对应 */
const TAB_DATASET = 'dataset';
const TAB_RUN = 'run';

/** 通过率达标线，达到即视为回归通过 */
const PASS_RATE_THRESHOLD = 80;

/** 智能体评测的默认场景标识，选定智能体后改为跟随其自身配置 */
const SCENE_AGENT = 'agent';

const activeTab = ref(TAB_DATASET);
const agentOptions = ref<AgentVO[]>([]);
const kbOptions = ref<KnowledgeBaseVO[]>([]);
/** 运行记录筛选用的数据集下拉 */
const datasetOptions = ref<EvalDatasetVO[]>([]);
/** 编辑弹窗回显的被测对象名称：对象未授权时下拉里取不到名称，只能靠详情返回 */
const currentTargetName = ref('');

const { showSearch: showDatasetSearch } = useSearchToggle();
const { showSearch: showRunSearch } = useSearchToggle();
const datasetQueryFormRef = ref<ElFormInstance>();
const runQueryFormRef = ref<ElFormInstance>();
/** 运行记录的「开始时间」区间，提交时折算成 params.beginTime / params.endTime */
const { dateRange: runDateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

const datasetList = ref<EvalDatasetVO[]>([]);
const runList = ref<EvalRunVO[]>([]);
const currentDataset = ref<Partial<EvalDatasetVO>>({});
const currentRun = ref<Partial<EvalRunVO>>({});

const { loading, withLoading } = useLoading(true);
const { loading: runLoading, withLoading: withRunLoading } = useLoading(false);

const datasetTotal = ref(0);
const runTotal = ref(0);

const caseDrawer = reactive({ visible: false });
const resultDrawer = reactive({ visible: false });

const datasetQuery = ref<EvalDatasetQuery>({ pageNum: 1, pageSize: 10, datasetName: '', targetType: '', status: '' });
const runQuery = ref<EvalRunQuery>({ pageNum: 1, pageSize: 10, datasetId: undefined, status: '' });

const initDatasetForm: EvalDatasetForm = {
  datasetId: undefined,
  datasetName: '',
  description: '',
  targetType: AiEvalTargetEnum.RAG,
  agentId: undefined,
  kbId: undefined,
  scene: AI_SCENE_RAG,
  status: '0',
  remark: ''
};

const datasetForm = ref<EvalDatasetForm>({ ...initDatasetForm });

const { dialog: datasetDialog, resetForm: resetDatasetForm, openDialog: openDatasetDialog, showDialog: showDatasetDialog } =
  useFormDialog({
    form: datasetForm,
    initialFormData: initDatasetForm
  });

/** 评测目标是否为智能体，智能体场景取自其自身配置 */
const isAgentTarget = computed(() => datasetForm.value.targetType === AiEvalTargetEnum.AGENT);

/** 场景字段说明，随评测目标切换 */
const sceneTip = computed(() => {
  if (isAgentTarget.value) {
    return '智能体评测默认填 agent；选定被测智能体后自动带出其配置的场景，仍可手工调整。智能体实际执行按自身配置路由，这里的值只作数据集记录与展示';
  }
  if (datasetForm.value.targetType === AiEvalTargetEnum.RAG) {
    return '知识库问答按该场景选择模型路由，一般填 rag；场景未配置路由时会回退到 chat';
  }
  return '通用对话按该场景选择模型路由，一般填 chat';
});

const datasetRules = {
  datasetName: [{ required: true, message: '数据集名称不能为空', trigger: 'blur' }],
  targetType: [{ required: true, message: '评测目标不能为空', trigger: 'change' }],
  // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
  // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
  agentId: [{ required: true, message: '请选择被测智能体', trigger: 'blur' }],
  kbId: [{ required: true, message: '请选择被测知识库', trigger: 'blur' }]
};

/** 被测对象名称由后端随行返回；仅当对象已被删除、后端取不到名称时才回退成 #ID */
const targetLabel = (row: Partial<EvalDatasetVO>) => {
  if (row.targetType === AiEvalTargetEnum.AGENT) {
    return row.targetName || `#${row.agentId || ''}`;
  }
  if (row.targetType === AiEvalTargetEnum.RAG) {
    return row.targetName || `#${row.kbId || ''}`;
  }
  return `场景 ${row.scene || ''}`;
};

/**
 * 被测智能体下拉
 * <p>
 * 可用下拉只列当前账号被授权使用的智能体，编辑一个绑定着未授权智能体的数据集时，
 * 选中值找不到对应选项就会显示成ID。这里为当前值补一条占位项：
 * 名称照常显示并标注未授权，同时不可再被选中，避免把未授权的智能体配给其它数据集。
 */
const agentSelectOptions = computed<TargetOption[]>(() => {
  const options: TargetOption[] = agentOptions.value.map(item => ({ id: item.agentId, name: item.agentName }));
  const currentId = datasetForm.value.agentId;
  if (!currentId || options.some(item => String(item.id) === String(currentId))) {
    return options;
  }
  return [
    ...options,
    {
      id: currentId,
      name: `${currentTargetName.value || '当前智能体'}（未授权或已停用）`,
      unavailable: true
    }
  ];
});

/** 被测知识库下拉，占位逻辑同智能体 */
const kbSelectOptions = computed<TargetOption[]>(() => {
  const options: TargetOption[] = kbOptions.value.map(item => ({ id: item.kbId, name: item.kbName }));
  const currentId = datasetForm.value.kbId;
  if (!currentId || options.some(item => String(item.id) === String(currentId))) {
    return options;
  }
  return [
    ...options,
    {
      id: currentId,
      name: `${currentTargetName.value || '当前知识库'}（未授权或已停用）`,
      unavailable: true
    }
  ];
});

/** 通过率百分比，空值按 0 处理 */
const passRateOf = (row: Partial<EvalRunVO>) => Number(row.passRate || 0);

/** 通过率达到达标线标绿，否则标红 */
const passRateStatus = (row: Partial<EvalRunVO>) => (passRateOf(row) >= PASS_RATE_THRESHOLD ? 'success' : 'exception');

const loadOptions = async () => {
  const [agentRes, kbRes, datasetRes] = await Promise.all([usableAgents(), usableKbs(), optionDataset()]);
  agentOptions.value = agentRes.data || [];
  kbOptions.value = kbRes.data || [];
  datasetOptions.value = datasetRes.data || [];
};

/**
 * 选定智能体后带出其场景
 * <p>
 * 只在用户主动切换智能体时触发，回显数据集不重新计算，页面展示以库里的值为准。
 */
const onAgentChange = (agentId?: number | string) => {
  const agent = agentOptions.value.find(item => item.agentId === agentId);
  datasetForm.value.scene = agent?.scene || SCENE_AGENT;
};

/** 场景留空时按目标类型补默认值，避免落库空串 */
const ensureScene = () => {
  if (datasetForm.value.scene) {
    return;
  }
  if (datasetForm.value.targetType === AiEvalTargetEnum.AGENT) {
    datasetForm.value.scene = SCENE_AGENT;
  } else if (datasetForm.value.targetType === AiEvalTargetEnum.RAG) {
    datasetForm.value.scene = AI_SCENE_RAG;
  } else {
    datasetForm.value.scene = AI_SCENE_CHAT;
  }
};

const getDatasets = async () => {
  await withLoading(async () => {
    const res = await listDataset(datasetQuery.value);
    datasetList.value = res.data?.rows;
    datasetTotal.value = res.data?.total;
  });
};

const handleDatasetQuery = () => {
  datasetQuery.value.pageNum = 1;
  getDatasets();
};

const { resetQuery: resetDatasetQuery } = useSearchReset({
  queryFormRef: datasetQueryFormRef,
  queryParams: datasetQuery,
  pageNumKey: 'pageNum',
  afterReset: () => handleDatasetQuery()
});

const onTargetChange = (value: string) => {
  datasetForm.value.agentId = undefined;
  datasetForm.value.kbId = undefined;
  if (value === AiEvalTargetEnum.AGENT) {
    // 选定智能体后会带出它自己的场景，这里先给智能体评测的默认标识
    datasetForm.value.scene = SCENE_AGENT;
    return;
  }
  datasetForm.value.scene = value === AiEvalTargetEnum.RAG ? AI_SCENE_RAG : AI_SCENE_CHAT;
};

const handleAddDataset = () => {
  currentTargetName.value = '';
  openDatasetDialog('新增数据集');
};

const handleUpdateDataset = async (row: Partial<EvalDatasetVO>) => {
  const res = await getDataset(row.datasetId!);
  // 重置与回显赋值必须在同一个 tick 内：resetFields 只对紧随其后的赋值屏蔽校验
  resetDatasetForm();
  // 直接用库里的值回显，不再按智能体配置覆盖，避免页面显示与数据库不一致
  datasetForm.value = { ...initDatasetForm, ...res.data };
  // 被测对象没授权时可用下拉里没有它，详情返回的名称是弹窗里唯一可读的来源
  currentTargetName.value = res.data?.targetName || '';
  showDatasetDialog('修改数据集');
};

const submitDataset = async () => {
  ensureScene();
  datasetForm.value.datasetId ? await updateDataset(datasetForm.value) : await addDataset(datasetForm.value);
  modal.msgSuccess('操作成功');
  datasetDialog.visible = false;
  await getDatasets();
};

const handleDeleteDataset = async (row: Partial<EvalDatasetVO>) => {
  await modal.confirm(`删除数据集「${row.datasetName}」会同时删除其下用例，是否继续？`);
  await delDataset(row.datasetId!);
  await getDatasets();
  modal.msgSuccess('删除成功');
};

const handleTrigger = async (row: Partial<EvalDatasetVO>) => {
  await modal.confirm(`确认对「${row.datasetName}」发起评测？将按用例逐条调用被测目标，会消耗模型额度。`);
  const res = await triggerRun(row.datasetId!);
  modal.msgSuccess(`已提交评测，批次 #${res.data}`);
  activeTab.value = TAB_RUN;
  await getRuns();
};

const handleCancelRun = async (row: Partial<EvalRunVO>) => {
  await modal.confirm(`确认取消批次 #${row.runId}？已完成用例的明细会保留，当前用例执行完后停止。`);
  await cancelRun(row.runId!);
  modal.msgSuccess('取消请求已提交，稍后刷新查看状态');
  await getRuns();
};

const openCases = (row: Partial<EvalDatasetVO>) => {
  currentDataset.value = row;
  caseDrawer.visible = true;
};

const getRuns = async () => {
  // 日期区间按后端约定的 params.beginTime / params.endTime 注入
  applyDateRange(runQuery.value);
  await withRunLoading(async () => {
    const res = await listRun(runQuery.value);
    runList.value = res.data?.rows;
    runTotal.value = res.data?.total;
  });
};

const handleRunQuery = () => {
  runQuery.value.pageNum = 1;
  getRuns();
};

const { resetQuery: resetRunQuery } = useSearchReset({
  queryFormRef: runQueryFormRef,
  queryParams: runQuery,
  pageNumKey: 'pageNum',
  resetExtras: resetDateRange,
  afterReset: () => handleRunQuery()
});

const openResults = (row: Partial<EvalRunVO>) => {
  currentRun.value = row;
  resultDrawer.visible = true;
};

onMounted(() => {
  loadOptions();
  getDatasets();
  getRuns();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.eval-tabs :deep(.el-tabs__content) {
  overflow: visible;
}

/* 搜索区与表格卡放在页签内，不是 .p-2 的直接子元素，外层 flex 的 gap 到不了这里，单独补上 */
.eval-tabs :deep(.el-tab-pane) {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.rate-text {
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

</style>
