<template>
  <div class="p-2 app-container">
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
            <right-toolbar :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border :data="toolList">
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
            <el-button v-hasPermi="['ai:tool:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            <el-button v-hasPermi="['ai:tool:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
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
            <el-form-item label="类型">
              <el-select v-model="form.toolType" style="width: 100%">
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
              <el-tooltip
                content="JSON 数组：name / type(string,integer,number,boolean,array) / description / required"
                placement="top"
                :popper-style="{ maxWidth: '340px', lineHeight: '1.6' }"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              参数定义
            </span>
          </template>
          <el-input v-model="form.paramsSchema" type="textarea" :rows="4" placeholder='[{"name":"orderNo","type":"string","description":"订单号","required":true}]' />
        </el-form-item>
        <el-form-item>
          <template #label>
            <span class="form-label">
              <el-tooltip :content="configHint.tip" placement="top" :popper-style="{ maxWidth: '340px', lineHeight: '1.6' }">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              调用配置
            </span>
          </template>
          <el-input v-model="form.config" type="textarea" :rows="5" :placeholder="configHint.placeholder" />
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
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_tool_type, ai_tool_risk } = toRefs<any>(
  useDict('sys_normal_disable', 'ai_tool_type', 'ai_tool_risk')
);

const toolList = ref<ToolVO[]>([]);
const { loading, withLoading } = useLoading(true);
const total = ref(0);
const toolFormRef = ref<ElFormInstance>();

const initFormData: ToolForm = {
  toolId: undefined,
  toolCode: '',
  toolName: '',
  toolType: AiToolTypeEnum.HTTP,
  description: '',
  paramsSchema: '[\n  {"name": "", "type": "string", "description": "", "required": true}\n]',
  config: '{\n  "url": "http://localhost:8080/",\n  "method": "GET",\n  "headers": {}\n}',
  permission: '',
  riskLevel: AiToolRiskEnum.LOW,
  status: '0',
  remark: ''
};

const data = reactive<PageData<ToolForm, ToolQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, toolName: '', toolCode: '', riskLevel: '', status: '' },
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
 * 调用配置示例与说明
 * <p>
 * http / local / mcp 三种接入方式的 config 结构完全不同，提示必须跟着类型走，
 * 否则选到本地方法却看到 GET 参数拼查询串的说明。
 */
const configHint = computed(() => {
  if (form.value.toolType === AiToolTypeEnum.LOCAL) {
    return {
      placeholder: '{"bean":"orderService","method":"queryOrder"}',
      tip: '填 Spring Bean 名称与方法名；方法入参按参数名从调用参数中取值，类型自动转换，缺省传 null'
    };
  }
  if (form.value.toolType === AiToolTypeEnum.MCP) {
    return {
      placeholder: '{"serverId":1,"toolName":"read_file"}',
      tip: '填 MCP 服务ID与工具名；工具名留空时取工具编码，风险等级需自行按实际情况选择'
    };
  }
  return {
    placeholder: '{"url":"http://localhost:8080/xxx/${orderNo}","method":"GET","headers":{}}',
    tip: 'GET/DELETE 参数拼查询串，POST/PUT/PATCH 参数作为 JSON 请求体；URL 与请求头支持 ${参数名} 占位'
  };
});

const getList = async () => {
  await withLoading(async () => {
    const res = await listTool(queryParams.value);
    toolList.value = res.data?.rows;
    total.value = res.data?.total;
  });
};

const handleAdd = () => {
  resetForm();
  openDialog('新增工具');
};

const handleUpdate = async (row: Partial<ToolVO>) => {
  resetForm();
  const res = await getTool(row.toolId!);
  Object.assign(form.value, res.data);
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
