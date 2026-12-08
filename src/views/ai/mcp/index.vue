<template>
  <div class="p-2 app-container ai-mcp-page">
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
          <el-form-item label="服务名称" prop="serverName">
            <el-input v-model="queryParams.serverName" placeholder="请输入服务名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="服务编码" prop="serverCode">
            <el-input v-model="queryParams.serverCode" placeholder="请输入服务编码" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="传输方式" prop="transport">
            <el-select v-model="queryParams.transport" placeholder="全部方式" clearable style="width: 140px">
              <el-option v-for="item in ai_mcp_transport" :key="item.value" :label="item.label" :value="item.value" />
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
            <span class="panel-kicker">MCP Servers</span>
            <h3>MCP 服务</h3>
            <p>接入外部 MCP Server，其工具可直接挂到智能体上。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:mcp:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="serverList">
        <el-table-column label="服务ID" align="center" prop="serverId" width="190" show-overflow-tooltip />
        <el-table-column label="服务编码" align="center" prop="serverCode" width="160" />
        <el-table-column label="服务名称" align="center" prop="serverName" width="180" />
        <el-table-column label="传输方式" align="center" width="120">
          <template #default="scope">
            <dict-tag :options="ai_mcp_transport" :value="scope.row.transport" />
          </template>
        </el-table-column>
        <el-table-column label="连接地址" align="left" prop="endpoint" show-overflow-tooltip />
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center">
          <template #default="scope">
            <el-tooltip content="工具" placement="top">
              <el-button link type="success" icon="View" @click="previewTools(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:mcp:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:mcp:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="620px" append-to-body>
      <el-form ref="mcpFormRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="服务编码" prop="serverCode">
          <el-input v-model="form.serverCode" placeholder="如 filesystem" />
        </el-form-item>
        <el-form-item label="服务名称" prop="serverName">
          <el-input v-model="form.serverName" placeholder="如 文件服务" />
        </el-form-item>
        <el-form-item label="传输方式" prop="transport">
          <el-radio-group v-model="form.transport">
            <el-radio v-for="dict in ai_mcp_transport" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item prop="endpoint">
          <template #label>
            <span class="form-label">
              <el-tooltip placement="top" :popper-style="{ maxWidth: '380px', lineHeight: '1.6' }">
                <template #content>
                  <div>http：填服务地址，如 http://localhost:3001/mcp</div>
                  <div>stdio：支持三种写法，按首字符自动识别</div>
                  <div>1. 空格分隔：node D:/mcp/server.js</div>
                  <div>2. JSON 数组（路径含空格时用）：["node","D:/a b/server.js"]</div>
                  <div>3. JSON 对象（可配环境变量与工作目录）：{"command":"node","args":["D:/a b/server.js"],"env":{"API_KEY":"xxx"},"workingDirectory":"D:/a b"}</div>
                </template>
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              连接地址
            </span>
          </template>
          <el-input
            v-model="form.endpoint"
            type="textarea"
            :rows="2"
            :placeholder="
              form.transport === AiMcpTransportEnum.STDIO
                ? '启动命令，如 node D:/mcp/server.js；路径含空格时用 JSON 数组'
                : '如 http://localhost:3001/mcp'
            "
          />
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip
                content="仅 HTTP 传输生效，作为每次请求的附加请求头，用于对接需要鉴权的服务"
                placement="top"
                :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              请求头
            </span>
          </template>
          <el-input
            v-model="form.headers"
            type="textarea"
            :rows="2"
            :disabled="form.transport === AiMcpTransportEnum.STDIO"
            :placeholder="headersPlaceholder"
          />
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

    <el-dialog v-model="toolDialog.visible" :title="`工具列表 · ${toolDialog.serverName}`" width="680px" append-to-body>
      <el-table v-loading="toolDialog.loading" border :data="toolDialog.tools">
        <el-table-column label="工具名" align="left" prop="name" width="220" />
        <el-table-column label="描述" align="left" prop="description" show-overflow-tooltip />
      </el-table>
      <el-empty v-if="!toolDialog.loading && !toolDialog.tools.length" description="该服务未返回工具，检查连接是否正常" />
    </el-dialog>
  </div>
</template>

<script setup name="AiMcp" lang="ts">
import { addMcp, delMcp, listMcp, listMcpTools, updateMcp } from '@/api/ai/mcp';
import type { McpServerForm, McpServerQuery, McpServerVO, McpToolPreview } from '@/api/ai/mcp/types';
import { AiMcpTransportEnum } from '@/api/ai/enums';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_mcp_transport } = toRefs<any>(useDict('sys_normal_disable', 'ai_mcp_transport'));

const serverList = ref<McpServerVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const mcpFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const toolDialog = reactive({
  visible: false,
  loading: false,
  serverName: '',
  tools: [] as McpToolPreview[]
});

const initFormData: McpServerForm = {
  serverId: undefined,
  serverCode: '',
  serverName: '',
  transport: AiMcpTransportEnum.HTTP,
  endpoint: '',
  headers: '',
  status: '0',
  remark: ''
};

const data = reactive<PageData<McpServerForm, McpServerQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, serverName: '', serverCode: '', transport: '', status: '' },
  rules: {
    serverCode: [{ required: true, message: '服务编码不能为空', trigger: 'blur' }],
    serverName: [{ required: true, message: '服务名称不能为空', trigger: 'blur' }],
    endpoint: [{ required: true, message: '连接地址不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<McpServerForm, McpServerQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: mcpFormRef,
  initialFormData: initFormData
});

/** 请求头只在 HTTP 传输下生效，stdio 下禁用输入并说明原因 */
const headersPlaceholder = computed(() =>
  form.value.transport === AiMcpTransportEnum.STDIO
    ? 'stdio 传输不读取请求头，无需填写'
    : '{"Authorization":"Bearer xxx"}'
);

const getList = async () => {
  await withLoading(async () => {
    const res = await listMcp(queryParams.value);
    serverList.value = res.data?.rows;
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
  openDialog('新增 MCP 服务');
};

const handleUpdate = (row: Partial<McpServerVO>) => {
  resetForm();
  Object.assign(form.value, row);
  showDialog('修改 MCP 服务');
};

const submitForm = () => {
  mcpFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    // 请求头仅 HTTP 传输生效，切到 stdio 后清空，避免把无意义的配置写进库
    if (form.value.transport === AiMcpTransportEnum.STDIO) {
      form.value.headers = '';
    }
    form.value.serverId ? await updateMcp(form.value) : await addMcp(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row: Partial<McpServerVO>) => {
  await modal.confirm(`确认删除 MCP 服务「${row.serverName}」？`);
  await delMcp(row.serverId);
  await getList();
  modal.msgSuccess('删除成功');
};

const previewTools = async (row: Partial<McpServerVO>) => {
  toolDialog.serverName = row.serverName;
  toolDialog.tools = [];
  toolDialog.visible = true;
  toolDialog.loading = true;
  try {
    const res = await listMcpTools(row.serverId);
    toolDialog.tools = res.data || [];
  } catch (e: any) {
    modal.msgError(e?.message || '连接失败');
  } finally {
    toolDialog.loading = false;
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
