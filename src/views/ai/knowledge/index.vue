<template>
  <div class="p-2 app-container ai-knowledge-page">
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
          <el-form-item label="知识库名称" prop="kbName">
            <el-input v-model="queryParams.kbName" placeholder="请输入知识库名称" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="可见范围" prop="scopeType">
            <el-select v-model="queryParams.scopeType" placeholder="全部范围" clearable style="width: 160px">
              <el-option v-for="item in ai_kb_scope_type" :key="item.value" :label="item.label" :value="item.value" />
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
            <span class="panel-kicker">Knowledge Bases</span>
            <h3>知识库</h3>
            <p>共 {{ total }} 个知识库。文档上传后自动解析、分片并写入向量库。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['ai:kb:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
            <right-toolbar v-model:show-search="showSearch" :search="false" @query-table="getList"></right-toolbar>
          </div>
        </div>
      </template>
      <el-table v-loading="loading" border class="data-table" :data="kbList">
        <el-table-column label="知识库名称" align="left" prop="kbName" show-overflow-tooltip />
        <el-table-column label="向量模型" align="center" prop="embeddingModelName" width="180" />
        <el-table-column label="维度" align="center" prop="dimension" width="90" />
        <el-table-column label="文档数" align="center" prop="docCount" width="90" />
        <el-table-column label="可见范围" align="center" width="240">
          <template #default="scope">
            <div style="display: flex; align-items: center; justify-content: center; gap: 4px">
              <dict-tag :options="ai_kb_scope_type" :value="scope.row.scopeType" />
              <el-tooltip v-if="scope.row.grantRestricted" content="已配置资源授权，最终可见范围取两者交集" placement="top">
                <el-tag size="small" type="danger" effect="plain">限 {{ scope.row.grantCount }} 个对象</el-tag>
              </el-tooltip>
              <el-tooltip
                v-if="scope.row.granted === false"
                content="当前账号未获得该知识库的使用授权：这里仍可管理，但不能检索测试或在问答、智能体中使用"
                placement="top"
              >
                <el-tag size="small" type="info" effect="plain">未授权</el-tag>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分片长度" align="center" prop="chunkSize" width="100" />
        <el-table-column label="召回数" align="center" prop="topK" width="90" />
        <el-table-column label="状态" align="center" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center">
          <template #default="scope">
            <el-tooltip content="文档" placement="top">
              <el-button v-hasPermi="['ai:kb:upload']" link type="primary" icon="FolderOpened" @click="openDocs(scope.row)"></el-button>
            </el-tooltip>
            <!-- 检索测试属于使用面，未被授权的知识库点了也只会报无权限，入口直接隐藏 -->
            <el-tooltip v-if="scope.row.granted !== false" content="检索测试" placement="top">
              <el-button v-hasPermi="['ai:kb:search']" link type="success" icon="Search" @click="openSearch(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:kb:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:kb:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="620px" append-to-body>
      <el-form ref="kbFormRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="知识库名称" prop="kbName">
          <el-input v-model="form.kbName" placeholder="如 员工手册" />
        </el-form-item>
        <el-form-item prop="embeddingModelId">
          <template #label>
            <span>
              <el-tooltip
                content="向量模型与向量空间绑定，创建后不可修改；如需更换请新建知识库并重新上传文档"
                placement="top"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              向量模型
            </span>
          </template>
          <el-select
            v-model="form.embeddingModelId"
            :disabled="!!form.kbId"
            placeholder="请选择 embedding 模型"
            style="width: 100%"
          >
            <el-option
              v-for="item in embeddingModels"
              :key="item.modelId"
              :label="`${item.modelName}（${item.dimension || '未配置'} 维）`"
              :value="item.modelId"
            />
          </el-select>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="分片长度">
              <el-input-number v-model="form.chunkSize" :min="100" :max="2000" :step="50" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="分片重叠">
              <el-input-number v-model="form.chunkOverlap" :min="0" :max="500" :step="10" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="召回数量">
              <el-input-number v-model="form.topK" :min="1" :max="20" style="width: 100%" />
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
        <el-form-item>
          <template #label>
            <span>
              <el-tooltip
                content="可见范围管组织维度；如需按角色/用户收窄，请到「资源授权」页配置，最终可访问范围取两者交集"
                placement="top"
              >
                <el-icon><question-filled /></el-icon>
              </el-tooltip>
              可见范围
            </span>
          </template>
          <el-select v-model="form.scopeType" style="width: 100%">
            <el-option v-for="dict in ai_kb_scope_type" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.scopeType === '1'" label="可见部门">
          <el-tree-select
            v-model="deptIdList"
            :data="deptOptions"
            :props="{ value: 'id', label: 'label', children: 'children' } as any"
            value-key="id"
            multiple
            show-checkbox
            check-strictly
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            :render-after-expand="false"
            empty-text="暂无部门数据，请确认当前账号具备部门查看权限"
            placeholder="请选择可见部门"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="dialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-drawer v-model="docDrawer.visible" :title="`文档管理 · ${currentKb.kbName || ''}`" size="70%" append-to-body>
      <div class="drawer-toolbar">
        <el-upload :show-file-list="false" :http-request="handleUpload" accept=".pdf,.docx,.txt,.md" multiple>
          <el-button type="primary" plain icon="Upload" :loading="uploading">上传文档</el-button>
        </el-upload>
        <span class="upload-tip">支持 PDF（文本层）、Word（docx）、TXT、Markdown，单文件不超过 10MB</span>
        <el-button icon="Refresh" @click="loadDocs">刷新</el-button>
      </div>
      <el-table v-loading="docLoading" border :data="docList">
        <el-table-column label="文档名称" align="left" prop="docName" show-overflow-tooltip />
        <el-table-column label="类型" align="center" prop="fileType" width="80" />
        <el-table-column label="大小" align="center" width="100">
          <template #default="scope">{{ formatSize(scope.row.fileSize) }}</template>
        </el-table-column>
        <el-table-column label="字符数" align="center" prop="charCount" width="100" />
        <el-table-column label="分片数" align="center" prop="chunkCount" width="90" />
        <el-table-column label="上传时间" align="center" width="170">
          <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="状态" align="center" width="100">
          <template #default="scope">
            <dict-tag :options="ai_doc_parse_status" :value="scope.row.parseStatus" />
          </template>
        </el-table-column>
        <el-table-column label="失败原因" align="left" prop="errorMsg" show-overflow-tooltip />
        <el-table-column label="操作" width="160" align="center">
          <template #default="scope">
            <el-tooltip content="重新解析" placement="top">
              <el-button v-hasPermi="['ai:kb:upload']" link type="primary" icon="Refresh" @click="handleReindex(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:kb:remove']" link type="danger" icon="Delete" @click="handleDeleteDoc(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="docTotal > 0"
        v-model:page="docQuery.pageNum"
        v-model:limit="docQuery.pageSize"
        :total="docTotal"
        @pagination="loadDocs"
      />
    </el-drawer>

    <el-drawer v-model="searchDrawer.visible" :title="`检索测试 · ${currentKb.kbName || ''}`" size="60%" append-to-body>
      <div class="search-bar">
        <el-input v-model="searchQuery" placeholder="输入问题，查看召回的分片" clearable @keyup.enter="handleSearch" />
        <el-button type="primary" icon="Search" :loading="searching" @click="handleSearch">检索</el-button>
      </div>
      <div v-if="searchResults.length" class="search-summary">共召回 {{ searchResults.length }} 个分片</div>
      <div v-for="(item, index) in searchResults" :key="item.chunkId" class="hit-card">
        <div class="hit-head">
          <span class="hit-index">#{{ index + 1 }}</span>
          <span class="hit-doc">{{ item.docName }}</span>
          <span class="hit-meta">第 {{ item.chunkIndex + 1 }} 段</span>
          <span class="hit-score">融合 {{ item.score.toFixed(4) }}</span>
          <span class="hit-meta">向量 {{ item.vectorScore.toFixed(3) }}</span>
          <el-tag v-if="item.keywordScore > 0" size="small" type="warning">关键词命中</el-tag>
        </div>
        <pre class="hit-content">{{ item.content }}</pre>
      </div>
      <el-empty v-if="!searching && !searchResults.length" description="输入问题后点击检索" />
    </el-drawer>
  </div>
</template>

<script setup name="AiKnowledge" lang="ts">
import { AiModelTypeEnum } from '@/api/ai/enums';
import {
  addKb,
  delDoc,
  delKb,
  getKb,
  listDoc,
  listKb,
  reindexDoc,
  searchKb,
  updateKb,
  uploadDoc
} from '@/api/ai/knowledge';
import type {
  DocumentQuery,
  DocumentVO,
  KnowledgeBaseForm,
  KnowledgeBaseQuery,
  KnowledgeBaseVO,
  RetrievedChunk
} from '@/api/ai/knowledge/types';
import { optionModel } from '@/api/ai/model';
import type { ModelVO } from '@/api/ai/model/types';
import type { DeptTreeVO } from '@/api/system/dept/types';
import { deptTreeSelect } from '@/api/system/user';
import { useLoading } from '@/hooks/async/useLoading';
import { useFormDialog } from '@/hooks/dialog/useFormDialog';
import { useSearchReset } from '@/hooks/form/useSearchReset';
import { useSearchToggle } from '@/hooks/form/useSearchToggle';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';

const { sys_normal_disable, ai_kb_scope_type, ai_doc_parse_status } = toRefs<any>(
  useDict('sys_normal_disable', 'ai_kb_scope_type', 'ai_doc_parse_status')
);

const kbList = ref<KnowledgeBaseVO[]>([]);
const embeddingModels = ref<ModelVO[]>([]);
const deptOptions = ref<DeptTreeVO[]>([]);
const docList = ref<DocumentVO[]>([]);
const searchResults = ref<RetrievedChunk[]>([]);
const currentKb = ref<Partial<KnowledgeBaseVO>>({});
const { loading, withLoading } = useLoading(true);
const { loading: docLoading, withLoading: withDocLoading } = useLoading(false);
const total = ref(0);
const docTotal = ref(0);
const uploading = ref(false);
const searching = ref(false);
const searchQuery = ref('');
const kbFormRef = ref<ElFormInstance>();
const queryFormRef = ref<ElFormInstance>();
const { showSearch } = useSearchToggle();

const initFormData: KnowledgeBaseForm = {
  kbId: undefined,
  kbName: '',
  embeddingModelId: undefined,
  chunkSize: 500,
  chunkOverlap: 80,
  topK: 5,
  scopeType: '0',
  deptIds: '',
  status: '0',
  remark: ''
};

const data = reactive<PageData<KnowledgeBaseForm, KnowledgeBaseQuery>>({
  form: { ...initFormData },
  queryParams: { pageNum: 1, pageSize: 10, kbName: '', scopeType: '', status: '' },
  rules: {
    kbName: [{ required: true, message: '知识库名称不能为空', trigger: 'blur' }],
    // 下拉框规则用 blur 而不是 change：el-select 在程序赋值（重置表单、回显）时同样会触发 change 校验，
    // 弹窗关闭后表单仍挂载，下次新增一打开就是红字；blur 只在用户操作和提交时校验
    embeddingModelId: [{ required: true, message: '向量模型不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs<PageData<KnowledgeBaseForm, KnowledgeBaseQuery>>(data);
const { dialog, resetForm, openDialog, showDialog, closeDialog } = useFormDialog({
  form,
  formRef: kbFormRef,
  initialFormData: initFormData
});

const docQuery = ref<DocumentQuery>({ pageNum: 1, pageSize: 10, kbId: undefined });
const docDrawer = reactive({ visible: false });
const searchDrawer = reactive({ visible: false });

const loadModels = async () => {
  const res = await optionModel(AiModelTypeEnum.EMBEDDING);
  embeddingModels.value = res.data || [];
};

/**
 * 过滤停用的部门，与用户管理「归属部门」保持一致：停用部门不参与可见范围选择
 */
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

const loadDeptTree = async () => {
  try {
    const res = await deptTreeSelect();
    deptOptions.value = filterDisabledDept(res.data || []);
  } catch (e) {
    // 部门树接口带 system:user:list 权限，纯 AI 角色可能无权访问，此时下拉为空并给出空态提示
    console.warn('部门树加载失败', e);
    deptOptions.value = [];
  }
};

/**
 * 后端以英文逗号分隔的字符串保存可见部门，这里与部门树的多选数组互转
 */
const deptIdList = computed<string[]>({
  get: () =>
    form.value.deptIds
      ? form.value.deptIds
          .split(',')
          .map(id => id.trim())
          .filter(Boolean)
      : [],
  set: val => {
    form.value.deptIds = (val || []).join(',');
  }
});

/** 文件大小按可读单位展示，未返回时给占位符 */
const formatSize = (bytes?: number) => {
  if (!bytes || bytes <= 0) {
    return '-';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const getList = async () => {
  await withLoading(async () => {
    const res = await listKb(queryParams.value);
    kbList.value = res.data?.rows;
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
  if (embeddingModels.value.length === 1) {
    form.value.embeddingModelId = embeddingModels.value[0].modelId;
  }
  openDialog('新增知识库');
};

const handleUpdate = async (row: Partial<KnowledgeBaseVO>) => {
  resetForm();
  const res = await getKb(row.kbId);
  Object.assign(form.value, res.data);
  showDialog('修改知识库');
};

const submitForm = () => {
  kbFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }
    if (form.value.scopeType === '1' && !form.value.deptIds) {
      modal.msgWarning('可见范围选择「指定部门」时，请至少选择一个部门');
      return;
    }
    if (form.value.scopeType !== '1') {
      // 切回全员或仅创建人时清空部门，避免残留数据影响后续判断
      form.value.deptIds = '';
    }
    form.value.kbId ? await updateKb(form.value) : await addKb(form.value);
    modal.msgSuccess('操作成功');
    closeDialog();
    await getList();
  });
};

const handleDelete = async (row: Partial<KnowledgeBaseVO>) => {
  await modal.confirm(`删除知识库「${row.kbName}」会同时删除其文档与向量，是否继续？`);
  await delKb(row.kbId);
  await getList();
  modal.msgSuccess('删除成功');
};

const openDocs = (row: Partial<KnowledgeBaseVO>) => {
  currentKb.value = row;
  docQuery.value.kbId = row.kbId;
  docQuery.value.pageNum = 1;
  docDrawer.visible = true;
  loadDocs();
};

const loadDocs = async () => {
  await withDocLoading(async () => {
    const res = await listDoc(docQuery.value);
    docList.value = res.data?.rows;
    docTotal.value = res.data?.total;
  });
};

const handleUpload = async (options: any) => {
  uploading.value = true;
  try {
    await uploadDoc(currentKb.value.kbId!, options.file);
    modal.msgSuccess('上传成功，正在后台解析');
    await loadDocs();
    await getList();
  } catch (e: any) {
    modal.msgError(e?.message || '上传失败');
  } finally {
    uploading.value = false;
  }
};

const handleReindex = async (row: Partial<DocumentVO>) => {
  await reindexDoc(row.docId!);
  modal.msgSuccess('已提交重新解析');
  await loadDocs();
};

const handleDeleteDoc = async (row: Partial<DocumentVO>) => {
  await modal.confirm(`确认删除文档「${row.docName}」及其向量？`);
  await delDoc(row.docId!);
  await loadDocs();
  await getList();
  modal.msgSuccess('删除成功');
};

const openSearch = (row: Partial<KnowledgeBaseVO>) => {
  currentKb.value = row;
  searchResults.value = [];
  searchQuery.value = '';
  searchDrawer.visible = true;
};

const handleSearch = async () => {
  if (!searchQuery.value.trim()) {
    modal.msgError('请输入检索内容');
    return;
  }
  searching.value = true;
  try {
    const res = await searchKb(currentKb.value.kbId, searchQuery.value.trim(), currentKb.value.topK || 5);
    searchResults.value = res.data || [];
  } catch (e: any) {
    modal.msgError(e?.message || '检索失败');
    searchResults.value = [];
  } finally {
    searching.value = false;
  }
};

onMounted(() => {
  loadModels();
  loadDeptTree();
  getList();
});
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/page-shell' as pageShell;

@include pageShell.table-crud-page;

.drawer-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.upload-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  flex: 1;
}

.search-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.search-summary {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

.hit-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 12px 14px;
  margin-bottom: 12px;
  background: var(--el-bg-color);
}

.hit-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.hit-index {
  font-size: 12px;
  font-weight: 500;
  color: var(--el-color-primary);
}

.hit-doc {
  font-size: 13px;
  font-weight: 500;
}

.hit-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.hit-score {
  font-size: 12px;
  color: var(--el-color-success);
}

.hit-content {
  margin: 0;
  font-family: var(--font-sans, inherit);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--el-text-color-regular);
}
</style>
