<template>
  <el-drawer v-model="visible" :title="`文档管理 · ${kb.kbName || ''}`" size="70%" append-to-body>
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
            <el-button
              v-hasPermi="['ai:kb:upload']"
              link
              type="primary"
              icon="Refresh"
              @click="handleReindex(scope.row)"
            ></el-button>
          </el-tooltip>
          <el-tooltip content="删除" placement="top">
            <el-button
              v-hasPermi="['ai:kb:remove']"
              link
              type="danger"
              icon="Delete"
              @click="handleDeleteDoc(scope.row)"
            ></el-button>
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
</template>

<script setup name="KbDocumentDrawer" lang="ts">
import type { DocumentQuery, DocumentVO, KnowledgeBaseVO } from '@/api/ai/knowledge/types';
import { delDoc, listDoc, reindexDoc, uploadDoc } from '@/api/ai/knowledge';
import { useLoading } from '@/hooks/async/useLoading';
import modal from '@/plugins/modal';
import { parseTime } from '@/utils/common';
import { useDict } from '@/utils/dict';

/**
 * 知识库文档抽屉
 * <p>
 * 上传、重新解析、删除都会改变知识库的文档数，处理完通过 changed 通知父级刷新列表。
 */
interface Props {
  visible: boolean;
  kb: Partial<KnowledgeBaseVO>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  /** 文档数量可能变化，父级需要刷新知识库列表 */
  changed: [];
}>();

const visible = computed({
  get: () => props.visible,
  set: value => emit('update:visible', value)
});

const { ai_doc_parse_status } = toRefs<any>(useDict('ai_doc_parse_status'));

const docList = ref<DocumentVO[]>([]);
const docTotal = ref(0);
const docQuery = ref<DocumentQuery>({ pageNum: 1, pageSize: 10, kbId: undefined });
const { loading: docLoading, withLoading: withDocLoading } = useLoading(false);
const uploading = ref(false);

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
    await uploadDoc(props.kb.kbId!, options.file);
    modal.msgSuccess('上传成功，正在后台解析');
    await loadDocs();
    emit('changed');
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
  emit('changed');
  modal.msgSuccess('删除成功');
};

watch(
  () => props.visible,
  opened => {
    if (!opened) {
      return;
    }
    // 父级先切换知识库再打开抽屉，这里按最新知识库重新拉取第一页
    docQuery.value.kbId = props.kb.kbId;
    docQuery.value.pageNum = 1;
    loadDocs();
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

.upload-tip {
  flex: 1;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
