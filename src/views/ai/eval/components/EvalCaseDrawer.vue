<template>
  <div class="eval-case-drawer">
    <!-- 抽屉与用例弹窗同属一个业务单元；页面被 transition 包裹，组件模板必须保持单根 -->
    <el-drawer v-model="visible" :title="`用例管理 · ${dataset.datasetName || ''}`" size="72%" append-to-body>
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
      <pagination
        v-show="caseTotal > 0"
        v-model:page="caseQuery.pageNum"
        v-model:limit="caseQuery.pageSize"
        :total="caseTotal"
        @pagination="getCases"
      />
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
          <el-input
            v-model="caseForm.referenceAnswer"
            type="textarea"
            :rows="3"
            placeholder="仅供人工比对，不参与自动评分"
          />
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
  </div>
</template>

<script setup name="EvalCaseDrawer" lang="ts">
import type { AgentVO } from '@/api/ai/agent/types';
import type { EvalCaseForm, EvalCaseQuery, EvalCaseVO, EvalDatasetVO } from '@/api/ai/eval/types';
import type { DocumentVO } from '@/api/ai/knowledge/types';
import { addCase, delCase, listCase, updateCase } from '@/api/ai/eval';
import { optionDoc } from '@/api/ai/knowledge';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import modal from '@/plugins/modal';

/**
 * 评测数据集下的用例管理
 * <p>
 * 抽屉内自带用例列表、用例弹窗与期望文档候选，只依赖父级传入的数据集与可用智能体；
 * 用例增删改后通过 changed 通知父级刷新数据集列表上的用例数。
 */
interface Props {
  visible: boolean;
  /** 当前正在维护用例的数据集 */
  dataset: Partial<EvalDatasetVO>;
  /** 智能体评测时，期望文档候选还要包含智能体关联的知识库 */
  agentOptions: AgentVO[];
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  /** 用例数量发生变化，父级需要刷新数据集列表 */
  changed: [];
}>();

const visible = computed({
  get: () => props.visible,
  set: value => emit('update:visible', value)
});

const caseList = ref<EvalCaseVO[]>([]);
const caseTotal = ref(0);
const caseQuery = ref<EvalCaseQuery>({ pageNum: 1, pageSize: 10, datasetId: undefined, question: '' });
const { loading: caseLoading, withLoading: withCaseLoading } = useLoading(false);
const caseFormRef = ref<ElFormInstance>();

/** 期望文档候选，来源为当前数据集关联的知识库 */
const docOptions = ref<DocumentVO[]>([]);
const docLoading = ref(false);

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

const caseForm = ref<EvalCaseForm>({ ...initCaseForm });

// 弹窗关闭后表单仍挂载，打开时必须重置字段并清掉上次的校验结果，
// 否则「提交失败 → 取消 → 再新增」会带着旧红字打开
const {
  dialog: caseDialog,
  resetForm: resetCaseForm,
  openDialog: openCaseDialog,
  showDialog: showCaseDialog
} = useFormDialog({
  form: caseForm,
  formRef: caseFormRef,
  initialFormData: initCaseForm
});

const caseRules = {
  question: [{ required: true, message: '问题不能为空', trigger: 'blur' }]
};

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

/** 用例期望文档的候选知识库：RAG 取数据集绑定库，智能体取它关联的库 */
const docKbIds = () => {
  const ids = new Set<string>();
  if (props.dataset.kbId) {
    ids.add(String(props.dataset.kbId));
  }
  const agent = props.agentOptions.find(item => item.agentId === props.dataset.agentId);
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
  caseForm.value.datasetId = props.dataset.datasetId;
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
    emit('changed');
  });
};

const handleDeleteCase = async (row: Partial<EvalCaseVO>) => {
  await modal.confirm('确认删除该用例？');
  await delCase(row.caseId!);
  await getCases();
  emit('changed');
  modal.msgSuccess('删除成功');
};

watch(
  () => props.visible,
  opened => {
    if (!opened) {
      return;
    }
    // 父级先换数据集再打开抽屉，这里按最新数据集重载用例与文档候选
    caseQuery.value.datasetId = props.dataset.datasetId;
    caseQuery.value.pageNum = 1;
    loadDocOptions();
    getCases();
  }
);
</script>

<style lang="scss" scoped>
.drawer-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.drawer-tip {
  flex: 1;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
