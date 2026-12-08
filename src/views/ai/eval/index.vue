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
                <el-button icon="Refresh" @click="getRuns">刷新</el-button>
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

    <el-dialog v-model="datasetDialog.visible" :title="datasetDialog.title" width="640px" append-to-body>
      <el-form ref="datasetFormRef" :model="datasetForm" :rules="datasetRules" label-width="100px">
        <el-form-item label="数据集名称" prop="datasetName">
          <el-input v-model="datasetForm.datasetName" placeholder="如 员工手册回归集" />
        </el-form-item>
        <el-form-item label="评测目标" prop="targetType">
          <el-radio-group v-model="datasetForm.targetType" @change="onTargetChange">
            <el-radio v-for="dict in ai_eval_target" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="datasetForm.targetType === AiEvalTargetEnum.AGENT" label="被测智能体" prop="agentId">
          <el-select v-model="datasetForm.agentId" placeholder="请选择智能体" style="width: 100%" @change="onAgentChange">
            <el-option
              v-for="item in agentSelectOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
              :disabled="item.unavailable"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="datasetForm.targetType === AiEvalTargetEnum.RAG" label="被测知识库" prop="kbId">
          <el-select v-model="datasetForm.kbId" placeholder="请选择知识库" style="width: 100%">
            <el-option
              v-for="item in kbSelectOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
              :disabled="item.unavailable"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="场景" prop="scene">
          <template #label>
            <span class="form-label">
              <el-tooltip placement="top" :content="sceneTip" :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              场景
            </span>
          </template>
          <el-input v-model="datasetForm.scene" placeholder="如 chat / rag / agent" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="datasetForm.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="datasetForm.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitDataset">确 定</el-button>
          <el-button @click="datasetDialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-drawer v-model="caseDrawer.visible" :title="`用例管理 · ${currentDataset.datasetName || ''}`" size="72%" append-to-body>
      <div class="drawer-toolbar">
        <el-button type="primary" plain icon="Plus" @click="handleAddCase">新增用例</el-button>
        <span class="drawer-tip">关键词用英文逗号分隔；关键词与期望文档都没配时，回答非空即算通过</span>
        <el-button icon="Refresh" @click="getCases">刷新</el-button>
      </div>
      <el-table v-loading="caseLoading" border class="data-table" :data="caseList">
        <el-table-column label="问题" align="left" prop="question" show-overflow-tooltip />
        <el-table-column label="期望关键词" align="left" prop="expectKeywords" width="180" show-overflow-tooltip />
        <el-table-column label="禁止词" align="left" prop="forbidKeywords" width="140" show-overflow-tooltip />
        <el-table-column label="期望文档" align="left" width="180" show-overflow-tooltip>
          <template #default="scope">{{ expectDocLabel(scope.row.expectDocIds) }}</template>
        </el-table-column>
        <el-table-column label="参考答案" align="left" prop="referenceAnswer" width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="140" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button link type="primary" icon="Edit" @click="handleUpdateCase(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button link type="danger" icon="Delete" @click="handleDeleteCase(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="caseTotal > 0" v-model:page="caseQuery.pageNum" v-model:limit="caseQuery.pageSize" :total="caseTotal" @pagination="getCases" />
    </el-drawer>

    <el-dialog v-model="caseDialog.visible" :title="caseDialog.title" width="680px" append-to-body>
      <el-form ref="caseFormRef" :model="caseForm" :rules="caseRules" label-width="100px">
        <el-form-item label="问题" prop="question">
          <el-input v-model="caseForm.question" type="textarea" :rows="2" placeholder="用户会怎么问" />
        </el-form-item>
        <el-form-item label="期望关键词">
          <el-input v-model="caseForm.expectKeywords" placeholder="如 年假,5天，全部命中才通过" />
        </el-form-item>
        <el-form-item label="禁止词">
          <el-input v-model="caseForm.forbidKeywords" placeholder="如 不确定,抱歉，命中任一即不通过" />
        </el-form-item>
        <el-form-item label="期望文档">
          <el-select
            v-model="expectDocIdList"
            multiple
            filterable
            clearable
            :loading="docLoading"
            :disabled="!docOptions.length"
            :placeholder="docPlaceholder"
            style="width: 100%"
          >
            <el-option v-for="doc in docOptions" :key="doc.docId" :label="doc.docName" :value="String(doc.docId)" />
          </el-select>
        </el-form-item>
        <el-form-item label="参考答案">
          <el-input v-model="caseForm.referenceAnswer" type="textarea" :rows="3" placeholder="仅供人工比对，不参与自动评分" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="caseForm.sortOrder" :min="0" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitCase">确 定</el-button>
          <el-button @click="caseDialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-drawer v-model="resultDrawer.visible" :title="`评测明细 · ${currentRun.datasetName || ''}`" size="78%" append-to-body>
      <div class="drawer-toolbar">
        <span class="drawer-tip">
          通过率 {{ currentRun.passRate }}% · 通过 {{ currentRun.passCount }} / {{ currentRun.totalCount }} ·
          平均耗时 {{ currentRun.avgLatencyMs }} ms ·
          引用命中 {{ docHitText(currentRun) }} ·
          成本 {{ formatCost(currentRun.totalCost) }}（单次 {{ formatCost(avgCostOf(currentRun)) }}）
        </span>
        <el-button icon="Refresh" @click="getResults">刷新</el-button>
      </div>
      <el-table v-loading="resultLoading" border class="data-table" :data="resultList">
        <el-table-column type="expand">
          <template #default="scope">
            <result-detail :row="scope.row" />
          </template>
        </el-table-column>
        <el-table-column label="问题" align="left" prop="question" show-overflow-tooltip />
        <el-table-column label="结果" align="center" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.passed === AiEvalPassedEnum.PASSED ? 'success' : 'danger'" size="small">
              {{ scope.row.passed === AiEvalPassedEnum.PASSED ? '通过' : '未通过' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="得分" align="center" prop="score" width="90" />
        <el-table-column label="耗时" align="center" width="100">
          <template #default="scope">{{ scope.row.latencyMs }} ms</template>
        </el-table-column>
        <el-table-column label="成本" align="center" width="100">
          <template #default="scope">{{ formatCost(scope.row.cost) }}</template>
        </el-table-column>
        <el-table-column label="命中关键词" align="left" prop="hitKeywords" width="150" show-overflow-tooltip />
        <el-table-column label="未通过原因" align="left" min-width="220" show-overflow-tooltip>
          <template #default="scope">
            <span :class="{ 'reason-text': scope.row.passed !== AiEvalPassedEnum.PASSED }">
              {{ scope.row.passed === AiEvalPassedEnum.PASSED ? '—' : failReasons(scope.row).join('；') }}
            </span>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="resultTotal > 0" v-model:page="resultQuery.pageNum" v-model:limit="resultQuery.pageSize" :total="resultTotal" @pagination="getResults" />
    </el-drawer>
  </div>
</template>

<script setup name="AiEval" lang="ts">
import { usableAgents } from '@/api/ai/agent';
import type { AgentVO } from '@/api/ai/agent/types';
import { AI_SCENE_CHAT, AI_SCENE_RAG } from '@/api/ai/constants';
import { AiEvalPassedEnum, AiEvalRunStatusEnum, AiEvalTargetEnum } from '@/api/ai/enums';
import {
  addCase,
  addDataset,
  cancelRun,
  delCase,
  delDataset,
  getDataset,
  listCase,
  listDataset,
  listResult,
  listRun,
  optionDataset,
  triggerRun,
  updateCase,
  updateDataset
} from '@/api/ai/eval';
import type {
  EvalCaseForm,
  EvalCaseQuery,
  EvalCaseVO,
  EvalDatasetForm,
  EvalDatasetQuery,
  EvalDatasetVO,
  EvalResultVO,
  EvalRunQuery,
  EvalRunVO
} from '@/api/ai/eval/types';
import { optionDoc, usableKbs } from '@/api/ai/knowledge';
import type { DocumentVO, KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useDateRangeQuery } from '@/hooks/form/useDateRangeQuery';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';
import ResultDetail from './resultDetail.vue';
import { failReasons, formatCost } from './result';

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
/** 期望文档候选，来源为当前数据集关联的知识库 */
const docOptions = ref<DocumentVO[]>([]);
const docLoading = ref(false);
/** 编辑弹窗回显的被测对象名称：对象未授权时下拉里取不到名称，只能靠详情返回 */
const currentTargetName = ref('');

const { showSearch: showDatasetSearch } = useSearchToggle();
const { showSearch: showRunSearch } = useSearchToggle();
const datasetQueryFormRef = ref<ElFormInstance>();
const runQueryFormRef = ref<ElFormInstance>();
/** 运行记录的「开始时间」区间，提交时折算成 params.beginTime / params.endTime */
const { dateRange: runDateRange, applyDateRange, resetDateRange } = useDateRangeQuery();

const datasetList = ref<EvalDatasetVO[]>([]);
const caseList = ref<EvalCaseVO[]>([]);
const runList = ref<EvalRunVO[]>([]);
const resultList = ref<EvalResultVO[]>([]);
const currentDataset = ref<Partial<EvalDatasetVO>>({});
const currentRun = ref<Partial<EvalRunVO>>({});

const { loading, withLoading } = useLoading(true);
const { loading: caseLoading, withLoading: withCaseLoading } = useLoading(false);
const { loading: runLoading, withLoading: withRunLoading } = useLoading(false);
const { loading: resultLoading, withLoading: withResultLoading } = useLoading(false);

const datasetTotal = ref(0);
const caseTotal = ref(0);
const runTotal = ref(0);
const resultTotal = ref(0);

const datasetFormRef = ref<ElFormInstance>();
const caseFormRef = ref<ElFormInstance>();
const caseDrawer = reactive({ visible: false });
const resultDrawer = reactive({ visible: false });

const datasetQuery = ref<EvalDatasetQuery>({ pageNum: 1, pageSize: 10, datasetName: '', targetType: '', status: '' });
const caseQuery = ref<EvalCaseQuery>({ pageNum: 1, pageSize: 10, datasetId: undefined, question: '' });
const runQuery = ref<EvalRunQuery>({ pageNum: 1, pageSize: 10, datasetId: undefined, status: '' });
const resultQuery = ref<PageQuery>({ pageNum: 1, pageSize: 10 });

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
const initCaseForm: EvalCaseForm = {
  caseId: undefined,
  datasetId: undefined,
  question: '',
  referenceAnswer: '',
  expectKeywords: '',
  forbidKeywords: '',
  expectDocIds: '',
  sortOrder: 0,
  status: '0',
  remark: ''
};

const datasetForm = ref<EvalDatasetForm>({ ...initDatasetForm });
const caseForm = ref<EvalCaseForm>({ ...initCaseForm });

const { dialog: datasetDialog, resetForm: resetDatasetForm, openDialog: openDatasetDialog, showDialog: showDatasetDialog } =
  useFormDialog({
    form: datasetForm,
    formRef: datasetFormRef,
    initialFormData: initDatasetForm
  });
// 用例弹窗同样走 useFormDialog：弹窗关闭后表单仍挂载，打开时必须重置字段并清掉上次的校验结果，
// 否则「提交失败 → 取消 → 再新增」会带着旧红字打开
const { dialog: caseDialog, resetForm: resetCaseForm, openDialog: openCaseDialog, showDialog: showCaseDialog } =
  useFormDialog({
    form: caseForm,
    formRef: caseFormRef,
    initialFormData: initCaseForm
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

/** 期望文档多选，界面用数组，落库仍是英文逗号分隔的字符串 */
const expectDocIdList = computed<string[]>({
  get: () => (caseForm.value.expectDocIds ? caseForm.value.expectDocIds.split(',').filter(Boolean) : []),
  set: value => {
    caseForm.value.expectDocIds = value.join(',');
  }
});

/** 没有关联知识库时提示原因，避免用户以为下拉坏了 */
const docPlaceholder = computed(() =>
  docOptions.value.length ? '不选则不校验引用，选中任一即通过' : '当前数据集没有关联的知识库文档'
);

const datasetRules = {
  datasetName: [{ required: true, message: '数据集名称不能为空', trigger: 'blur' }],
  targetType: [{ required: true, message: '评测目标不能为空', trigger: 'change' }],
  // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
  // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
  agentId: [{ required: true, message: '请选择被测智能体', trigger: 'blur' }],
  kbId: [{ required: true, message: '请选择被测知识库', trigger: 'blur' }]
};
const caseRules = {
  question: [{ required: true, message: '问题不能为空', trigger: 'blur' }]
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

/** 被测对象下拉项：unavailable 标记当前绑定但已不在可用列表里的对象 */
interface TargetOption {
  id: number | string;
  name: string;
  unavailable?: boolean;
}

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

/** 有期望文档的用例才计入命中率，没有样本时明确说明，而不是显示 0% */
const docHitText = (row: Partial<EvalRunVO>) => {
  if (row.docHitRate === null || row.docHitRate === undefined) {
    // 没有配置期望文档，或历史批次尚未统计过，两种都按「未统计」展示，避免误读成 0%
    return '未统计';
  }
  return `${Number(row.docHitRate).toFixed(1)}%（${row.docHitCount} / ${row.docCaseCount}）`;
};

/** 单次成本按已执行用例数摊，取消的批次不会被计划数稀释 */
const avgCostOf = (row: Partial<EvalRunVO>) => {
  const executed = Number(row.passCount || 0) + Number(row.failCount || 0);
  return executed === 0 ? 0 : Number(row.totalCost || 0) / executed;
};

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

const submitDataset = () => {
  datasetFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    ensureScene();
    datasetForm.value.datasetId ? await updateDataset(datasetForm.value) : await addDataset(datasetForm.value);
    modal.msgSuccess('操作成功');
    datasetDialog.visible = false;
    await getDatasets();
  });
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

const openCases = async (row: Partial<EvalDatasetVO>) => {
  currentDataset.value = row;
  caseQuery.value.datasetId = row.datasetId;
  caseQuery.value.pageNum = 1;
  caseDrawer.visible = true;
  await loadDocOptions();
  getCases();
};

/** 用例期望文档的候选知识库：RAG 取数据集绑定库，智能体取它关联的库 */
const docKbIds = () => {
  const ids = new Set<string>();
  if (currentDataset.value.kbId) {
    ids.add(String(currentDataset.value.kbId));
  }
  const agent = agentOptions.value.find(item => item.agentId === currentDataset.value.agentId);
  (agent?.kbIds || '')
    .split(',')
    .map(id => id.trim())
    .filter(Boolean)
    .forEach(id => ids.add(id));
  return [...ids];
};

/** 加载期望文档下拉：按知识库逐个取文档后合并，单个库失败不影响其它库 */
const loadDocOptions = async () => {
  const kbIds = docKbIds();
  docOptions.value = [];
  if (!kbIds.length) {
    return;
  }
  docLoading.value = true;
  try {
    const results = await Promise.all(kbIds.map(kbId => optionDoc(kbId)));
    docOptions.value = results.flatMap(res => res.data || []);
  } catch {
    // 没有知识库查看权限时下拉留空，不影响用例本身的增删改
    docOptions.value = [];
  } finally {
    docLoading.value = false;
  }
};

/** 期望文档展示：能匹配到名称就用名称，找不到回退成 #ID */
const expectDocLabel = (value?: string) => {
  if (!value) {
    return '';
  }
  return value
    .split(',')
    .map(id => id.trim())
    .filter(Boolean)
    .map(id => docOptions.value.find(doc => String(doc.docId) === id)?.docName || `#${id}`)
    .join('、');
};

const getCases = async () => {
  await withCaseLoading(async () => {
    const res = await listCase(caseQuery.value);
    caseList.value = res.data?.rows;
    caseTotal.value = res.data?.total;
  });
};

const handleAddCase = () => {
  openCaseDialog('新增用例');
  // 归属数据集要在 resetForm 之后赋值，否则会被重置冲掉
  caseForm.value.datasetId = currentDataset.value.datasetId;
};

const handleUpdateCase = (row: Partial<EvalCaseVO>) => {
  resetCaseForm();
  caseForm.value = { ...initCaseForm, ...row } as EvalCaseForm;
  showCaseDialog('修改用例');
};

const submitCase = () => {
  caseFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    caseForm.value.caseId ? await updateCase(caseForm.value) : await addCase(caseForm.value);
    modal.msgSuccess('操作成功');
    caseDialog.visible = false;
    await getCases();
    await getDatasets();
  });
};

const handleDeleteCase = async (row: Partial<EvalCaseVO>) => {
  await modal.confirm('确认删除该用例？');
  await delCase(row.caseId!);
  await getCases();
  await getDatasets();
  modal.msgSuccess('删除成功');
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
  resultQuery.value.pageNum = 1;
  resultDrawer.visible = true;
  getResults();
};

const getResults = async () => {
  if (!currentRun.value.runId) {
    return;
  }
  await withResultLoading(async () => {
    const res = await listResult(currentRun.value.runId!, resultQuery.value);
    resultList.value = res.data?.rows;
    resultTotal.value = res.data?.total;
  });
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

.drawer-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.rate-text {
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.drawer-tip {
  flex: 1;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

</style>
