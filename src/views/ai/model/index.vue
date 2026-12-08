<template>
  <div class="p-2 app-container ai-model-page">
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
          <el-form-item label="模型名称" prop="modelName">
            <el-input v-model="queryParams.modelName" placeholder="请输入模型名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="厂商" prop="providerId">
            <el-select v-model="queryParams.providerId" placeholder="全部厂商" clearable style="width: 200px">
              <el-option v-for="item in providerOptions" :key="item.providerId" :label="item.providerName" :value="item.providerId" />
            </el-select>
          </el-form-item>
          <el-form-item label="类型" prop="modelType">
            <el-select v-model="queryParams.modelType" placeholder="全部类型" clearable style="width: 140px">
              <el-option v-for="item in ai_model_type" :key="item.value" :label="item.label" :value="item.value" />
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
            <span class="panel-kicker">AI Models</span>
            <h3>模型列表</h3>
            <p>共 {{ total }} 个模型，支持对话、向量、重排、绘图四类能力。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:model:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <el-button v-hasPermi="['ai:model:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">
              删除
            </el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="modelList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="模型名称" align="center" prop="modelName" min-width="200" show-overflow-tooltip>
          <template #default="scope">
            <div style="display: flex; align-items: center; justify-content: center; gap: 4px">
              <span>{{ scope.row.modelName }}</span>
              <el-tooltip
                v-if="scope.row.granted === false"
                content="当前账号未获得该模型的使用授权：这里仍可管理，但无法在对话、知识库问答、智能体等场景中调用"
                placement="top"
              >
                <el-tag size="small" type="info" effect="plain">未授权</el-tag>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="模型标识" align="center" prop="modelKey" min-width="220" show-overflow-tooltip />
        <el-table-column label="厂商" align="center" prop="providerName" width="120" />
        <el-table-column label="类型" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="ai_model_type" :value="scope.row.modelType" />
          </template>
        </el-table-column>
        <el-table-column label="上下文" align="center" width="110">
          <template #default="scope">
            {{ scope.row.modelType === AiModelTypeEnum.EMBEDDING ? '-' : scope.row.contextWindow }}
          </template>
        </el-table-column>
        <el-table-column label="向量维度" align="center" width="100">
          <template #default="scope">
            {{ scope.row.modelType === AiModelTypeEnum.EMBEDDING ? scope.row.dimension || '未配置' : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="能力" align="center" width="160">
          <template #default="scope">
            <span v-if="scope.row.modelType === AiModelTypeEnum.EMBEDDING">-</span>
            <template v-else>
              <el-tag v-if="scope.row.supportStream === '1'" size="small" class="cap-tag">流式</el-tag>
              <el-tag v-if="scope.row.supportTool === '1'" size="small" type="success" class="cap-tag">工具</el-tag>
              <el-tag v-if="scope.row.supportVision === '1'" size="small" type="warning" class="cap-tag">多模态</el-tag>
            </template>
          </template>
        </el-table-column>
        <el-table-column label="单价（元/千Token）" align="center" width="160">
          <template #default="scope">
            <div class="price-cell">
              <span>入 {{ formatPrice(scope.row.inputPrice) }}</span>
              <span>出 {{ formatPrice(scope.row.outputPrice) }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="scope">
            <el-tooltip content="连通测试" placement="top">
              <el-button
                v-hasPermi="['ai:model:test']"
                link
                type="success"
                icon="Connection"
                :loading="testing === scope.row.modelId"
                @click="handleTest(scope.row)"
              ></el-button>
            </el-tooltip>
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:model:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:model:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="680px" append-to-body>
      <el-form ref="modelFormRef" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="所属厂商" prop="providerId">
              <el-select v-model="form.providerId" placeholder="请选择厂商" style="width: 100%">
                <el-option v-for="item in providerOptions" :key="item.providerId" :label="item.providerName" :value="item.providerId" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="模型类型" prop="modelType">
              <el-select v-model="form.modelType" style="width: 100%" @change="handleModelTypeChange">
                <el-option v-for="item in ai_model_type" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="显示名称" prop="modelName">
          <el-input v-model="form.modelName" placeholder="如 DeepSeek Chat" />
        </el-form-item>
        <el-form-item label="模型标识" prop="modelKey">
          <el-input v-model="form.modelKey" placeholder="如 deepseek-chat" />
        </el-form-item>
        <el-row v-if="form.modelType !== AiModelTypeEnum.EMBEDDING">
          <el-col :span="12">
            <el-form-item label="上下文长度">
              <el-input-number v-model="form.contextWindow" controls-position="right" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="最大输出">
              <el-input-number v-model="form.maxTokens" controls-position="right" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col v-if="form.modelType !== AiModelTypeEnum.EMBEDDING" :span="12">
            <el-form-item label="默认温度">
              <el-input-number v-model="form.temperature" controls-position="right" :min="0" :max="2" :step="0.1" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="form.modelType === AiModelTypeEnum.EMBEDDING ? 24 : 12">
            <el-form-item label="排序">
              <el-input-number v-model="form.sortOrder" controls-position="right" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="form-label">
                  <el-tooltip
                    content="按千 Token 计价，用于调用日志的成本统计；如 0.002 表示每千 Token 0.002 元"
                    placement="top"
                    :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                  >
                    <el-icon><question-filled /></el-icon>
                  </el-tooltip>
                  输入价格
                </span>
              </template>
              <el-input-number
                v-model="form.inputPrice"
                controls-position="right"
                :min="0"
                :precision="6"
                :step="0.001"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="form-label">
                  <el-tooltip
                    content="输出 Token 的千 Token 单价；向量模型通常没有输出费用，填 0 即可"
                    placement="top"
                    :popper-style="{ maxWidth: '320px', lineHeight: '1.6' }"
                  >
                    <el-icon><question-filled /></el-icon>
                  </el-tooltip>
                  输出价格
                </span>
              </template>
              <el-input-number
                v-model="form.outputPrice"
                controls-position="right"
                :min="0"
                :precision="6"
                :step="0.001"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item v-if="form.modelType === AiModelTypeEnum.EMBEDDING" prop="dimension">
          <template #label>
            <span>
              <el-tooltip content="须与模型实际输出维度一致，创建知识库时会校验；填错会导致分片写入失败" placement="top">
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              向量维度
            </span>
          </template>
          <el-input-number v-model="form.dimension" controls-position="right" :min="1" :max="8192" :step="1" style="width: 200px" />
        </el-form-item>
        <el-form-item v-if="form.modelType !== AiModelTypeEnum.EMBEDDING" label="能力开关">
          <el-checkbox v-model="form.supportStream" true-value="1" false-value="0">流式输出</el-checkbox>
          <el-checkbox v-model="form.supportTool" true-value="1" false-value="0">工具调用</el-checkbox>
          <el-checkbox v-model="form.supportVision" true-value="1" false-value="0">多模态</el-checkbox>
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

    <el-dialog v-model="testResult.visible" :title="testResult.title" width="640px" append-to-body>
      <div class="test-result">
        <el-alert :type="testResult.type" :title="testResult.summary" :description="testResult.hint" :closable="false" show-icon />
        <div v-if="testResult.content" class="test-reply">{{ testResult.content }}</div>
        <div v-if="testResult.vectorDimension" class="vector-meta">
          <div class="vector-item">
            <span class="vector-label">实际维度</span>
            <span class="vector-value">{{ testResult.vectorDimension }}</span>
          </div>
          <div class="vector-item">
            <span class="vector-label">配置维度</span>
            <span class="vector-value" :class="{ 'is-mismatch': !testResult.dimensionMatched }">
              {{ testResult.expectedDimension || '未配置' }}
            </span>
          </div>
        </div>
        <div v-if="testResult.latencyMs" class="test-meta">
          <span>耗时 {{ testResult.latencyMs }} ms</span>
          <span v-if="testResult.promptTokens">输入 {{ testResult.promptTokens }} tokens</span>
          <span v-if="testResult.completionTokens">输出 {{ testResult.completionTokens }} tokens</span>
          <span v-if="testResult.finishReason">结束原因 {{ testResult.finishReason }}</span>
        </div>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="testResult.visible = false">知道了</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="AiModel" lang="ts">
import { AiModelTypeEnum } from '@/api/ai/enums';
import { optionProvider } from '@/api/ai/provider';
import type { ProviderVO } from '@/api/ai/provider/types';
import { addModel, delModel, getModel, listModel, testModel, updateModel } from '@/api/ai/model';
import type { ModelForm, ModelQuery, ModelTestResult, ModelVO } from '@/api/ai/model/types';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import { useTableSelection } from '@/hooks/table/useTableSelection';
import modal from '@/plugins/modal';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_model_type } = toRefs<any>(useDict('sys_normal_disable', 'ai_model_type'));

const modelList = ref<ModelVO[]>([]);
const providerOptions = ref<ProviderVO[]>([]);
const { loading, withLoading } = useLoading(true);
const { showSearch } = useSearchToggle();
const { ids, multiple, handleSelectionChange } = useTableSelection<ModelVO>(item => item.modelId);
const total = ref(0);
const testing = ref<number | string | null>(null);
const testResult = reactive({
  visible: false,
  title: '连通性测试',
  type: 'success' as 'success' | 'warning' | 'error',
  summary: '',
  hint: '',
  content: '',
  latencyMs: 0,
  promptTokens: 0,
  completionTokens: 0,
  finishReason: '',
  vectorDimension: 0,
  expectedDimension: 0,
  dimensionMatched: true
});
const modelFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();

const initFormData: ModelForm = {
  modelId: undefined,
  providerId: undefined,
  modelName: '',
  modelKey: '',
  modelType: AiModelTypeEnum.CHAT,
  contextWindow: 32000,
  supportStream: '1',
  supportTool: '0',
  supportVision: '0',
  temperature: 0.7,
  maxTokens: 4096,
  dimension: 1024,
  inputPrice: 0,
  outputPrice: 0,
  status: '0',
  sortOrder: 0,
  remark: ''
};

const data = reactive<PageData<ModelForm, ModelQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    providerId: undefined,
    modelName: '',
    modelType: '',
    status: ''
  },
  rules: {
    // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
    // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
    providerId: [{ required: true, message: '厂商不能为空', trigger: 'blur' }],
    modelName: [{ required: true, message: '显示名称不能为空', trigger: 'blur' }],
    modelKey: [{ required: true, message: '模型标识不能为空', trigger: 'blur' }],
    modelType: [{ required: true, message: '模型类型不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<ModelForm, ModelQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: modelFormRef,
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
    const res = await listModel(queryParams.value);
    modelList.value = res.data?.rows;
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
  openDialog('新增模型');
};

const handleUpdate = async (row: Partial<ModelVO>) => {
  resetForm();
  const res = await getModel(row.modelId!);
  Object.assign(form.value, res.data);
  showDialog('修改模型');
};

/**
 * 切换类型时补齐当前类型缺失的关键参数
 * <p>
 * 向量模型行里的对话参数已清成空，改回对话类型后输入框全空；
 * 这里只填空值，不覆盖用户已经改过的数字，保证提交的配置始终可用。
 */
const handleModelTypeChange = (value: string) => {
  if (value === AiModelTypeEnum.EMBEDDING) {
    form.value.dimension = form.value.dimension ?? 1024;
    return;
  }
  form.value.contextWindow = form.value.contextWindow ?? 32000;
  form.value.maxTokens = form.value.maxTokens ?? 4096;
  form.value.temperature = form.value.temperature ?? 0.7;
  form.value.supportStream = form.value.supportStream ?? '1';
  form.value.supportTool = form.value.supportTool ?? '0';
  form.value.supportVision = form.value.supportVision ?? '0';
};

/**
 * 按模型类型收敛提交参数
 * <p>
 * 类型切换只是隐藏了输入项，表单上的值不会消失：新增时这些字段还带着默认值
 * （上下文 32000、温度 0.7、能力开关等），直接提交会把对话参数随向量模型写进库。
 * 因此落库前按类型清理，向量模型只保留维度，其余类型只保留对话参数。
 */
const buildPayload = (): ModelForm => {
  const payload: ModelForm = { ...form.value };
  if (payload.modelType === AiModelTypeEnum.EMBEDDING) {
    payload.contextWindow = undefined;
    payload.maxTokens = undefined;
    payload.temperature = undefined;
    payload.supportStream = undefined;
    payload.supportTool = undefined;
    payload.supportVision = undefined;
  } else {
    payload.dimension = undefined;
  }
  return payload;
};

/**
 * 单价按 6 位小数展示并去掉无意义的尾零
 * <p>
 * 单价量级常在 0.000x，按两位小数会被四舍五入成 0；未配置时后端成本按 0 计算，这里同样显示 0。
 */
const formatPrice = (value?: number | string | null) => {
  const price = Number(value ?? 0);
  return Number.isFinite(price) ? String(Number(price.toFixed(6))) : '0';
};

const submitForm = () => {
  modelFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    const payload = buildPayload();
    if (payload.modelType === AiModelTypeEnum.EMBEDDING && !(payload.dimension && payload.dimension > 0)) {
      modal.msgWarning('请填写向量维度，须与模型实际输出维度一致');
      return;
    }
    payload.modelId ? await updateModel(payload) : await addModel(payload);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row?: Partial<ModelVO>) => {
  const target = row?.modelId || ids.value;
  await modal.confirm('是否确认删除选中的模型？');
  await delModel(target);
  await getList();
  modal.msgSuccess('删除成功');
};

const handleTest = async (row: Partial<ModelVO>) => {
  const label = row.modelName || row.modelKey || '当前模型';
  const isEmbedding = row.modelType === AiModelTypeEnum.EMBEDDING;
  const startAt = Date.now();
  testing.value = row.modelId!;
  try {
    // 向量模型走 /embeddings 探活，对话模型走 /chat/completions，提示词只对后者有意义
    const res = await testModel(row.modelId!, isEmbedding ? '连通性测试' : '你好，请用一句话介绍你自己');
    const result: ModelTestResult = res.data;
    if (isEmbedding) {
      const actual = result?.vectorDimension ?? 0;
      const expected = result?.expectedDimension ?? 0;
      const matched = actual > 0 && actual === expected;
      Object.assign(testResult, {
        visible: true,
        title: `连通性测试 · ${label}`,
        type: matched ? 'success' : 'warning',
        summary: actual > 0 ? `连通正常，返回向量维度 ${actual}` : '接口连通正常，但未返回向量数据',
        hint:
          actual > 0
            ? matched
              ? '接口地址、密钥与模型标识均可正常访问，实际维度与配置一致，可以直接用于知识库。'
              : `实际返回 ${actual} 维，与配置的 ${expected || '未配置'} 维不一致。虽然调用可达，但创建知识库会失败，请修正「向量维度」后重试。`
            : '接口可访问，但没有返回向量。请确认模型标识填写的是向量模型，而不是对话模型。',
        content: '',
        latencyMs: result?.latencyMs ?? Date.now() - startAt,
        promptTokens: result?.promptTokens ?? 0,
        completionTokens: 0,
        finishReason: '',
        vectorDimension: actual,
        expectedDimension: expected,
        dimensionMatched: matched || actual === 0
      });
      return;
    }
    const content = (result?.content || '').trim();
    const completionTokens = result?.completionTokens ?? 0;
    const emptyHint =
      result?.finishReason === 'LENGTH'
        ? '模型输出达到「最大输出 Token」上限，正文很可能在推理阶段就被截断。建议调大该模型的「最大输出」后重试。'
        : completionTokens > 0
          ? `模型已产生 ${completionTokens} 个输出 Token，但正文为空，通常是思考型模型把内容全部放在了推理过程中。建议调大「最大输出」后重试。`
          : '接口调用成功，但模型没有返回任何内容。请确认该模型是否支持纯文本对话，以及模型标识是否填写正确。';
    Object.assign(testResult, {
      visible: true,
      title: `连通性测试 · ${label}`,
      type: content ? 'success' : 'warning',
      summary: content ? '连通正常，模型已返回内容' : '接口连通正常，但模型未返回正文',
      hint: content ? '接口地址、密钥与模型标识均可正常访问，该模型可以直接用于对话。' : emptyHint,
      content,
      latencyMs: result?.latencyMs ?? Date.now() - startAt,
      promptTokens: result?.promptTokens ?? 0,
      completionTokens,
      finishReason: result?.finishReason || '',
      vectorDimension: 0,
      expectedDimension: 0,
      dimensionMatched: true
    });
  } catch (e: any) {
    Object.assign(testResult, {
      visible: true,
      title: `连通性测试 · ${label}`,
      type: 'error',
      summary: '连通失败，模型未正常响应',
      hint: isEmbedding
        ? `${e?.message || '调用失败'}。请检查厂商接口地址是否可访问、密钥是否有效，以及模型标识是否为该厂商的向量模型。`
        : `${e?.message || '调用失败'}。请检查厂商接口地址是否可访问、密钥是否有效，以及模型标识是否与该厂商一致。`,
      content: '',
      latencyMs: Date.now() - startAt,
      promptTokens: 0,
      completionTokens: 0,
      finishReason: '',
      vectorDimension: 0,
      expectedDimension: 0,
      dimensionMatched: true
    });
  } finally {
    testing.value = null;
  }
};

onMounted(() => {
  getProviders();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.cap-tag {
  margin-right: 4px;
}

.price-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-regular);
}

.form-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.test-result {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.test-reply {
  max-height: 260px;
  overflow-y: auto;
  padding: 12px 14px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-wrap;
  word-break: break-word;
}

.test-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.vector-meta {
  display: flex;
  gap: 12px;
}

.vector-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
}

.vector-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.vector-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-color-success);
}

.vector-value.is-mismatch {
  color: var(--el-color-warning);
}
</style>
