<template>
  <div class="p-2 app-container ai-agent-page">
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
          <el-form-item label="智能体名称" prop="agentName">
            <el-input v-model="queryParams.agentName" placeholder="请输入智能体名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="智能体编码" prop="agentCode">
            <el-input v-model="queryParams.agentCode" placeholder="请输入智能体编码" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="场景" prop="scene">
            <el-input v-model="queryParams.scene" placeholder="如 chat" clearable @keyup.enter="handleQuery" />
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
            <span class="panel-kicker">AI Agents</span>
            <h3>智能体</h3>
            <p>共 {{ total }} 个智能体。模型、工具、知识库、提示词四要素在运行时装配。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:agent:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="agentList">
        <el-table-column label="智能体名称" align="left" prop="agentName" min-width="160" show-overflow-tooltip>
          <template #default="scope">
            <span>{{ scope.row.agentName }}</span>
            <el-tooltip
              v-if="scope.row.granted === false"
              content="当前账号未获得该智能体的使用授权：这里仍可管理，但无法在「智能体对话」中使用"
              placement="top"
            >
              <el-tag size="small" type="info" effect="plain" class="name-tag">未授权</el-tag>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="编码" align="center" prop="agentCode" width="140" />
        <el-table-column label="场景" align="center" prop="scene" width="100" />
        <el-table-column label="工具数" align="center" width="90">
          <template #default="scope">{{ countOf(scope.row.toolIds) }}</template>
        </el-table-column>
        <el-table-column label="知识库数" align="center" width="100">
          <template #default="scope">{{ countOf(scope.row.kbIds) }}</template>
        </el-table-column>
        <el-table-column label="MCP 数" align="center" width="90">
          <template #default="scope">{{ countOf(scope.row.mcpServerIds) }}</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:agent:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:agent:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="780px" append-to-body>
      <el-form ref="agentFormRef" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="智能体编码" prop="agentCode">
              <el-input v-model="form.agentCode" placeholder="如 order-assistant" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="智能体名称" prop="agentName">
              <el-input v-model="form.agentName" placeholder="如 订单助手" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="系统提示词" prop="systemPrompt">
          <el-input
            v-model="form.systemPrompt"
            type="textarea"
            :rows="4"
            placeholder="描述角色、边界与行为约束，如：你是订单助手，只能查询和提交退款，退款前必须确认订单号"
          />
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="指定模型">
              <el-select v-model="form.modelId" placeholder="按场景路由" clearable style="width: 100%">
                <el-option v-for="item in modelOptions" :key="item.modelId" :label="item.modelName" :value="item.modelId" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="场景">
              <el-input v-model="form.scene" :placeholder="AI_SCENE_CHAT" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="关联工具">
          <el-select v-model="toolIds" multiple clearable placeholder="选择可调用的工具" style="width: 100%">
            <el-option v-for="item in toolOptions" :key="item.toolId" :label="`${item.toolName}（${item.riskLevel}）`" :value="item.toolId" />
          </el-select>
        </el-form-item>
        <el-form-item label="MCP 服务">
          <el-select v-model="mcpIds" multiple clearable placeholder="选择 MCP 服务，其工具将全部挂载" style="width: 100%">
            <el-option v-for="item in mcpOptions" :key="item.serverId" :label="item.serverName" :value="item.serverId" />
          </el-select>
        </el-form-item>
        <el-form-item label="知识库">
          <el-select v-model="kbIds" multiple clearable placeholder="选择知识库，命中内容自动注入上下文" style="width: 100%">
            <el-option v-for="item in kbOptions" :key="item.kbId" :label="item.kbName" :value="item.kbId" />
          </el-select>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="最大工具轮数">
              <el-input-number v-model="form.maxSteps" :min="1" :max="20" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态">
              <el-radio-group v-model="form.status">
                <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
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

