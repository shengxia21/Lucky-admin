<template>
  <div class="p-2 app-container ai-tool-page">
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
          <el-form-item label="工具名称" prop="toolName">
            <el-input v-model="queryParams.toolName" placeholder="请输入工具名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="工具编码" prop="toolCode">
            <el-input v-model="queryParams.toolCode" placeholder="请输入工具编码" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="类型" prop="toolType">
            <el-select v-model="queryParams.toolType" placeholder="全部类型" clearable style="width: 140px">
              <el-option v-for="item in ai_tool_type" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="风险等级" prop="riskLevel">
            <el-select v-model="queryParams.riskLevel" placeholder="全部风险" clearable style="width: 140px">
              <el-option v-for="item in ai_tool_risk" :key="item.value" :label="item.label" :value="item.value" />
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
            <span class="panel-kicker">Agent Tools</span>
            <h3>工具管理</h3>
            <p>共 {{ total }} 个工具。描述与参数说明决定模型能否正确调用。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:tool:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="toolList">
        <el-table-column label="工具编码" align="center" prop="toolCode" width="160" />
        <el-table-column label="工具名称" align="center" prop="toolName" width="150" />
        <el-table-column label="描述" align="left" prop="description" show-overflow-tooltip />
        <el-table-column label="风险" align="center" width="100">
          <template #default="scope">
            <dict-tag :options="ai_tool_risk" :value="scope.row.riskLevel" />
          </template>
        </el-table-column>
        <el-table-column label="类型" align="center" width="110">
          <template #default="scope">
            <dict-tag :options="ai_tool_type" :value="scope.row.toolType" />
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:tool:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:tool:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="800px" append-to-body>
      <el-form ref="toolFormRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="工具编码" prop="toolCode">
          <el-input v-model="form.toolCode" placeholder="如 query_order，模型可见的函数名" />
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="工具名称" prop="toolName">
              <el-input v-model="form.toolName" placeholder="如 查询订单" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="form-label">
                  <el-tooltip
                    content="切换类型会重新带入对应的参数定义与调用配置示例，原有内容会被覆盖"
                    placement="top"
                    :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                  >
                    <el-icon><question-filled /></el-icon>
                  </el-tooltip>
                  类型
                </span>
              </template>
              <el-select v-model="form.toolType" style="width: 100%" @change="handleToolTypeChange">
                <el-option v-for="dict in ai_tool_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="风险等级">
              <el-select v-model="form.riskLevel" style="width: 100%">
                <el-option v-for="dict in ai_tool_risk" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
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
        <el-form-item label="工具描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="说明工具做什么、什么时候用，越具体模型越准" />
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip placement="top" :popper-style="{ maxWidth: '380px', lineHeight: '1.6' }">
                <template #content>
                  <div>JSON 数组，每个参数一项：</div>
                  <div>name：参数名，模型按此名传参，建议使用英文</div>
                  <div>type：string / integer / number / boolean / array</div>
                  <div>description：参数含义，写得越具体模型填得越准</div>
                  <div>required：是否必填</div>
                  <div style="margin-top: 6px">{{ currentHint.paramsTip }}</div>
                </template>
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              参数定义
            </span>
          </template>
          <el-input v-model="form.paramsSchema" type="textarea" :rows="6" :placeholder="currentHint.paramsSchema" />
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip placement="top" :popper-style="{ maxWidth: '400px', lineHeight: '1.6' }">
                <template #content>
                  <div v-for="(line, index) in currentHint.configTip" :key="index">{{ line }}</div>
                </template>
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              调用配置
            </span>
          </template>
          <el-input v-model="form.config" type="textarea" :rows="7" :placeholder="currentHint.config" />
        </el-form-item>
        <el-form-item label="所需权限">
          <el-input v-model="form.permission" placeholder="如 system:user:list，留空表示不校验" />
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
  </div>
</template>

<script setup name="AiTool" lang="ts">
import { addTool, delTool, getTool, listTool, updateTool } from '@/api/ai/tool';
import type { ToolForm, ToolQuery, ToolVO } from '@/api/ai/tool/types';
import { AiToolRiskEnum, AiToolTypeEnum } from '@/api/ai/enums';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_tool_type, ai_tool_risk } = toRefs<any>(
  useDict('sys_normal_disable', 'ai_tool_type', 'ai_tool_risk')
);

const toolList = ref<ToolVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const total = ref(0);
const toolFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

/**
 * 各接入方式的示例与填写说明
 * <p>
 * 三种类型的参数定义与调用配置结构完全不同，示例必须跟着类型走：
 * 切换类型时直接带入对应模板，通常只需改地址、Bean、服务ID等少量字段。
 */
interface ToolTypeHint {
  /** 参数定义示例 */
  paramsSchema: string;
  /** 调用配置示例 */
  config: string;
  /** 参数定义的补充说明 */
  paramsTip: string;
  /** 调用配置的逐项说明 */
  configTip: string[];
}