<script setup name="AiAgent" lang="ts">
import { addAgent, delAgent, getAgent, listAgent, updateAgent } from '@/api/ai/agent';
import type { AgentForm, AgentQuery, AgentVO } from '@/api/ai/agent/types';
import { AI_SCENE_CHAT } from '@/api/ai/constants';
import { AiModelTypeEnum } from '@/api/ai/enums';
import { optionKb } from '@/api/ai/knowledge';
import type { KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import { optionMcp } from '@/api/ai/mcp';
import type { McpServerVO } from '@/api/ai/mcp/types';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import { optionTool } from '@/api/ai/tool';
import type { ToolVO } from '@/api/ai/tool/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable } = toRefs<any>(useDict('sys_normal_disable'));

const agentList = ref<AgentVO[]>([]);
const modelOptions = ref<ModelVO[]>([]);
const toolOptions = ref<ToolVO[]>([]);
const mcpOptions = ref<McpServerVO[]>([]);
const kbOptions = ref<KnowledgeBaseVO[]>([]);
const toolIds = ref<(number | string)[]>([]);
const mcpIds = ref<(number | string)[]>([]);
const kbIds = ref<(number | string)[]>([]);

const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const agentFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const countOf = (ids: string) => (ids ? ids.split(',').filter(Boolean).length : 0);

const initFormData: AgentForm = {
  agentId: undefined,
  agentCode: '',
  agentName: '',
  description: '',
  systemPrompt: '',
  modelId: undefined,
  scene: AI_SCENE_CHAT,
  kbIds: '',
  toolIds: '',
  mcpServerIds: '',
  maxSteps: 5,
  status: '0',
  remark: ''
};

const data = reactive<PageData<AgentForm, AgentQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, agentName: '', agentCode: '', scene: '', status: '' },
  rules: {
    agentCode: [{ required: true, message: '智能体编码不能为空', trigger: 'blur' }],
    agentName: [{ required: true, message: '智能体名称不能为空', trigger: 'blur' }],
    systemPrompt: [{ required: true, message: '系统提示词不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<AgentForm, AgentQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: agentFormRef,
  initialFormData: initFormData
});

const loadOptions = async () => {
  const [modelRes, toolRes, mcpRes, kbRes] = await Promise.all([
    optionModel(AiModelTypeEnum.CHAT),
    optionTool(),
    optionMcp(),
    optionKb()
  ]);
  modelOptions.value = modelRes.data || [];
  toolOptions.value = toolRes.data || [];
  mcpOptions.value = mcpRes.data || [];
  kbOptions.value = kbRes.data || [];
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listAgent(queryParams.value);
    agentList.value = res.data?.rows;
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
  toolIds.value = [];
  mcpIds.value = [];
  kbIds.value = [];
  openDialog('新增智能体');
};

const handleUpdate = async (row: Partial<AgentVO>) => {
  resetForm();
  const res = await getAgent(row.agentId!);
  Object.assign(form.value, res.data);
  toolIds.value = form.value.toolIds ? form.value.toolIds.split(',').filter(Boolean) : [];
  mcpIds.value = form.value.mcpServerIds ? form.value.mcpServerIds.split(',').filter(Boolean) : [];
  kbIds.value = form.value.kbIds ? form.value.kbIds.split(',').filter(Boolean) : [];
  showDialog('修改智能体');
};

const submitForm = () => {
  agentFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.toolIds = toolIds.value.join(',');
    form.value.mcpServerIds = mcpIds.value.join(',');
    form.value.kbIds = kbIds.value.join(',');
    // 清空「指定模型」表示按场景路由，统一成 undefined，避免空串传给后端的 Long
    form.value.modelId = form.value.modelId || undefined;
    form.value.agentId ? await updateAgent(form.value) : await addAgent(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row: Partial<AgentVO>) => {
  await modal.confirm(`确认删除智能体「${row.agentName}」？`);
  await delAgent(row.agentId!);
  await getList();
  modal.msgSuccess('删除成功');
};

onMounted(() => {
  loadOptions();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.name-tag {
  margin-left: 6px;
}
</style>