const TOOL_HINTS: Record<string, ToolTypeHint> = {
  [AiToolTypeEnum.HTTP]: {
    paramsSchema: `[
  {"name": "orderNo", "type": "string", "description": "订单号，如 A001", "required": true}
]`,
    config: `{
  "url": "http://localhost:8080/api/order/\${orderNo}",
  "method": "GET",
  "headers": {"X-Api-Key": "test-key"}
}`,
    paramsTip: 'URL 中用到的占位参数也要在这里声明，否则模型不知道该填什么。',
    configTip: [
      'url：接口地址，支持 ${参数名} 占位',
      'method：GET / POST / PUT / DELETE / PATCH，缺省 POST',
      'headers：请求头对象，值同样支持 ${参数名}',
      '参数处理：GET / DELETE 拼到查询串，POST / PUT / PATCH 作为 JSON 请求体'
    ]
  },
  [AiToolTypeEnum.LOCAL]: {
    paramsSchema: `[
  {"name": "configKey", "type": "string", "description": "参数键名，如 sys.index.skinName", "required": true}
]`,
    config: `{
  "bean": "sysConfigService",
  "method": "selectConfigByKey"
}`,
    paramsTip: '参数名必须与目标方法的形参名完全一致，例如 selectConfigByKey(String configKey) 就填 configKey。',
    configTip: [
      'bean：Spring Bean 名称，一般是类名首字母小写，如 sysConfigService',
      'method：方法名，存在重载时按参数个数匹配',
      '调用参数按方法形参名绑定，类型自动转换，缺省参数传 null'
    ]
  },
  [AiToolTypeEnum.MCP]: {
    paramsSchema: `[
  {"name": "text", "type": "string", "description": "要回显的文本", "required": true}
]`,
    config: `{
  "serverId": 1,
  "toolName": "echo"
}`,
    paramsTip: '参数名与 MCP 工具的入参名保持一致，可先在「MCP 服务」页预览工具的入参定义。',
    configTip: [
      'serverId：MCP 服务ID，可在「MCP 服务」页查看',
      'toolName：MCP 侧真实工具名，留空时取工具编码',
      '风险等级需按工具的实际影响自行设置，高风险会走审批'
    ]
  }
};

const lastToolType = ref<string>(AiToolTypeEnum.HTTP);

const initFormData: ToolForm = {
  toolId: undefined,
  toolCode: '',
  toolName: '',
  toolType: AiToolTypeEnum.HTTP,
  description: '',
  paramsSchema: TOOL_HINTS[AiToolTypeEnum.HTTP].paramsSchema,
  config: TOOL_HINTS[AiToolTypeEnum.HTTP].config,
  permission: '',
  riskLevel: AiToolRiskEnum.LOW,
  status: '0',
  remark: ''
};

const data = reactive<PageData<ToolForm, ToolQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, toolName: '', toolCode: '', toolType: '', riskLevel: '', status: '' },
  rules: {
    toolCode: [{ required: true, message: '工具编码不能为空', trigger: 'blur' }],
    toolName: [{ required: true, message: '工具名称不能为空', trigger: 'blur' }],
    description: [{ required: true, message: '工具描述不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<ToolForm, ToolQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: toolFormRef,
  initialFormData: initFormData
});

/**
 * 当前接入方式对应的示例与说明
 */
const currentHint = computed<ToolTypeHint>(() => TOOL_HINTS[form.value.toolType] ?? TOOL_HINTS[AiToolTypeEnum.HTTP]);

/**
 * 切换接入方式时带入对应示例
 * <p>
 * 类型决定了两段 JSON 的结构，旧配置对新类型没有意义，因此直接替换为示例，
 * 用户在此基础上改地址、Bean 或服务ID即可。
 */
const handleToolTypeChange = (value: string) => {
  const hint = TOOL_HINTS[value];
  if (!hint || value === lastToolType.value) {
    return;
  }
  form.value.paramsSchema = hint.paramsSchema;
  form.value.config = hint.config;
  lastToolType.value = value;
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listTool(queryParams.value);
    toolList.value = res.data?.rows;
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
  lastToolType.value = form.value.toolType;
  openDialog('新增工具');
};

const handleUpdate = async (row: Partial<ToolVO>) => {
  resetForm();
  const res = await getTool(row.toolId!);
  Object.assign(form.value, res.data);
  // 以库里的类型为基准，后续切换类型时才能正确替换示例
  lastToolType.value = form.value.toolType;
  showDialog('修改工具');
};

const submitForm = () => {
  toolFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    form.value.toolId ? await updateTool(form.value) : await addTool(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row: Partial<ToolVO>) => {
  await modal.confirm(`确认删除工具「${row.toolName}」？`);
  await delTool(row.toolId!);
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

.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
